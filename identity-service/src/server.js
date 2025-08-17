require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const express = require("express");
const logger = require("./utils/logger");
const helmet = require("helmet");
const cors = require("cors");
const { RateLimiterRedis } = require("rate-limiter-flexible");
const Redis = require("ioredis");
const rateLimit = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const routes = require("./routes/identity-service");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3001;

// connect to the database
mongoose.connect(process.env.MONGODB_URI)
        .then(() => {
            logger.info("Connected to MongoDB");
        })
        .catch((e) => {
            logger.error("Error connecting to MongoDB:", e);
            process.exit(1); // Exit the process if connection fails
        });    

// connect to Redis
const redisClient = new Redis(process.env.REDIS_URI);
redisClient.on("connect", () => {
    logger.info("Connected to Redis");
});
redisClient.on("error", (err) => {
    logger.error("Redis connection error:", err);
});              

// middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    logger.info(`Received ${req.method} request to ${req.url}`);
    logger.info(`Received body ${req.body}`);
    next();
});

// DDOS protection and rate limiting
const rateLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: "middleware",
    points: 10, // 10 requests      
    duration: 1, // per second
    blockDuration: 60, // block for 60 seconds if limit is exceeded
});

app.use((req, res, next) => {
    rateLimiter.consume(req.ip)
        .then(() => {
            next();
        })
        .catch(() => {
            res.status(429).json({
                success: false,
                message: "Too many requests, please try again later."
            });
        });
});  

// Ip based rate limiting for sensitive endpoints
const sensitiveRateLimiter = rateLimit({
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

// apply this sensitive rate limiter to specific routes
app.use('/api/auth/register', sensitiveRateLimiter);

// routes
app.use('/api/auth', routes);

// error handling middleware
app.use(errorHandler);

app.listen(PORT, () => {
    logger.info(`Identity service running on port ${PORT}`);
});         

// unhandled promise rejection
process.on("unhandledRejection", (reason, promise) => {
    logger.error("Unhandled Rejection at:", promise, "reason:", reason);    
    // Optionally, you can exit the process or handle it gracefully
});