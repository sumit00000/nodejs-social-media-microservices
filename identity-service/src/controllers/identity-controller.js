const logger = require("../utils/logger");
const User = require("../models/User");
const { validtionSchema, validatelogin } = require("../utils/validation");
const generateToken = require("../utils/generateToken");
const RefreshToken = require("../models/RefreshTocken");

// user registration

const resisterUser = async (req, res) => {
    try {
        // Validate user data
        const { error } = validtionSchema(req.body);
        if (error) {    
            logger.warn('Validation error:', error.details[0].message);
            return res.status(400).json({
                success: false,         
                message: error.details[0].message
            });
        }
        const { username, email, password } = req.body;
        let user = await User.findOne({ $or: [{ username }, { email }] });
        if (user) {
            logger.warn('User already exists:', username);
            return res.status(400).json({
                success: false,
                message: 'User already exists'
            });
        }
        user = new User({ username, email, password });
        await user.save();
        logger.info('User registered successfully:', username);
        const { accessToken, refreshToken} = await generateToken(user);
        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                user: {
                    id: user._id,
                    username: user.username,
                    email: user.email
                },
                accessToken,
                refreshToken
            }
        }); 
    } catch (e) {
        logger.error('Error registering user:', e);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// user login
const loginUser = async (req, res)=> {
    logger.info('Login endpoint hit...');
    try {
        const { error } = validatelogin(req.body);
        if (error) {
            logger.warn('Validation error:', error.details[0].message);
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            });
        }   
        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (!user){
            logger.warn('Invalid user credentials:', email);
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });     
        }
        
        // uaer valit password or not   
        const isValidPassword = await user.comparePassword(password);
        if (!isValidPassword) {
            logger.warn('Invalid password for user:', email);
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }   

        logger.info('User logged in successfully:', email);
        const { accessToken, refreshToken } = await generateToken(user);
        res.status(200).json({
            success: true,
            message: 'User logged in successfully',
            data: {
                user: {
                    id: user._id,
                    username: user.username,
                    email: user.email
                },
                accessToken,
                refreshToken
            }                           
        });
        
    } catch (e) {
        logger.error('Error logging in user:', e);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
        
    }
}

// refresh token generation
const generateRefreshToken = async (req, res) => {  
    logger.info('Refresh token endpoint hit...');
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            logger.warn('Refresh token missing in request body');
            return res.status(400).json({
                success: false,
                message: 'Refresh token is required'
            });
        }

        const storedToken = await RefreshToken.findOne({token: refreshToken});
        if (!storedToken || storedToken.expiresAt < Date.now()) {
            logger.warn('Invalid or expired refresh token:', refreshToken);
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired refresh token'
            });
        }

        const user = await User.findById(storedToken.user);

        if (!user) {
            logger.warn('User not found for refresh token:', storedToken.user);
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }       

        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = await generateToken(user);

        // delete the old refresh token
        await RefreshToken.deleteOne({ _id: storedToken._id });

        res.json({
            success: true,
            message: 'Refresh token generated successfully',
            data: {
                user: {
                    id: user._id,
                    username: user.username,
                    email: user.email
                },
                accessToken: newAccessToken,
                refreshToken: newRefreshToken
            }
        });
    } catch (e) {
        logger.error('Error generating refresh token:', e);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });             
    }
}       

    
// logout user

const logoutUser = async (req, res) => {
    logger.info('Logout endpoint hit...');  
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            logger.warn('Refresh token missing in request body');
            return res.status(400).json({
                success: false,
                message: 'Refresh token is required'
            });
        }

        const storedToken = await RefreshToken.findOne({ token: refreshToken });
        if (!storedToken) {
            logger.warn('Invalid refresh token:', refreshToken);
            return res.status(401).json({
                success: false,
                message: 'Invalid refresh token'
            });
        }

        // delete the refresh token
        await RefreshToken.deleteOne({ _id: storedToken._id });

        logger.info('User logged out successfully:', storedToken.user);
        res.json({
            success: true,
            message: 'User logged out successfully'
        });
    } catch (e) {
        logger.error('Error during logout:', e);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

module.exports = { resisterUser, loginUser, generateRefreshToken, logoutUser };