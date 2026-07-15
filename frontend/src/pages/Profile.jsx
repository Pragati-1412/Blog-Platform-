import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import API from '../api/axios';

const Profile = () => {
  const { user } = useContext(AuthContext);
  const [profileData, setProfileData] = useState(null);
  const [myBlogs, setMyBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProfileAndBlogs = async () => {
      try {
        // Fetch detailed profile details (JWT validation check)
        const profileRes = await API.get('/auth/profile');
        setProfileData(profileRes.data);

        // Fetch blogs written by the current user
        const blogsRes = await API.get(`/blogs?author=${user._id}`);
        setMyBlogs(blogsRes.data.blogs);
      } catch (err) {
        console.error('Error fetching profile info:', err);
        setError('Failed to fetch profile details.');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchProfileAndBlogs();
    }
  }, [user]);

  if (loading) {
    return (
      <div className="flex-center" style={{ minHeight: '60vh' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  if (error || !profileData) {
    return (
      <div className="empty-state">
        <h2 className="empty-state-title">Error</h2>
        <p>{error || 'Failed to load user profile.'}</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '2rem auto' }}>
      <div className="profile-card">
        <div className="profile-avatar">
          {profileData.username.substring(0, 2).toUpperCase()}
        </div>
        <h2 style={{ textAlign: 'center', marginBottom: '1.5rem' }}>User Profile</h2>
        
        <div className="profile-info-row">
          <span className="profile-info-label">User ID</span>
          <span className="profile-info-value" style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
            {profileData._id}
          </span>
        </div>

        <div className="profile-info-row">
          <span className="profile-info-label">Username</span>
          <span className="profile-info-value">{profileData.username}</span>
        </div>

        <div className="profile-info-row">
          <span className="profile-info-label">Email Address</span>
          <span className="profile-info-value">{profileData.email}</span>
        </div>
      </div>

      <div style={{ marginTop: '3rem' }}>
        <h3 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>My Articles ({myBlogs.length})</h3>
        
        {myBlogs.length === 0 ? (
          <div className="empty-state" style={{ padding: '2rem' }}>
            <p>You haven't written any blog posts yet.</p>
            <Link to="/create" className="nav-btn" style={{ display: 'inline-block', marginTop: '1rem' }}>
              Write Your First Post
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {myBlogs.map((blog) => (
              <div
                key={blog._id}
                className="comment-card flex-between"
                style={{ background: 'var(--bg-secondary)', padding: '1rem 1.5rem' }}
              >
                <div>
                  <h4 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>
                    <Link to={`/blogs/${blog._id}`} style={{ color: 'inherit' }}>
                      {blog.title}
                    </Link>
                  </h4>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Posted on {new Date(blog.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Link to={`/edit/${blog._id}`} className="action-btn-edit">
                    Edit
                  </Link>
                  <Link to={`/blogs/${blog._id}`} className="action-btn-edit" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-primary)' }}>
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
