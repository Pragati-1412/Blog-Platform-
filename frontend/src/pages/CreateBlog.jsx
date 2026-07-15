import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import RichTextEditor from '../components/RichTextEditor';
import ImageUploader from '../components/ImageUploader';
import ToastContext from '../context/ToastContext';

const CreateBlog = () => {
  const navigate = useNavigate();
  const { showToast } = useContext(ToastContext);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [image, setImage] = useState('');
  const [category, setCategory] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [categories, setCategories] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [fetchingCategories, setFetchingCategories] = useState(true);
  const [error, setError] = useState(null);

  // Fetch available categories list
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await API.get('/categories');
        setCategories(data);
        if (data.length > 0) {
          setCategory(data[0]._id); // Select first category by default
        }
      } catch (err) {
        console.error('Error fetching categories:', err);
        showToast('Failed to load blog categories.', 'error');
      } finally {
        setFetchingCategories(false);
      }
    };
    fetchCategories();
  }, [showToast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || !category) {
      setError('Title, Content, and Category are required.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data } = await API.post('/blogs', {
        title,
        content,
        image,
        category,
        tags: tagsInput,
      });

      showToast('Article published successfully!', 'success');
      navigate(`/blogs/${data._id}`);
    } catch (err) {
      console.error('Error publishing blog post:', err);
      setError(err.response?.data?.message || 'Failed to publish post.');
      showToast('Publication failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadError = (errMessage) => {
    showToast(errMessage, 'error');
  };

  return (
    <div style={{ maxWidth: '800px', margin: '2rem auto' }}>
      <div className="form-card" style={{ maxWidth: '100%', margin: '0' }}>
        <h2 className="form-title">Create Blog Post</h2>
        <p className="form-subtitle">Share your knowledge with developers globally. Markdown formatting is supported.</p>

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
                disabled={fetchingCategories}
                required
              >
                {fetchingCategories ? (
                  <option>Loading categories...</option>
                ) : (
                  categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))
                )}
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

          <button type="submit" className="form-btn" disabled={loading}>
            {loading ? 'Publishing...' : 'Publish Blog Post'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateBlog;
export { CreateBlog };
