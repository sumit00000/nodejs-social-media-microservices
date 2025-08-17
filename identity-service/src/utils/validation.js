const joi   = require('joi');

const validtionSchema = (data) => {
    const schema = joi.object({
        username: joi.string().min(3).max(30).required(),
        email: joi.string().email().required(),
        password: joi.string().min(6).required()
    });
    return schema.validate(data);
}

const validatelogin = (data) => {
    const schema = joi.object({
        email: joi.string().email().required(),
        password: joi.string().min(6).required()
    });
    return schema.validate(data);
}

module.exports = { validtionSchema, validatelogin };    
   
// This function validates user data using Joi schema validation.                   
// It checks if the username is between 3 and 30 characters, the email is valid,
// and the password is at least 6 characters long. If the data is valid, it 
// returns the validated data; otherwise, it throws an error with details about
// the validation failure.  