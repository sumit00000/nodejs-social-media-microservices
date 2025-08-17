const logger = require("../utils/logger");
const jwt = require('jsonwebtoken');

const vallidateTocken = (req, res, next) => {
    const authheader = req.headers['authorization'];
    const token = authheader && authheader.split(" ")[1];

    if(!token){
        logger.warn('Access attempt without valid token')
        return res.status(400).json({
            message : 'Authentication required',
            success : false
        })
    }
    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, user)=> {
        if(err){
            logger.warn('Invalid token!')
            return res.status(429).json({
                message : 'Invalid token!',
                success : false
            });
        }

        req.user = user;
        next()
    });
};


module.exports = { vallidateTocken }