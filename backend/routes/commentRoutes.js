import express from 'express';
import {
  addComment,
  getCommentsByBlog,
  updateComment,
  deleteComment,
} from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, addComment);
router.get('/blog/:blogId', getCommentsByBlog);
router.route('/:id')
  .put(protect, updateComment)
  .delete(protect, deleteComment);

export default router;
