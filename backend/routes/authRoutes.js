import express from 'express';
import {
  registerUser,
  loginUser,
  getUserProfile,
  toggleBookmark,
  getBookmarks,
  getUserDashboard,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', protect, getUserProfile);

// Bookmark Routes
router.put('/bookmark/:blogId', protect, toggleBookmark);
router.get('/bookmarks', protect, getBookmarks);

// Dashboard Route
router.get('/dashboard', protect, getUserDashboard);

export default router;
