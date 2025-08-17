const mongoose = require('mongoose');
const argon2 = require('argon2');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

userSchema.pre('save', async function(next) {
  if (this.isModified('password')) {
    try {
      this.password = await argon2.hash(this.password);
    } catch (err) {
      return next(err);
    }
  }
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await argon2.verify(this.password, candidatePassword);
  } catch (err) {
    throw new Error('Password comparison failed');
  }
}

userSchema.index({ username: 1, email: 1 }, { unique: true });
userSchema.index({ username: 'text'});

const User = mongoose.model('User', userSchema);
module.exports = User;

// This model represents a user in the identity service
// It includes fields for username, email, and password
// The password is hashed using argon2 before saving to the database                        
// Example usage:           
// const User = require('./models/User');   
// const newUser = new User({           
//     username: 'john_doe',
//     email: '
//     password: 'securepassword123'
// });                                                  
