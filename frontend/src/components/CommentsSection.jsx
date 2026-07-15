import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import API from '../api/axios';

const CommentsSection = ({ blogId }) => {
  const { user } = useContext(AuthContext);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [error, setError] = useState(null);

  // Fetch comments for the current blog
  useEffect(() => {
    const fetchComments = async () => {
      try {
        const { data } = await API.get(`/comments/blog/${blogId}`);
        setComments(data);
      } catch (err) {
        console.error('Error fetching comments:', err);
        setError('Failed to load comments');
      }
    };
    fetchComments();
  }, [blogId]);

  // Submit a new comment
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const { data } = await API.post('/comments', { blogId, text: newComment });
      setComments([...comments, data]);
      setNewComment('');
    } catch (err) {
      console.error('Error adding comment:', err);
      setError(err.response?.data?.message || 'Failed to post comment');
    }
  };

  // Delete a comment
  const handleDelete = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;

    try {
      await API.delete(`/comments/${commentId}`);
      setComments(comments.filter((c) => c._id !== commentId));
    } catch (err) {
      console.error('Error deleting comment:', err);
      setError(err.response?.data?.message || 'Failed to delete comment');
    }
  };

  // Start editing a comment
  const startEdit = (commentId, currentText) => {
    setEditingCommentId(commentId);
    setEditingText(currentText);
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingCommentId(null);
    setEditingText('');
  };

  // Save edited comment
  const handleUpdate = async (commentId) => {
    if (!editingText.trim()) return;

    try {
      const { data } = await API.put(`/comments/${commentId}`, { text: editingText });
      setComments(comments.map((c) => (c._id === commentId ? data : c)));
      setEditingCommentId(null);
      setEditingText('');
    } catch (err) {
      console.error('Error updating comment:', err);
      setError(err.response?.data?.message || 'Failed to update comment');
    }
  };

  return (
    <div className="comments-container">
      <h3 className="comments-title">💬 Discussion ({comments.length})</h3>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Add Comment Form */}
      {user ? (
        <form onSubmit={handleSubmit} className="comment-form">
          <textarea
            className="comment-form-textarea"
            placeholder="Write a comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            rows="3"
            required
          ></textarea>
          <button type="submit" className="comment-submit-btn">
            Post Comment
          </button>
        </form>
      ) : (
        <p style={{ marginBottom: '2rem', color: 'var(--text-secondary)' }}>
          Please <Link to="/login" style={{ textDecoration: 'underline' }}>Login</Link> to share your comments.
        </p>
      )}

      {/* Comments List */}
      {comments.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No comments yet. Start the conversation!</p>
      ) : (
        comments.map((comment) => (
          <div key={comment._id} className="comment-card">
            <div className="comment-header">
              <span className="comment-author">{comment.user?.username || 'Deleted User'}</span>
              <span className="comment-date">
                {new Date(comment.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            {editingCommentId === comment._id ? (
              <div>
                <textarea
                  className="comment-edit-textarea"
                  value={editingText}
                  onChange={(e) => setEditingText(e.target.value)}
                  rows="2"
                  required
                ></textarea>
                <div className="comment-edit-actions">
                  <button onClick={() => handleUpdate(comment._id)} className="action-btn-edit">
                    Save
                  </button>
                  <button onClick={cancelEdit} className="action-btn-delete">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="comment-text">{comment.text}</p>
                {user && comment.user?._id === user._id && (
                  <div className="comment-actions">
                    <button
                      onClick={() => startEdit(comment._id, comment.text)}
                      className="action-btn-edit"
                      style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(comment._id)}
                      className="action-btn-delete"
                      style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        ))
      )}
    </div>
  );
};

export default CommentsSection;
