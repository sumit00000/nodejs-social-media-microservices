const express = require("express");
const router = express.Router();
const identityController = require("../controllers/identity-controller");


// User registration route
router.post("/register", identityController.resisterUser);  

// User login route
router.post("/login", identityController.loginUser);

// Refresh token generation route
router.post("/refresh-token", identityController.generateRefreshToken);

// User logout route
router.post("/logout", identityController.logoutUser);   

module.exports = router;    