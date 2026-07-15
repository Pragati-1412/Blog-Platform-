import Comment from '../models/Comment.js';
import Blog from '../models/Blog.js';

// @desc    Add a comment to a blog
// @route   POST /api/comments
// @access  Private
const addComment = async (req, res) => {
  try {
    const { blogId, text } = req.body;

    if (!blogId || !text) {
      res.status(400);
      throw new Error('Please provide a blog ID and comment text');
    }

    // Verify blog exists
    const blogExists = await Blog.findById(blogId);
    if (!blogExists) {
      res.status(404);
      throw new Error('Blog not found');
    }

    const comment = await Comment.create({
      blog: blogId,
      user: req.user._id,
      text,
    });

    // Populate user info (username) for response
    const populatedComment = await Comment.findById(comment._id).populate('user', 'username email');

    res.status(201).json(populatedComment);
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

// @desc    Get comments for a specific blog
// @route   GET /api/comments/blog/:blogId
// @access  Public
const getCommentsByBlog = async (req, res) => {
  try {
    const comments = await Comment.find({ blog: req.params.blogId })
      .populate('user', 'username email')
      .sort({ createdAt: 1 }); // Chronological order

    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a comment
// @route   PUT /api/comments/:id
// @access  Private
const updateComment = async (req, res) => {
  try {
    const { text } = req.body;
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      res.status(404);
      throw new Error('Comment not found');
    }

    // Check ownership
    if (comment.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this comment');
    }

    comment.text = text || comment.text;
    const updatedComment = await comment.save();
    
    const populatedComment = await Comment.findById(updatedComment._id).populate('user', 'username email');
    res.json(populatedComment);
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

// @desc    Delete a comment
// @route   DELETE /api/comments/:id
// @access  Private
const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      res.status(404);
      throw new Error('Comment not found');
    }

    // Check ownership
    if (comment.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this comment');
    }

    await comment.deleteOne();
    res.json({ message: 'Comment removed' });
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

export { addComment, getCommentsByBlog, updateComment, deleteComment };
