import Blog from '../models/Blog.js';
import Category from '../models/Category.js';

// @desc    Create a new blog
// @route   POST /api/blogs
// @access  Private
const createBlog = async (req, res) => {
  try {
    const { title, content, image, category, tags } = req.body;

    if (!title || !content || !category) {
      res.status(400);
      throw new Error('Please add a title, content, and category');
    }

    // Verify category exists
    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      res.status(404);
      throw new Error('Category not found');
    }

    // Parse tags if passed as string or keep as array
    let tagsArray = [];
    if (tags) {
      tagsArray = Array.isArray(tags) 
        ? tags.map(t => t.trim()) 
        : tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    const blog = await Blog.create({
      title,
      content,
      image: image || '',
      category,
      tags: tagsArray,
      author: req.user._id,
    });

    const populatedBlog = await Blog.findById(blog._id)
      .populate('author', 'username email')
      .populate('category', 'name');

    res.status(201).json(populatedBlog);
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

// @desc    Get all blogs with search, filters (author, category, tag), sorting, and pagination
// @route   GET /api/blogs
// @access  Public
const getBlogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 6;
    const skip = (page - 1) * limit;

    const query = {};

    // Search by title or content
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      query.$or = [
        { title: searchRegex },
        { content: searchRegex },
      ];
    }

    // Filter by author
    if (req.query.author) {
      query.author = req.query.author;
    }

    // Filter by category (category ID)
    if (req.query.category) {
      query.category = req.query.category;
    }

    // Filter by tag
    if (req.query.tag) {
      query.tags = req.query.tag;
    }

    const total = await Blog.countDocuments(query);
    
    // Sort by newest first
    const blogs = await Blog.find(query)
      .populate('author', 'username email')
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Append estimated reading time dynamically
    const blogsWithReadTime = blogs.map((blog) => {
      const words = blog.content.trim().split(/\s+/).length;
      const readTime = Math.ceil(words / 200) || 1;
      return {
        ...blog.toObject(),
        readTime,
      };
    });

    res.json({
      blogs: blogsWithReadTime,
      page,
      pages: Math.ceil(total / limit),
      total,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single blog by ID with related, recent, and popular sidebar items
// @route   GET /api/blogs/:id
// @access  Public
const getBlogById = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id)
      .populate('author', 'username email')
      .populate('category', 'name');

    if (!blog) {
      res.status(404);
      throw new Error('Blog not found');
    }

    // Calculate reading time
    const words = blog.content.trim().split(/\s+/).length;
    const readTime = Math.ceil(words / 200) || 1;

    // Fetch 3 related posts (same category, excluding current post)
    const relatedBlogs = await Blog.find({
      category: blog.category?._id,
      _id: { $ne: blog._id },
    })
      .populate('author', 'username')
      .populate('category', 'name')
      .limit(3);

    // Fetch 3 recent posts
    const recentBlogs = await Blog.find({ _id: { $ne: blog._id } })
      .sort({ createdAt: -1 })
      .populate('author', 'username')
      .populate('category', 'name')
      .limit(3);

    // Fetch 3 popular posts (by likes count)
    const allBlogs = await Blog.find({ _id: { $ne: blog._id } })
      .populate('author', 'username')
      .populate('category', 'name');
    const popularBlogs = allBlogs
      .sort((a, b) => b.likes.length - a.likes.length)
      .slice(0, 3);

    res.json({
      blog: {
        ...blog.toObject(),
        readTime,
      },
      relatedBlogs,
      recentBlogs,
      popularBlogs,
    });
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

// @desc    Update blog
// @route   PUT /api/blogs/:id
// @access  Private
const updateBlog = async (req, res) => {
  try {
    const { title, content, image, category, tags } = req.body;

    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      res.status(404);
      throw new Error('Blog not found');
    }

    // Check authorization
    if (blog.author.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this blog');
    }

    // Verify category exists if updated
    if (category) {
      const categoryExists = await Category.findById(category);
      if (!categoryExists) {
        res.status(404);
        throw new Error('Category not found');
      }
      blog.category = category;
    }

    if (tags) {
      blog.tags = Array.isArray(tags) 
        ? tags.map(t => t.trim()) 
        : tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    blog.title = title || blog.title;
    blog.content = content || blog.content;
    blog.image = image !== undefined ? image : blog.image;

    const updatedBlog = await blog.save();
    const populatedUpdated = await Blog.findById(updatedBlog._id)
      .populate('author', 'username')
      .populate('category', 'name');

    res.json(populatedUpdated);
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

// @desc    Delete blog
// @route   DELETE /api/blogs/:id
// @access  Private
const deleteBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      res.status(404);
      throw new Error('Blog not found');
    }

    // Check authorization
    if (blog.author.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this blog');
    }

    await blog.deleteOne();
    res.json({ message: 'Blog removed' });
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

// @desc    Like / Unlike a blog
// @route   PUT /api/blogs/:id/like
// @access  Private
const likeBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      res.status(404);
      throw new Error('Blog not found');
    }

    const isLiked = blog.likes.includes(req.user._id);

    if (isLiked) {
      // Pull user ID (Unlike)
      blog.likes = blog.likes.filter((userId) => userId.toString() !== req.user._id.toString());
    } else {
      // Push user ID (Like)
      blog.likes.push(req.user._id);
    }

    await blog.save();
    res.json({ likes: blog.likes, isLiked: !isLiked });
  } catch (error) {
    res.status(res.statusCode === 200 ? 500 : res.statusCode).json({ message: error.message });
  }
};

export { createBlog, getBlogs, getBlogById, updateBlog, deleteBlog, likeBlog };
