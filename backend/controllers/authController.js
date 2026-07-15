import User from '../models/User.js';
import Blog from '../models/Blog.js';
import Comment from '../models/Comment.js';
import jwt from 'jsonwebtoken';

// Helper to generate token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'super_secret_jwt_key_12345', {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      res.status(400);
      throw new Error('Please fill in all fields');
    }

    const emailExists = await User.findOne({ email });
    if (emailExists) {
      res.status(400);
      throw new Error('Email is already registered');
    }

    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      res.status(400);
      throw new Error('Username is already taken');
    }

    const user = await User.create({
      username,
      email,
      password,
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        username: user.username,
        email: user.email,
        token: generateToken(user._id),
      });
    } else {
      res.status(400);
      throw new Error('Invalid user data');
    }
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

// @desc    Authenticate a user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error('Please enter email and password');
    }

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        username: user.username,
        email: user.email,
        token: generateToken(user._id),
      });
    } else {
      res.status(401);
      throw new Error('Invalid email or password');
    }
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');

    if (user) {
      res.json(user);
    } else {
      res.status(404);
      throw new Error('User not found');
    }
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

// @desc    Toggle bookmark for a blog post
// @route   PUT /api/auth/bookmark/:blogId
// @access  Private
const toggleBookmark = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    const blogId = req.params.blogId;
    
    // Verify blog exists before bookmarking
    const blogExists = await Blog.findById(blogId);
    if (!blogExists) {
      res.status(404);
      throw new Error('Blog not found');
    }

    const isBookmarked = user.bookmarks.includes(blogId);

    if (isBookmarked) {
      user.bookmarks = user.bookmarks.filter((id) => id.toString() !== blogId);
    } else {
      user.bookmarks.push(blogId);
    }

    await user.save();
    res.json({ bookmarks: user.bookmarks, isBookmarked: !isBookmarked });
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

// @desc    Get user bookmarked blogs
// @route   GET /api/auth/bookmarks
// @access  Private
const getBookmarks = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'bookmarks',
      populate: [
        { path: 'author', select: 'username email' },
        { path: 'category', select: 'name' }
      ]
    });

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Filter out deleted blogs that might still be in bookmarks array
    const validBookmarks = user.bookmarks.filter(b => b !== null);
    res.json(validBookmarks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get User Dashboard statistics
// @route   GET /api/auth/dashboard
// @access  Private
const getUserDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Fetch user's blogs
    const myBlogs = await Blog.find({ author: userId })
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    // 2. Count total comments written by this user
    const totalComments = await Comment.countDocuments({ user: userId });

    // 3. Count total likes received across all owned blogs
    const totalLikesReceived = myBlogs.reduce((acc, curr) => acc + curr.likes.length, 0);

    // 4. Fetch recent comments left on user's blogs (Activity Feed)
    const myBlogIds = myBlogs.map(b => b._id);
    const recentComments = await Comment.find({ blog: { $in: myBlogIds } })
      .populate('user', 'username')
      .populate('blog', 'title')
      .sort({ createdAt: -1 })
      .limit(5);

    // Format recent comments into a clean activity list
    const recentActivity = recentComments.map(comment => ({
      _id: comment._id,
      type: 'comment',
      message: `"${comment.user?.username || 'Guest'}" commented on your blog "${comment.blog?.title || 'Unknown Post'}"`,
      detail: comment.text,
      createdAt: comment.createdAt
    }));

    res.json({
      stats: {
        totalBlogs: myBlogs.length,
        totalComments,
        totalLikesReceived,
      },
      blogs: myBlogs,
      recentActivity,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export {
  registerUser,
  loginUser,
  getUserProfile,
  toggleBookmark,
  getBookmarks,
  getUserDashboard,
};
