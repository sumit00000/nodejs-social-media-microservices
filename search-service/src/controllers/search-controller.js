const Search = require("../models/Search");
const logger = require("../utils/logger");

const searchPostController = async(req, res)=> {
    logger.info('Search endpoint hit');
    try {
        const  { query } = req.query;

        const results = await Search.find(
            {
                $text : {$search : query}
            },
            {
                score : {$meta : 'textScore'}
            }
        ).sort({ score: { $meta: "textScore"}})
         .limit(10);

         res.json(results);
    } catch (e) {
        logger.error("Error while searching post", e);
        res.status(500).json({
            success: false,
            message: "Error while searching post",
        });
    }
};

async function handlePostDeleted(event) {    
    try {
        await Search.findOneAndDelete({ postId : event.postId});
        logger.info(`Search post delleted: ${event.postId}`);
    } catch (e) {
        logger.error(e, 'Error handling post deletion event');
    }
    
}

module.exports = { searchPostController, handlePostDeleted };