const Post = require('../models/Post');
const logger = require('../utils/logger');
const { publishEvent } = require('../utils/rabbitmq');
const { validtateCreatePost } = require('../utils/validation');

async function invalidatePostCache(req, input) {    

    const cacheKey = `post:${input}`;
    await req.redisClient.del(cacheKey);

    const keys = await req.redisClient.keys("posts:*");
    if(keys.length > 0){
        await req.redisClient.del(keys)
    }
}

const createPost = async (req, res)=> {
    logger.info('Create post endpoint hit');
    try {
        const { error } = validtateCreatePost(req.body);
        if (error) {
            logger.warn("Validation error", error.details[0].message);
            return res.status(400).json({
                success: false,
                message: error.details[0].message,
            });
        }
        const { content , mediaIds } = req.body;
        const newlyCreatedPost = new Post({
            user : req.user.userId,
            content,
            mediaIds : mediaIds || []
        })

        await newlyCreatedPost.save();

        await publishEvent('post.created', {
            postId : newlyCreatedPost._id.toString(),
            userId: newlyCreatedPost.user.toString(),
            content: newlyCreatedPost.content,
            createdAt: newlyCreatedPost.createdAt,
        });

        await invalidatePostCache(req, newlyCreatedPost._id.toString());

        logger.info('Post created successfully', newlyCreatedPost)
        res.status(201).json({
            success : true,
            message : 'Post created successfully'
        })
        
    } catch (e) {
        logger.error('Error creating post', e);
        res.status(500).json({
            success: false,
            message: "Error creating post",
        });
    }
}

const getAllPost = async (req, res)=> {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const startIndex = (page - 1) * limit;

        const cacheKey = `posts:${page}:${limit}`;
        const cachedPosts = await req.redisClient.get(cacheKey);

        if(cachedPosts) {
            return res.json(JSON.parse(cachedPosts))
        }

        const posts = await Post.find({}).sort({createdAt : -1}).skip(startIndex).limit(limit);
        const totalNoOfPosts = await Post.countDocuments();

        const result = {
            posts,
            currentpage : page,
            totalPages: Math.ceil(totalNoOfPosts/limit),
            totalPosts: totalNoOfPosts
        }

        // save your post in redis cache
        await req.redisClient.setex(cacheKey, 300, JSON.stringify(result));

        res.json(result);
        
    } catch (e) {
        logger.error('Error fetching post', e);
        res.status(500).json({
            success: false,
            message: "Error fetching post",
        })
    }
}

const getPost = async (req, res)=> {
    try {
        const postId = req.params.id;
        const cacheKey = `post:${postId}`;
        const cachedPosts = await req.redisClient.get(cacheKey);

        if(cachedPosts) {
            return res.json(JSON.parse(cachedPosts))
        }

        const singlePostDetailsById = await Post.findById(postId);

        if(!singlePostDetailsById){
            return res.status(404).json({
                message : 'Post not found',
                success : false
            })
        }
        
        await req.redisClient.setex(
            cachedPosts,
            3600,
            JSON.stringify(singlePostDetailsById)
        );

        res.json(singlePostDetailsById);
    } catch (e) {
        logger.error('Error fetching post by ID', e);
        res.status(500).json({
            success: false,
            message: "Error fetching post by ID",
        })
    }
}

const deletePost = async (req, res)=> {
    try {
        const postId = req.params.id;
        const userId = req.user.userId;

        // check if post exists
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({
                success: false,
                message: "Post not found"
            });
        }

        // Step 2: Check ownership
        if (post.user.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: "Unauthorized to delete this post"
            });
        }

        // Step 3: Delete the post
        await Post.findByIdAndDelete(postId);

        // publish post delete method 
        await publishEvent('post.deleted', {
            postId : post._id.toString(),
            userId : req.user.userId,
            mediaIds : post.mediaIds
        });

        // Step 4: Invalidate Redis cache (single + list)
        await invalidatePostCache(req, postId);

        return res.json({
            success: true,
            message: "Post deleted successfully"
        });

    } catch (e) {
        logger.error('Error  post by ID', e);
        res.status(500).json({
            success: false,
            message: "Error fetching post by ID",
        })
    }
}

module.exports = { createPost, getAllPost, getPost, deletePost }