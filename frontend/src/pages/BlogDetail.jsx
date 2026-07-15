import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import API from '../api/axios';
import AuthContext from '../context/AuthContext';
import ToastContext from '../context/ToastContext';
import { getImageUrl, handleImageError } from '../utils/imageHelper';
import CommentsSection from '../components/CommentsSection';

const BlogDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);

  const [blog, setBlog] = useState(null);
  const [related, setRelated] = useState([]);
  const [recent, setRecent] = useState([]);
  const [popular, setPopular] = useState([]);

  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [isBookmarked, setIsBookmarked] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Markdown Parser
  const parseMarkdown = (markdown) => {
    if (!markdown) return '';
    let html = markdown
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Code blocks (multiline)
    html = html.replace(/```([\s\S]*?)```/g, '<pre style="background:var(--bg-secondary); border:1px solid var(--border-color); padding:1rem; border-radius:8px; overflow-x:auto; margin:1.5rem 0; font-family:monospace; font-size:0.95rem; line-height:1.5;"><code style="background:transparent; padding:0; border:none; color:var(--text-primary);">$1</code></pre>');

    // Headings
    html = html.replace(/^### (.*$)/gim, '<h3 style="margin-top:1.5rem; margin-bottom:0.75rem; font-size:1.40rem;">$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2 style="margin-top:1.75rem; margin-bottom:1rem; border-bottom:1px solid var(--border-color); padding-bottom:0.25rem; font-size:1.75rem;">$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1 style="margin-top:2rem; margin-bottom:1.25rem; font-size:2.25rem;">$1</h1>');

    // Bold & Italic
    html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code style="background:var(--bg-tertiary); padding:0.2rem 0.4rem; border-radius:4px; font-family:monospace; font-size:0.9rem; border:1px solid var(--border-color);">$1</code>');

    // Images
    html = html.replace(/!\[(.*?)\]\((.*?)\)/g, '<div style="margin:1.5rem 0; text-align:center;"><img src="$2" alt="$1" style="max-width:100%; border-radius:8px; box-shadow:var(--shadow-md);" /><p style="font-size:0.85rem; color:var(--text-muted); margin-top:0.5rem;">$1</p></div>');

    // Links
    html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:var(--accent-primary); text-decoration:underline;">$1</a>');

    // Bullet Lists
    html = html.replace(/^\s*-\s+(.*$)/gim, '<li style="margin-left:1.5rem; margin-bottom:0.25rem; list-style-type:disc;">$1</li>');
    
    // Line breaks
    html = html.split('\n').map(line => {
      if (line.trim().startsWith('<li') || line.trim().startsWith('<h') || line.trim().startsWith('<pre') || line.trim().startsWith('</pre') || line.trim().startsWith('<div') || line.trim().startsWith('</div')) {
        return line;
      }
      return line ? `${line}<br />` : '<div style="height:1rem;"></div>';
    }).join('\n');

    return html;
  };

  // Fetch Blog data and update SEO
  useEffect(() => {
    const fetchBlogDetails = async () => {
      setLoading(true);
      try {
        const { data } = await API.get(`/blogs/${id}`);
        setBlog(data.blog);
        setRelated(data.relatedBlogs || []);
        setRecent(data.recentBlogs || []);
        setPopular(data.popularBlogs || []);
        
        // Likes state
        setLikesCount(data.blog.likes?.length || 0);
        if (user && data.blog.likes) {
          setIsLiked(data.blog.likes.includes(user._id));
        }

        // SEO Config
        document.title = `${data.blog.title} | MERN Blog`;
        document.querySelector('meta[name="description"]')?.setAttribute(
          'content',
          data.blog.content.substring(0, 150)
        );

        // Open Graph Tags
        document.querySelector('meta[property="og:title"]')?.setAttribute('content', data.blog.title);
        document.querySelector('meta[property="og:image"]')?.setAttribute('content', data.blog.image);

        // Bookmarks check
        if (user) {
          const bookmarkRes = await API.get('/auth/bookmarks');
          setIsBookmarked(bookmarkRes.data.some((b) => b._id === data.blog._id));
        }
      } catch (err) {
        console.error('Error fetching blog details:', err);
        setError('Blog post not found or server error');
      } finally {
        setLoading(false);
      }
    };

    fetchBlogDetails();
  }, [id, user]);

  const handleLikeToggle = async () => {
    if (!user) {
      showToast('Please login to like posts.', 'warning');
      navigate('/login');
      return;
    }

    try {
      const { data } = await API.put(`/blogs/${id}/like`);
      setIsLiked(data.isLiked);
      setLikesCount(data.likes.length);
      showToast(data.isLiked ? 'Liked post!' : 'Unliked post.', 'success');
    } catch (err) {
      console.error('Error toggling like:', err);
      showToast('Action failed.', 'error');
    }
  };

  const handleBookmarkToggle = async () => {
    if (!user) {
      showToast('Please login to save bookmarks.', 'warning');
      navigate('/login');
      return;
    }

    try {
      const { data } = await API.put(`/auth/bookmark/${blog._id}`);
      const isSaved = data.bookmarks.includes(blog._id);
      setIsBookmarked(isSaved);
      showToast(isSaved ? 'Saved to bookmarks!' : 'Removed from bookmarks.', 'success');
    } catch (err) {
      console.error('Error toggling bookmark:', err);
      showToast('Bookmark action failed.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this blog post?')) return;

    try {
      await API.delete(`/blogs/${id}`);
      showToast('Blog post deleted successfully.', 'success');
      navigate('/');
    } catch (err) {
      console.error('Error deleting blog:', err);
      showToast('Failed to delete post.', 'error');
    }
  };

  const handleShareCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    showToast('Copied article link to clipboard!', 'success');
  };

  if (loading) {
    return (
      <div className="main-content">
        <div className="skeleton-pulse" style={{ height: '35px', width: '80%', marginBottom: '1.5rem', borderRadius: '4px' }}></div>
        <div className="skeleton-pulse" style={{ height: '20px', width: '40%', marginBottom: '2.5rem', borderRadius: '4px' }}></div>
        <div className="skeleton-pulse" style={{ height: '320px', width: '100%', marginBottom: '3rem', borderRadius: 'var(--radius-lg)' }}></div>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="empty-state">
        <h2 className="empty-state-title">Error Loading Post</h2>
        <p>{error || 'Blog post could not be loaded.'}</p>
        <Link to="/" className="nav-btn-secondary" style={{ marginTop: '1.5rem', display: 'inline-block' }}>
          Back to Home
        </Link>
      </div>
    );
  }

  const isAuthor = user && blog.author?._id === user._id;
  const blogImageUrl = getImageUrl(blog.image, blog.category?.name);

  return (
    <div className="blog-detail-grid">
      {/* Left Area: Main Article */}
      <div className="blog-detail-container">
        <div className="blog-detail-header">
          {blog.category && <span className="blog-detail-category-badge">{blog.category.name}</span>}
          <h1 className="blog-detail-title">{blog.title}</h1>
          
          <div className="blog-detail-meta">
            <span>
              By <strong className="blog-detail-author-btn">{blog.author?.username || 'Deleted User'}</strong>
            </span>
            <span>•</span>
            <span>{blog.readTime} min read</span>
            <span>•</span>
            <span>
              {new Date(blog.createdAt).toLocaleDateString(undefined, {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>

            {/* Interaction Action Buttons */}
            <div className="blog-detail-actions">
              <button
                onClick={handleLikeToggle}
                className={`action-btn-icon ${isLiked ? 'active' : ''}`}
                title={isLiked ? 'Unlike post' : 'Like post'}
              >
                ❤️ <span style={{ fontSize: '0.8rem', marginLeft: '2px' }}>{likesCount}</span>
              </button>
              <button
                onClick={handleBookmarkToggle}
                className={`action-btn-icon ${isBookmarked ? 'active' : ''}`}
                title={isBookmarked ? 'Remove Bookmark' : 'Bookmark post'}
              >
                🔖
              </button>
            </div>

            {isAuthor && (
              <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
                <button onClick={() => navigate(`/edit/${blog._id}`)} className="action-btn-edit">
                  Edit
                </button>
                <button onClick={handleDelete} className="action-btn-delete">
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        {blogImageUrl && (
          <div className="blog-detail-img-wrapper">
            <img
              src={blogImageUrl}
              alt={blog.title}
              className="blog-detail-img"
              onError={handleImageError}
            />
          </div>
        )}

        {/* Content Body formatted via markdown parser */}
        <div
          className="blog-detail-content"
          dangerouslySetInnerHTML={{ __html: parseMarkdown(blog.content) }}
        ></div>

        {/* Share buttons */}
        <div className="share-container">
          <span className="share-title">Share Article:</span>
          <button onClick={handleShareCopy} className="share-btn-item">
            🔗 Copy Link
          </button>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(blog.title)}&url=${encodeURIComponent(window.location.href)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="share-btn-item"
          >
            🐦 Twitter
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="share-btn-item"
          >
            👥 Facebook
          </a>
        </div>

        {/* Dynamic Tags */}
        {blog.tags && blog.tags.length > 0 && (
          <div style={{ margin: '2rem 0', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {blog.tags.map((tag) => (
              <Link to={`/?tag=${tag}`} key={tag} className="blog-tag" style={{ fontSize: '0.85rem', padding: '0.3rem 0.75rem' }}>
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {/* Discussion comments area */}
        <CommentsSection blogId={blog._id} />
      </div>

      {/* Right Area: Sidebar Widgets */}
      <div>
        {/* Related Posts Widget */}
        {related.length > 0 && (
          <div className="sidebar-widget">
            <h4 className="sidebar-widget-title">Related Posts</h4>
            <div className="sidebar-posts-list">
              {related.map((post) => (
                <div key={post._id} className="sidebar-post-item">
                  <div className="sidebar-post-img-wrapper">
                    <img
                      src={getImageUrl(post.image, post.category?.name)}
                      alt={post.title}
                      className="sidebar-post-img"
                      onError={handleImageError}
                    />
                  </div>
                  <div className="sidebar-post-info">
                    <h5 className="sidebar-post-title">
                      <Link to={`/blogs/${post._id}`} style={{ color: 'inherit' }}>
                        {post.title}
                      </Link>
                    </h5>
                    <span className="sidebar-post-meta">By {post.author?.username || 'Deleted User'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Posts Widget */}
        {recent.length > 0 && (
          <div className="sidebar-widget">
            <h4 className="sidebar-widget-title">Recent Posts</h4>
            <div className="sidebar-posts-list">
              {recent.map((post) => (
                <div key={post._id} className="sidebar-post-item">
                  <div className="sidebar-post-img-wrapper">
                    <img
                      src={getImageUrl(post.image, post.category?.name)}
                      alt={post.title}
                      className="sidebar-post-img"
                      onError={handleImageError}
                    />
                  </div>
                  <div className="sidebar-post-info">
                    <h5 className="sidebar-post-title">
                      <Link to={`/blogs/${post._id}`} style={{ color: 'inherit' }}>
                        {post.title}
                      </Link>
                    </h5>
                    <span className="sidebar-post-meta">By {post.author?.username || 'Deleted User'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Popular Posts Widget */}
        {popular.length > 0 && (
          <div className="sidebar-widget">
            <h4 className="sidebar-widget-title">Popular Posts</h4>
            <div className="sidebar-posts-list">
              {popular.map((post) => (
                <div key={post._id} className="sidebar-post-item">
                  <div className="sidebar-post-img-wrapper">
                    <img
                      src={getImageUrl(post.image, post.category?.name)}
                      alt={post.title}
                      className="sidebar-post-img"
                      onError={handleImageError}
                    />
                  </div>
                  <div className="sidebar-post-info">
                    <h5 className="sidebar-post-title">
                      <Link to={`/blogs/${post._id}`} style={{ color: 'inherit' }}>
                        {post.title}
                      </Link>
                    </h5>
                    <span className="sidebar-post-meta">❤️ {post.likes?.length || 0} Likes</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BlogDetail;
export { BlogDetail };
