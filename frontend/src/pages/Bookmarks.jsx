import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import ToastContext from '../context/ToastContext';
import { getImageUrl, handleImageError } from '../utils/imageHelper';

const Bookmarks = () => {
  const { showToast } = useContext(ToastContext);
  const [bookmarkedBlogs, setBookmarkedBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBookmarks = async () => {
      try {
        const { data } = await API.get('/auth/bookmarks');
        setBookmarkedBlogs(data);
      } catch (err) {
        console.error('Error fetching bookmarked blogs:', err);
        setError('Failed to load bookmarks.');
      } finally {
        setLoading(false);
      }
    };
    fetchBookmarks();
  }, []);

  const handleRemoveBookmark = async (e, blogId) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      await API.put(`/auth/bookmark/${blogId}`);
      setBookmarkedBlogs(bookmarkedBlogs.filter((b) => b._id !== blogId));
      showToast('Removed from saved bookmarks.', 'success');
    } catch (err) {
      console.error('Error toggling bookmark status:', err);
      showToast('Failed to remove bookmark.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="main-content">
        <h2 style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>Saved Bookmarks</h2>
        <div className="blogs-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton-card skeleton-pulse">
              <div className="skeleton-media"></div>
              <div className="skeleton-body">
                <div className="skeleton-line" style={{ width: '40%' }}></div>
                <div className="skeleton-line"></div>
                <div className="skeleton-line" style={{ width: '90%' }}></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <h2 className="empty-state-title">Error</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>Saved Bookmarks ({bookmarkedBlogs.length})</h2>

      {bookmarkedBlogs.length === 0 ? (
        <div className="empty-state">
          <h3 className="empty-state-title">No bookmarks saved</h3>
          <p>You haven't bookmarked any blogs yet. Save posts to read them later.</p>
          <Link to="/" className="nav-btn" style={{ display: 'inline-block', marginTop: '1.5rem' }}>
            Browse Feeds
          </Link>
        </div>
      ) : (
        <div className="blogs-grid">
          {bookmarkedBlogs.map((blog) => (
            <article key={blog._id} className="blog-card">
              <div className="blog-card-img-wrapper">
                <img
                  src={getImageUrl(blog.image, blog.category?.name)}
                  alt={blog.title}
                  className="blog-card-img"
                  onError={handleImageError}
                />
                {blog.category && <span className="blog-card-category">{blog.category.name}</span>}
              </div>
              <div className="blog-card-body">
                <div className="blog-card-meta">
                  <span>By {blog.author?.username || 'Deleted User'}</span>
                  <span>{new Date(blog.createdAt).toLocaleDateString()}</span>
                </div>
                <h3 className="blog-card-title">
                  <Link to={`/blogs/${blog._id}`} style={{ color: 'inherit' }}>
                    {blog.title}
                  </Link>
                </h3>
                <p className="blog-card-excerpt">{blog.content.substring(0, 100)}...</p>
                <div className="blog-card-footer">
                  <Link to={`/blogs/${blog._id}`} className="read-more-link">
                    Read Article →
                  </Link>
                  <button
                    onClick={(e) => handleRemoveBookmark(e, blog._id)}
                    className="action-btn-icon active"
                    title="Remove Bookmark"
                  >
                    🔖
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default Bookmarks;
export { Bookmarks };
