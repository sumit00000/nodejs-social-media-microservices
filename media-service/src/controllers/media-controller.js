const Media = require("../models/media");
const { uploadMediaToCloudinary } = require("../utils/cloudinary");
const logger = require("../utils/logger")

const uploadMedia = async(req, res) => {
    logger.info('Sarting media upload controller')
    // console.log(req.file,'----------req.file');
    try {
        if(!req.file){
            logger.error('No file found. Please add a file and try again')
            return res.status(400).json({
                success : false,
                message : 'No file found .please add a file and try again!'
            });
        }

        const { originalname, mimetype, buffer } = req.file
        const userId = req.user.userId;

        logger.info(`file details: name=${originalname}, type=${mimetype}`);
        logger.info('Uploading to cloudinary starting...');

        const cloudinaryUploadResult = await uploadMediaToCloudinary(req.file);
        logger.info(`Cloudinary upload successfully. Public Id: ${cloudinaryUploadResult.public_id}`);

        const newlyCreatedMedia = new Media({
            publicId: cloudinaryUploadResult.public_id,
            originalName : originalname,
            mimeType : mimetype,
            url : cloudinaryUploadResult.secure_url,
            userId
        });

        await newlyCreatedMedia.save();

        res.status(201).json({
            success : true,
            mediaId : newlyCreatedMedia._id,
            url : newlyCreatedMedia.url,
            message: "Media upload is successfully",
        });
    } catch (e){
        logger.error('Error creating media', e);
        res.status(500).json({
            success: false,
            message: "Error creating post",
        })
    };
}

const getAllMedias = async(req, res)=> {
    try {
        const results = await Media.find({});
        res.json({results});
        
    } catch (e) {
        logger.error('Error fetching media', e);
        res.status(500).json({
            success: false,
            message: "Error fetching post",
        });
    }
}

module.exports = { uploadMedia, getAllMedias }