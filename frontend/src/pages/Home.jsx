import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import API from '../api/axios';
import AuthContext from '../context/AuthContext';
import ToastContext from '../context/ToastContext';
import { getImageUrl, handleImageError } from '../utils/imageHelper';

const Home = () => {
  const { user } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Feeds state managers
  const [blogs, setBlogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState([]);
  
  // Active Filter state managers
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [userBookmarks, setUserBookmarks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [fetchingCategories, setFetchingCategories] = useState(true);
  const [error, setError] = useState(null);

  // Sync URL search params with filters state on load/change
  useEffect(() => {
    const s = searchParams.get('search') || '';
    const c = searchParams.get('category') || '';
    const t = searchParams.get('tag') || '';
    const a = searchParams.get('author') || '';
    const p = parseInt(searchParams.get('page')) || 1;

    setSearch(s);
    setSearchInput(s);
    setCategoryFilter(c);
    setTagFilter(t);
    setAuthorFilter(a);
    setPage(p);
  }, [searchParams]);

  // Set Page Titles & SEO Meta description
  useEffect(() => {
    document.title = 'MERN Blog Platform | Developer Hub';
    document.querySelector('meta[name="description"]')?.setAttribute(
      'content',
      'Discover clean insights, programming guidelines, coding tutorials, and developer articles.'
    );
  }, []);

  // Fetch Categories list
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await API.get('/categories');
        setCategories(data);
      } catch (err) {
        console.error('Error fetching categories list:', err);
      } finally {
        setFetchingCategories(false);
      }
    };
    fetchCategories();
  }, []);

  // Fetch logged in user's bookmarks list to toggle buttons state
  useEffect(() => {
    const fetchBookmarks = async () => {
      if (user) {
        try {
          const { data } = await API.get('/auth/bookmarks');
          setUserBookmarks(data.map((b) => b._id));
        } catch (err) {
          console.error('Error loading user bookmarks:', err);
        }
      }
    };
    fetchBookmarks();
  }, [user]);

  // Fetch Blogs
  useEffect(() => {
    const fetchBlogs = async () => {
      setLoading(true);
      setError(null);
      try {
        let url = `/blogs?page=${page}&limit=6`;
        if (search) {
          url += `&search=${encodeURIComponent(search)}`;
        }
        if (categoryFilter) {
          url += `&category=${categoryFilter}`;
        }
        if (tagFilter) {
          url += `&tag=${encodeURIComponent(tagFilter)}`;
        }
        if (authorFilter) {
          url += `&author=${authorFilter}`;
        }
        
        const { data } = await API.get(url);
        setBlogs(data.blogs);
        setTotalPages(data.pages);

        if (authorFilter && data.blogs.length > 0) {
          const match = data.blogs.find((b) => b.author?._id === authorFilter);
          if (match && match.author) {
            setAuthorName(match.author.username);
          }
        }
      } catch (err) {
        console.error('Error loading blog feeds:', err);
        setError('Could not retrieve blog entries from server.');
      } finally {
        setLoading(false);
      }
    };
    fetchBlogs();
  }, [page, search, categoryFilter, tagFilter, authorFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleAuthorClick = (authorId, authorUsername) => {
    setAuthorFilter(authorId);
    setAuthorName(authorUsername);
    setPage(1);
  };

  const handleCategoryClick = (catId) => {
    setCategoryFilter(catId);
    setPage(1);
  };

  const handleTagClick = (tag) => {
    setTagFilter(tag);
    setPage(1);
  };

  const handleBookmarkToggle = async (e, blogId) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      showToast('Please login to bookmark articles.', 'warning');
      navigate('/login');
      return;
    }

    try {
      const { data } = await API.put(`/auth/bookmark/${blogId}`);
      const isNowSaved = data.bookmarks.includes(blogId);
      
      if (isNowSaved) {
        setUserBookmarks([...userBookmarks, blogId]);
        showToast('Article saved in Bookmarks!', 'success');
      } else {
        setUserBookmarks(userBookmarks.filter((id) => id !== blogId));
        showToast('Removed from Bookmarks.', 'info');
      }
    } catch (err) {
      console.error('Error bookmarking post:', err);
      showToast('Action failed.', 'error');
    }
  };

  // Filters clears helpers
  const clearAuthor = () => { setAuthorFilter(''); setAuthorName(''); setPage(1); };
  const clearTag = () => { setTagFilter(''); setPage(1); };
  const clearSearch = () => { setSearch(''); setSearchInput(''); setPage(1); };
  const clearAllFilters = () => {
    setSearch('');
    setSearchInput('');
    setCategoryFilter('');
    setTagFilter('');
    setAuthorFilter('');
    setAuthorName('');
    setPage(1);
  };

  return (
    <div>
      <div className="feed-header">
        <div className="feed-title-section">
          <h1>Explore the Blogosphere</h1>
          <p>Read clean insights, programming guidelines, coding tutorials, and developer articles.</p>
        </div>
        {user && (
          <button className="nav-btn" onClick={() => navigate('/create')}>
            ✍️ Write a Blog
          </button>
        )}
      </div>

      {/* Category Horizontal Filter List Bar */}
      {!fetchingCategories && categories.length > 0 && (
        <div className="categories-filter-bar">
          <button
            onClick={() => handleCategoryClick('')}
            className={`category-tab ${categoryFilter === '' ? 'active' : ''}`}
          >
            All Topics
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              onClick={() => handleCategoryClick(cat._id)}
              className={`category-tab ${categoryFilter === cat._id ? 'active' : ''}`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Search Input Bar */}
      <div className="search-filter-bar">
        <form onSubmit={handleSearchSubmit} className="search-input-wrapper">
          <input
            type="text"
            className="form-control"
            placeholder="Search by title or content..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="search-btn">
            Search
          </button>
        </form>

        {/* Filters indicators */}
        {(search || tagFilter || authorFilter) && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {search && (
              <span className="filter-badge">
                Search: "{search}"
                <button className="filter-badge-close" onClick={clearSearch}>×</button>
              </span>
            )}
            {tagFilter && (
              <span className="filter-badge">
                Tag: #{tagFilter}
                <button className="filter-badge-close" onClick={clearTag}>×</button>
              </span>
            )}
            {authorFilter && (
              <span className="filter-badge">
                Author: {authorName}
                <button className="filter-badge-close" onClick={clearAuthor}>×</button>
              </span>
            )}
          </div>
        )}
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Loading Skeletons */}
      {loading ? (
        <div className="blogs-grid">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="skeleton-card skeleton-pulse">
              <div className="skeleton-media"></div>
              <div className="skeleton-body">
                <div className="skeleton-line" style={{ width: '40%', marginBottom: '1.25rem' }}></div>
                <div className="skeleton-line" style={{ height: '22px' }}></div>
                <div className="skeleton-line" style={{ width: '70%', height: '22px', marginBottom: '1.25rem' }}></div>
                <div className="skeleton-line"></div>
                <div className="skeleton-line" style={{ width: '90%' }}></div>
              </div>
            </div>
          ))}
        </div>
      ) : blogs.length === 0 ? (
        <div className="empty-state">
          <h2 className="empty-state-title">No blogs matching filters</h2>
          <p>We couldn't find any articles matching your search tags or selected topic.</p>
          <button onClick={clearAllFilters} className="nav-btn-secondary" style={{ marginTop: '1.5rem' }}>
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* Blogs Grid */}
          <div className="blogs-grid">
            {blogs.map((blog) => {
              const isBookmarked = userBookmarks.includes(blog._id);
              const imageUrl = getImageUrl(blog.image, blog.category?.name);
              
              return (
                <article key={blog._id} className="blog-card">
                  <div className="blog-card-img-wrapper">
                    <img
                      src={imageUrl}
                      alt={blog.title}
                      className="blog-card-img"
                      onError={handleImageError}
                    />
                    {blog.category && (
                      <span className="blog-card-category">{blog.category.name}</span>
                    )}
                  </div>
                  <div className="blog-card-body">
                    <div className="blog-card-meta">
                      <span>
                        By{' '}
                        <span
                          className="blog-card-author"
                          onClick={() => handleAuthorClick(blog.author?._id, blog.author?.username)}
                        >
                          {blog.author?.username || 'Deleted User'}
                        </span>
                      </span>
                      <span>{blog.readTime} min read</span>
                    </div>

                    <h3 className="blog-card-title">
                      <Link to={`/blogs/${blog._id}`} style={{ color: 'inherit' }}>
                        {blog.title}
                      </Link>
                    </h3>

                    <p className="blog-card-excerpt">
                      {blog.content.replace(/[#*`[\]]/g, '').substring(0, 100)}...
                    </p>

                    {/* Rendering tags link */}
                    {blog.tags && blog.tags.length > 0 && (
                      <div className="blog-card-tags">
                        {blog.tags.map((tag) => (
                          <span
                            key={tag}
                            className="blog-tag"
                            onClick={() => handleTagClick(tag)}
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="blog-card-footer">
                      <Link to={`/blogs/${blog._id}`} className="read-more-link">
                        Read Article →
                      </Link>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span className="blog-card-actions" style={{ marginRight: '0.5rem' }}>
                          <span>❤️ {blog.likes?.length || 0}</span>
                        </span>
                        <button
                          onClick={(e) => handleBookmarkToggle(e, blog._id)}
                          className={`action-btn-icon ${isBookmarked ? 'active' : ''}`}
                          title={isBookmarked ? 'Unsave bookmark' : 'Save bookmark'}
                        >
                          🔖
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn pagination-text-btn"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>

              {[...Array(totalPages).keys()].map((pNum) => (
                <button
                  key={pNum + 1}
                  className={`pagination-btn ${page === pNum + 1 ? 'active' : ''}`}
                  onClick={() => setPage(pNum + 1)}
                >
                  {pNum + 1}
                </button>
              ))}

              <button
                className="pagination-btn pagination-text-btn"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Home;
export { Home };
