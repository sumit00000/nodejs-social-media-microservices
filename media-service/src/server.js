require('dotenv').config({ quiet: true});
const express = require('express');
const mongoose = require('mongoose');
const Redis = require('ioredis');
const cors = require('cors');
const helmet = require('helmet');
const mediaRoutes = require('./routes/media-routes');
const errorHandler = require('./middleware/errorHandler');
const logger = require('./utils/logger');
const { connectRabbbitMQ, consumeEvent } = require('./utils/rabbitmq');
const { handlePostDeleted } = require('./eventHandlers/media-event-handler');

const app = express();
const PORT = process.env.PORT || 3003;

// connect to database
mongoose.connect(process.env.MONGODB_URI)
        .then(()=> {
            logger.info('Connected to MongoDB');
        })
        .catch((e)=> {
            logger.error('Error connecting to MongoDB:', e);
            process.exit(1); // Exit the process if connection fails
        });

// middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    logger.info(`Received ${req.method} request to ${req.url}`);
    logger.info(`Received body ${req.body}`);
    logger.info(`Received body ${JSON.stringify(req.body)}`);
    next();
});

// implement rate limiting


// routes -> pass redisclient to routes
app.use('/api/media', mediaRoutes);

// error handler
app.use(errorHandler);

async function startServer() {
    try {
        await connectRabbbitMQ();

        // consume all the event
        await consumeEvent('post.deleted', handlePostDeleted);

        app.listen(PORT, () => {
            logger.info(`Media service running on port ${PORT}`);
        });
    } catch (e) {
        logger.error('Failed to connect to server', e);
        process.exit(1)
    }
}

startServer();
// app.listen(PORT, () => {
//     logger.info(`Media service running on port ${PORT}`);
// });

//unhandled promise rejection
process.on("unhandledRejection", (reason, promise) => {
    logger.error("unhandled Rejection at", promise, "reason:", reason);
});