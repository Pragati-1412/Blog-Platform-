const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('--- STARTING PROGRAMMATIC ADVANCED API VERIFICATION ---');
  
  try {
    const timestamp = Date.now();
    const testUsername = `api_user_${timestamp}`;
    const testEmail = `api_${timestamp}@test.com`;
    const testPassword = 'password123';
    
    // Helper to log and fetch
    const apiCall = async (url, options = {}) => {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `HTTP error! Status: ${response.status}`);
      }
      return data;
    };

    // 1. REGISTER
    console.log('Testing User Registration...');
    const regRes = await apiCall(`${BASE_URL}/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        username: testUsername,
        email: testEmail,
        password: testPassword,
      }),
    });
    console.log('✅ Registration SUCCESS:', regRes.username);
    
    // 2. LOGIN
    console.log('Testing User Login...');
    const loginRes = await apiCall(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });
    const token = loginRes.token;
    const userId = loginRes._id;
    console.log('✅ Login SUCCESS, token retrieved.');
    
    // Setup Authorization Header
    const authHeaders = {
      Authorization: `Bearer ${token}`,
    };
    
    // 3. FETCH CATEGORIES (Verification of Seeding and Category Model)
    console.log('Testing Category Fetching...');
    const categories = await apiCall(`${BASE_URL}/categories`);
    if (categories.length === 0) {
      throw new Error('No categories found. Seeding failed.');
    }
    const targetCategoryId = categories[0]._id;
    console.log('✅ Category Fetching SUCCESS:', categories.map(c => c.name).join(', '));
    
    // 4. CREATE BLOG (with Category, Tags, and Cover image)
    console.log('Testing Blog Creation with Category & Tags...');
    const blogRes = await apiCall(`${BASE_URL}/blogs`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Exploring React 19 and MERN Stack APIs',
        content: 'React 19 brings exciting improvements. Combined with Mongoose and Express, we can create robust architectures. This is tagged and categorized.',
        image: '/uploads/dummy-cover.jpg',
        category: targetCategoryId,
        tags: 'React, MERN, API-Test',
      }),
    });
    const blogId = blogRes._id;
    console.log('✅ Blog Creation SUCCESS:', blogRes.title, `(ID: ${blogId})`);
    
    // 5. GET SINGLE BLOG (Check populated fields and sidebar posts generation)
    console.log('Testing Get Blog by ID & Sidebar Generation...');
    const getBlogRes = await apiCall(`${BASE_URL}/blogs/${blogId}`);
    if (getBlogRes.blog.category.name && getBlogRes.blog.readTime) {
      console.log('✅ Blog Details & Reading Time SUCCESS:', `${getBlogRes.blog.readTime} min read`);
    } else {
      throw new Error('Blog details or populated fields are missing');
    }
    
    // 6. QUERY / FILTER BY CATEGORY
    console.log('Testing Filter by Category Query...');
    const catQueryRes = await apiCall(`${BASE_URL}/blogs?category=${targetCategoryId}`);
    if (catQueryRes.blogs.some(b => b._id === blogId)) {
      console.log('✅ Category Filtering SUCCESS.');
    } else {
      throw new Error('Category filter did not list the created blog');
    }
    
    // 7. QUERY / FILTER BY TAG
    console.log('Testing Filter by Tag Query...');
    const tagQueryRes = await apiCall(`${BASE_URL}/blogs?tag=MERN`);
    if (tagQueryRes.blogs.some(b => b._id === blogId)) {
      console.log('✅ Tag Filtering SUCCESS.');
    } else {
      throw new Error('Tag filter did not list the created blog');
    }
    
    // 8. LIKE BLOG
    console.log('Testing Like System...');
    const likeRes = await apiCall(`${BASE_URL}/blogs/${blogId}/like`, {
      method: 'PUT',
      headers: authHeaders,
    });
    if (likeRes.isLiked && likeRes.likes.includes(userId)) {
      console.log('✅ Like Toggle SUCCESS (Liked).');
    } else {
      throw new Error('Like toggle failed');
    }
    
    // 9. BOOKMARK BLOG
    console.log('Testing Bookmarks System...');
    const bookmarkRes = await apiCall(`${BASE_URL}/auth/bookmark/${blogId}`, {
      method: 'PUT',
      headers: authHeaders,
    });
    if (bookmarkRes.bookmarks.includes(blogId)) {
      console.log('✅ Bookmark Toggle SUCCESS (Saved).');
    } else {
      throw new Error('Bookmark toggle failed');
    }
    
    // Verify bookmarked list
    const bookmarksList = await apiCall(`${BASE_URL}/auth/bookmarks`, {
      method: 'GET',
      headers: authHeaders,
    });
    if (bookmarksList.some(b => b._id === blogId)) {
      console.log('✅ Bookmarked Blogs Listing SUCCESS.');
    } else {
      throw new Error('Bookmarked blogs listing failed to return the post');
    }
    
    // 10. COMMENT SYSTEM (Verify comments on this blog)
    console.log('Testing Comment Creation...');
    const commentRes = await apiCall(`${BASE_URL}/comments`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        blogId: blogId,
        text: 'This is a discussion item.',
      }),
    });
    const commentId = commentRes._id;
    console.log('✅ Comment SUCCESS:', commentRes.text);
    
    // 11. DASHBOARD METRICS
    console.log('Testing User Dashboard Aggregation...');
    const dashboardRes = await apiCall(`${BASE_URL}/auth/dashboard`, {
      method: 'GET',
      headers: authHeaders,
    });
    if (
      dashboardRes.stats.totalBlogs === 1 &&
      dashboardRes.stats.totalLikesReceived === 1 &&
      dashboardRes.recentActivity.length > 0
    ) {
      console.log('✅ Dashboard Aggregation SUCCESS. Likes count matched received likes.');
    } else {
      throw new Error('Dashboard stats verification mismatch');
    }

    // 12. CLEANUP: DELETE COMMENT & BLOG
    console.log('Testing Cleanup (Deletions)...');
    await apiCall(`${BASE_URL}/comments/${commentId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    await apiCall(`${BASE_URL}/blogs/${blogId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    console.log('✅ Cleanup SUCCESS.');
    
    console.log('--- ALL ADVANCED MERN API VERIFICATION PASSED ---');
  } catch (error) {
    console.error('❌ VERIFICATION FAILED:', error.message);
    process.exit(1);
  }
}

runTests();
