const RefreshToken = require("../models/RefreshTocken");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");


const generateToken = async (user) => {
    const payload = {   
        id: user._id,
        username: user.username,
        email: user.email
    };      
                        
    // Generate access token                    
    const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn: '15m' // Access token valid for 15 minutes
    });
    // Generate refresh token
    const refreshToken = crypto.randomBytes(64).toString('hex'); // Generate a random refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Refresh token valid for 7 days

    await RefreshToken.create({
        user: user._id,
        token: refreshToken,
        expiresAt: expiresAt
    }); 
    return {
        accessToken,
        refreshToken
    };
};  

module.exports = generateToken; 
          
// This function generates an access token and a refresh token for a user.                          
// The access token is signed with the user's ID, username, and email, and is valid for 15 minutes. 
// The refresh token is a random string, valid for 7 days, and stored in the database along with the user's ID.         
// It returns an object containing both tokens. 