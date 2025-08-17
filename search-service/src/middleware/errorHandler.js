const logger = require("../utils/logger");

const errorHandler = (err, req, res, next) => {
    logger.error(err.stack);
    res.status(err.status || 500).json({
        status: 'error',
        message: err.message || 'Internal Server Error',
    });
};          
module.exports = errorHandler;

// This middleware logs the error stack and sends a JSON response with the error message
// It should be placed at the end of the middleware stack in your Express application
// to catch any errors that occur in the request processing pipeline.   
// This middleware should be used after all routes and other middlewares
// Example usage in an Express app:         