import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../api/axios';
import ToastContext from '../context/ToastContext';

const Dashboard = () => {
  const navigate = useNavigate();
  const { showToast } = useContext(ToastContext);
  const [stats, setStats] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = async () => {
    try {
      const { data } = await API.get('/auth/dashboard');
      setStats(data.stats);
      setBlogs(data.blogs);
      setActivity(data.recentActivity);
    } catch (err) {
      console.error('Error fetching dashboard metrics:', err);
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleDeleteBlog = async (blogId) => {
    if (!window.confirm('Are you sure you want to permanently delete this blog post?')) return;

    try {
      await API.delete(`/blogs/${blogId}`);
      showToast('Article deleted successfully.', 'success');
      
      // Update local state
      setBlogs(blogs.filter((b) => b._id !== blogId));
      setStats((prev) => ({
        ...prev,
        totalBlogs: prev.totalBlogs - 1,
      }));
    } catch (err) {
      console.error('Error deleting article:', err);
      showToast(err.response?.data?.message || 'Failed to delete article.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="main-content">
        <h2 style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>Author Dashboard</h2>
        <div className="dashboard-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="dashboard-stat-card skeleton-pulse" style={{ height: '110px' }}></div>
          ))}
        </div>
        <div className="dashboard-sections" style={{ marginTop: '2.5rem' }}>
          <div className="skeleton-pulse" style={{ height: '350px', borderRadius: 'var(--radius-lg)' }}></div>
          <div className="skeleton-pulse" style={{ height: '350px', borderRadius: 'var(--radius-lg)' }}></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <h2 className="empty-state-title">Error Loading Dashboard</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="feed-header">
        <div className="feed-title-section">
          <h1>Author Dashboard</h1>
          <p>Analyze your blog metrics, monitor discussion feedback, and edit your posts.</p>
        </div>
        <button className="nav-btn" onClick={() => navigate('/create')}>
          ✍️ New Post
        </button>
      </div>

      {/* Stats Cards Grid */}
      <div className="dashboard-grid">
        <div className="dashboard-stat-card">
          <p className="dashboard-stat-label">Total Articles</p>
          <p className="dashboard-stat-value">{stats.totalBlogs}</p>
        </div>
        <div className="dashboard-stat-card">
          <p className="dashboard-stat-label">Likes Received</p>
          <p className="dashboard-stat-value">❤️ {stats.totalLikesReceived}</p>
        </div>
        <div className="dashboard-stat-card">
          <p className="dashboard-stat-label">Comments Written</p>
          <p className="dashboard-stat-value">💬 {stats.totalComments}</p>
        </div>
      </div>

      {/* Main Sections (My Blogs & Activity) */}
      <div className="dashboard-sections">
        {/* Left Column: User's Blogs */}
        <div>
          <h3 style={{ fontSize: '1.5rem', marginBottom: '1.25rem' }}>My Articles ({blogs.length})</h3>
          
          {blogs.length === 0 ? (
            <div className="empty-state">
              <h4 className="empty-state-title">No articles written yet</h4>
              <p>Start publishing your knowledge with the developer ecosystem!</p>
              <Link to="/create" className="nav-btn" style={{ display: 'inline-block', marginTop: '1rem' }}>
                Write Your First Post
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {blogs.map((blog) => (
                <div key={blog._id} className="comment-card flex-between" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                  <div>
                    <h4 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>
                      <Link to={`/blogs/${blog._id}`} style={{ color: 'inherit' }}>
                        {blog.title}
                      </Link>
                    </h4>
                    <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <span>Category: {blog.category?.name || 'Uncategorized'}</span>
                      <span>•</span>
                      <span>Likes: {blog.likes?.length || 0}</span>
                      <span>•</span>
                      <span>Posted on: {new Date(blog.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button onClick={() => navigate(`/edit/${blog._id}`)} className="action-btn-edit">
                      Edit
                    </button>
                    <button onClick={() => handleDeleteBlog(blog._id)} className="action-btn-delete">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Recent Activity Feed */}
        <div>
          <h3 style={{ fontSize: '1.5rem', marginBottom: '1.25rem' }}>Discussion Activity</h3>
          
          {activity.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <p>No recent discussion comments left on your articles.</p>
            </div>
          ) : (
            <div className="activity-list">
              {activity.map((act) => (
                <div key={act._id} className="activity-card">
                  <div className="activity-header">
                    <span>💬 User Comment Received</span>
                    <span>{new Date(act.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="activity-message">{act.message}</p>
                  <p className="activity-detail">"{act.detail}"</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
export { Dashboard };
