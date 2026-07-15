import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import API from '../api/axios';
import AuthContext from '../context/AuthContext';
import RichTextEditor from '../components/RichTextEditor';
import ImageUploader from '../components/ImageUploader';
import ToastContext from '../context/ToastContext';

const EditBlog = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [image, setImage] = useState('');
  const [category, setCategory] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBlogAndCategories = async () => {
      try {
        // Fetch categories list
        const categoriesRes = await API.get('/categories');
        setCategories(categoriesRes.data);

        // Fetch blog post details
        const { data } = await API.get(`/blogs/${id}`);
        
        // Block editing if the user is not the author
        if (data.blog.author?._id !== user?._id) {
          setError('You are not authorized to edit this article.');
          setLoading(false);
          return;
        }

        setTitle(data.blog.title);
        setContent(data.blog.content);
        setImage(data.blog.image || '');
        setCategory(data.blog.category?._id || '');
        setTagsInput(data.blog.tags ? data.blog.tags.join(', ') : '');
      } catch (err) {
        console.error('Error fetching data for editing:', err);
        setError('Failed to fetch details from server.');
      } finally {
        setLoading(false);
      }
    };

    fetchBlogAndCategories();
  }, [id, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || !category) {
      setError('Title, Content, and Category are required.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await API.put(`/blogs/${id}`, {
        title,
        content,
        image,
        category,
        tags: tagsInput,
      });

      showToast('Article updated successfully!', 'success');
      navigate(`/blogs/${id}`);
    } catch (err) {
      console.error('Error updating blog post:', err);
      setError(err.response?.data?.message || 'Failed to update article.');
      showToast('Failed to save changes.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadError = (errMessage) => {
    showToast(errMessage, 'error');
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ minHeight: '60vh' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  if (error && !title) {
    return (
      <div className="empty-state">
        <h2 className="empty-state-title">Unauthorized</h2>
        <p>{error}</p>
        <Link to="/" className="nav-btn-secondary" style={{ marginTop: '1.5rem', display: 'inline-block' }}>
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '2rem auto' }}>
      <div className="form-card" style={{ maxWidth: '100%', margin: '0' }}>
        <h2 className="form-title">Edit Blog Post</h2>
        <p className="form-subtitle">Make your amendments. Format support includes full Markdown.</p>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="title">
              Blog Title
            </label>
            <input
              type="text"
              id="title"
              className="form-control"
              placeholder="e.g. Building microservices with Node.js"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Cover Image</label>
            <ImageUploader
              value={image}
              onUploadSuccess={setImage}
              onUploadError={handleUploadError}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tags">
                Tags (comma separated)
              </label>
              <input
                type="text"
                id="tags"
                className="form-control"
                placeholder="e.g. Node, React, Tutorial"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Content Body</label>
            <RichTextEditor value={content} onChange={setContent} />
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button type="submit" className="form-btn" style={{ flex: '2', marginTop: '0' }} disabled={submitting}>
              {submitting ? 'Saving Changes...' : 'Save Changes'}
            </button>
            <button
              type="button"
              className="nav-btn-secondary"
              style={{ flex: '1', borderRadius: 'var(--radius-md)' }}
              onClick={() => navigate(`/blogs/${id}`)}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditBlog;
export { EditBlog };
