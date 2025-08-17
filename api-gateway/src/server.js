require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const Redis = require('ioredis');
const logger = require('./utils/logger');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const proxy = require('express-http-proxy');
const errorHandler = require('./middleware/errorHandler');
const { vallidateTocken } = require('./middleware/authMiddleware');

const app = express();
const PORT = process.env.PORT || 3000;
const redisClient = new Redis(process.env.REDIS_URL);

app.use(helmet());
app.use(cors());
app.use(express.json());    

//rate limiting middleware
const ratelimitOptions = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    handler: (req, res) => {
        logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
        res.status(429).json({
            success: false,
            message: "Too many requests, please try again later."
        });
    },
    store : new RedisStore({
        sendCommand: (...args) => redisClient.call(...args),
    }),
});

app.use(ratelimitOptions);

// Middleware to log requests
app.use((req, res, next) => {
    logger.info(`Received ${req.method} request to ${req.url}`);
    logger.info(`Received body ${req.body}`);
    next();
});


// Proxy routes to identity service
const proxyOptions = {  
    proxyReqPathResolver: (req) => {
        return req.originalUrl.replace(/^\/v1/, "/api");
    },
    proxyErrorHandler: (err, res, next) => {    
        logger.error(`Proxy error: ${err.message}`);
        res.status(500).json({
            success: false,
            message: 'Internal Server Error', err: err.message,
        });
    }
};  

//setting up proxy for identity service
app.use('/v1/auth', proxy(process.env.IDENTITY_SERVICE_URL,{
    ...proxyOptions,
    proxyReqOptDecorator : (proxyReqOpts, srcReq) => { 
        proxyReqOpts.headers['Content-Type'] = 'application/json';
        return proxyReqOpts;
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
        logger.info(`Response from identity service: ${proxyRes.statusCode}`);
        return proxyResData;
    },
}));

//setting up proxy for post service
app.use('/v1/posts', vallidateTocken, proxy(process.env.POST_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator : (proxyReqOpts, srcReq)=> {
        proxyReqOpts.headers['Content-type']='application/json';
        proxyReqOpts.headers['x-user-id'] = srcReq.user.id;
        return proxyReqOpts;
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
        logger.info(`Response from post service: ${proxyRes.statusCode}`);
        return proxyResData;
    },
}));

//setting up proxy for media service
app.use("/v1/media", vallidateTocken, proxy(process.env.MEDIA_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator : (proxyReqOpts, srcReq)=> {
        proxyReqOpts.headers['x-user-id'] = srcReq.user.id;
        if(!srcReq.headers['content-type'].startsWith('multipart/form-data')){
            proxyReqOpts.headers['Content-type']='application/json';
        }
        return proxyReqOpts;
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
        logger.info(`Response from media service: ${proxyRes.statusCode}`);
        return proxyResData;
    },
    parseReqBody : false
}));

//setting up proxy for search service
app.use('/v1/search', vallidateTocken, proxy(process.env.SEARCH_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator : (proxyReqOpts, srcReq)=> {
        proxyReqOpts.headers['Content-type']='application/json';
        proxyReqOpts.headers['x-user-id'] = srcReq.user.id;
        return proxyReqOpts;
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
        logger.info(`Response from post service: ${proxyRes.statusCode}`);
        return proxyResData;
    },
}));


app.use(errorHandler);

app.listen(PORT, () => {
    logger.info(`API Gateway is running on port ${PORT}`);
    logger.info(`Identity service URL: ${process.env.IDENTITY_SERVICE_URL}`);
    logger.info(`Post service URL: ${process.env.POST_SERVICE_URL}`);
    logger.info(`Media service URL: ${process.env.MEDIA_SERVICE_URL}`);
    logger.info(`Search service URL: ${process.env.SEARCH_SERVICE_URL}`);
    logger.info(`Redis connected: ${redisClient.status}`);
}); 