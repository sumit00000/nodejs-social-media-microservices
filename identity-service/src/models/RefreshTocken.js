const mongoose = require("mongoose");

const refreshTokenSchema = new mongoose.Schema({
    token : {
        type: String,
        required: true,
        unique: true,
    },
    user : {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    expiresAt: {
        type: Date,
        required: true,
    },
}, {
    timestamps: true,
});             

refreshTokenSchema.index({expiresAt: 1}, {expireAfterSeconds: 0});

const RefreshToken = mongoose.model("RefreshToken", refreshTokenSchema);
module.exports = RefreshToken;            
          
// This model represents a refresh token in the database
// It includes fields for the token string, associated user, and expiration date            
// The `expiresAt` field is indexed to automatically remove expired tokens
// Example usage:
// const RefreshToken = require('./models/RefreshToken');           
// const newToken = new RefreshToken({
//     token                                        
//     user: userId,
//     expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
// });
// newToken.save().then(() => console.log('Refresh token saved')).catch(err => console.error('Error saving refresh token:', err));      
