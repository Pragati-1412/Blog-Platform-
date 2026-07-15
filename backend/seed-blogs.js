import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/User.js';
import Blog from './models/Blog.js';
import Category from './models/Category.js';
import Comment from './models/Comment.js';

dotenv.config();

const blogsData = [
  {
    title: 'Getting Started with React 19',
    content: 'React 19 introduces exciting changes including Server Components, the Actions API, new hooks like useFormStatus, and the automatic React Compiler. In this post, we explore how these changes improve performance and simplify state management. We will look at how the compiler removes the need for manual useMemo and useCallback hooks.',
    image: '/uploads/dummy-react19.jpg',
    categoryName: 'Programming',
    tags: ['React', 'Frontend', 'Programming'],
  },
  {
    title: 'Mastering Node.js Streams',
    content: 'Streams are one of the core concepts that power high-performance Node.js applications. They enable reading and writing data efficiently by chunking datasets, rather than loading everything into memory. Learn how to use writable, readable, duplex, and transform streams in real-world scenarios.',
    image: '/uploads/dummy-node.jpg',
    categoryName: 'Programming',
    tags: ['Node', 'Backend', 'Programming'],
  },
  {
    title: 'Designing Premium User Interfaces',
    content: 'UI/UX design is more than just visual aesthetics. It is about creating a clear visual hierarchy, utilizing consistent spacing, choosing complementary typography, and implementing micro-animations that guide the user journey. We explore principles like grid layouts, typography hierarchies, and dark mode styling.',
    image: '/uploads/dummy-ui.jpg',
    categoryName: 'Design',
    tags: ['Design', 'UI', 'UX'],
  },
  {
    title: 'Introduction to Mongoose Schemas',
    content: 'Learn how to design robust, clean database schemas using Mongoose and MongoDB. We cover defining types, custom validators, pre-save password hashing hooks, virtual properties, population relationships, and creating custom schema methods to simplify querying.',
    image: '/uploads/dummy-mongo.jpg',
    categoryName: 'Tutorials',
    tags: ['MongoDB', 'Mongoose', 'Databases'],
  },
  {
    title: 'A Day in the Life of a Remote Developer',
    content: 'Working remotely offers incredible flexibility but also requires a high level of self-discipline. Here is a breakdown of my daily routine, productivity tools (like Notion and Slack), setting physical boundaries at home, managing distraction, and work-life balance strategies.',
    image: '/uploads/dummy-lifestyle.jpg',
    categoryName: 'Lifestyle',
    tags: ['Lifestyle', 'RemoteWork', 'Productivity'],
  },
  {
    title: 'Understanding CSS Grid and Flexbox',
    content: 'Grid and Flexbox are the two modern layout models in CSS. While Flexbox is great for one-dimensional layouts (either a row or a column), Grid is designed for two-dimensional structures (both rows and columns simultaneously). Learn when to use each for responsive designs.',
    image: '/uploads/dummy-css.jpg',
    categoryName: 'Design',
    tags: ['CSS', 'Design', 'Frontend'],
  },
  {
    title: 'Building Secure REST APIs in Express',
    content: 'Security is critical for web services. Learn how to implement JWT authentication, rate limiting to prevent DDoS, Helmet headers, CORS configuration, and body sanitizers to prevent SQL/NoSQL injections in Express.js backends.',
    image: '/uploads/dummy-security.jpg',
    categoryName: 'Programming',
    tags: ['Express', 'Node', 'Security'],
  },
  {
    title: 'Top 10 VS Code Extensions for JS Developers',
    content: 'Improve your coding speed and quality with these highly recommended extensions. We discuss ESLint, Prettier, GitLens for branch management, Thunder Client for REST queries, and Live Share for pair programming collaborations.',
    image: '/uploads/dummy-vscode.jpg',
    categoryName: 'Technology',
    tags: ['Technology', 'VSCode', 'JavaScript'],
  },
  {
    title: 'Microservices Architecture Explained',
    content: 'Microservices divide a monolithic application into small, independent services communicating via APIs or event brokers. We discuss the benefits of modular scaling, challenges like distributed tracing, and key design patterns.',
    image: '/uploads/dummy-micro.jpg',
    categoryName: 'Technology',
    tags: ['Architecture', 'Microservices', 'Cloud'],
  },
  {
    title: 'Clean Code Principles in JavaScript',
    content: 'Writing code that works is easy, but writing maintainable code is hard. We explore SOLID principles, descriptive naming, function single-responsibility, linting checks, and writing unit tests to guarantee code quality.',
    image: '/uploads/dummy-clean.jpg',
    categoryName: 'Programming',
    tags: ['JavaScript', 'CleanCode', 'Programming'],
  },
  {
    title: 'Git Version Control Best Practices',
    content: 'Learn how to manage branches efficiently, write clear commit messages, resolve merge conflicts, use git rebase to squash commits, and coordinate team collaborations on GitHub.',
    image: '/uploads/dummy-git.jpg',
    categoryName: 'Tutorials',
    tags: ['Git', 'GitHub', 'Tutorials'],
  },
  {
    title: 'The Rise of TypeScript in Web Apps',
    content: 'TypeScript adds static typing to JavaScript, catching bugs before they hit production. We outline why companies are migrating their codebases and how it helps auto-documentation in large teams.',
    image: '/uploads/dummy-ts.jpg',
    categoryName: 'Technology',
    tags: ['TypeScript', 'Technology', 'WebDev'],
  },
  {
    title: 'Designing Themes with CSS Variables',
    content: 'Implementing dark mode is simple with CSS custom properties. We show how to structure color palettes, detect system preferences using media queries, and toggle themes in React components.',
    image: '/uploads/dummy-theme.jpg',
    categoryName: 'Design',
    tags: ['CSS', 'Design', 'Themes'],
  },
  {
    title: 'Deploying Node.js Apps to AWS EC2',
    content: 'A step-by-step tutorial on deploying Express backends to AWS. Includes setting up Nginx as a reverse proxy, configuring SSL with Let\'s Encrypt, and keeping processes alive with PM2.',
    image: '/uploads/dummy-aws.jpg',
    categoryName: 'Tutorials',
    tags: ['Deploy', 'AWS', 'Cloud'],
  },
  {
    title: 'Healthy Habits for Software Engineers',
    content: 'Sitting all day can impact physical and mental performance. Discover workspace ergonomics, eye-strain relief exercises, staying hydrated, and structuring micro-breaks to avoid burnout.',
    image: '/uploads/dummy-health.jpg',
    categoryName: 'Lifestyle',
    tags: ['Lifestyle', 'Health', 'TechLife'],
  },
];

const seedDB = async () => {
  try {
    await connectDB();

    console.log('Seeding Database...');

    // 1. Seed Categories if empty or clean
    const categoryNames = ['Technology', 'Programming', 'Design', 'Tutorials', 'Lifestyle'];
    for (const name of categoryNames) {
      const catExists = await Category.findOne({ name });
      if (!catExists) {
        await Category.create({ name });
      }
    }
    const categoriesMap = {};
    const dbCategories = await Category.find({});
    dbCategories.forEach(cat => {
      categoriesMap[cat.name] = cat._id;
    });
    console.log('✅ Categories active.');

    // 2. Seed 3 Users
    const usersData = [
      { username: 'john_doe', email: 'john@example.com', password: 'password123' },
      { username: 'alice_dev', email: 'alice@example.com', password: 'password123' },
      { username: 'bob_coder', email: 'bob@example.com', password: 'password123' }
    ];
    
    const userIds = [];
    for (const u of usersData) {
      let user = await User.findOne({ email: u.email });
      if (!user) {
        user = await User.create(u);
      }
      userIds.push(user._id);
    }
    console.log('✅ Authors seeded.');

    // 3. Clear existing blogs and seed 15 realistic blogs
    await Blog.deleteMany({});
    await Comment.deleteMany({});
    
    for (let i = 0; i < blogsData.length; i++) {
      const item = blogsData[i];
      const authorId = userIds[i % userIds.length];
      const categoryId = categoriesMap[item.categoryName];

      const blog = await Blog.create({
        title: item.title,
        content: item.content,
        image: item.image,
        category: categoryId,
        tags: item.tags,
        author: authorId,
        // Give posts slightly spaced dates so they display newest-first correctly
        createdAt: new Date(Date.now() - i * 60 * 60 * 1000) 
      });

      // Add a random like or comment
      const commenterId = userIds[(i + 1) % userIds.length];
      const likerId = userIds[(i + 2) % userIds.length];

      // Add like
      blog.likes.push(likerId);
      await blog.save();

      // Add comment
      await Comment.create({
        blog: blog._id,
        user: commenterId,
        text: `Great insights on ${item.title}! Thanks for sharing.`,
      });
    }

    console.log('✅ 15 blogs seeded successfully with comments & likes.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
};

seedDB();
