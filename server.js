 require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const mentorRoutes = require('./routes/mentors');
const User = require('./models/User')(sequelize);
const bcryptjs = require('bcryptjs');
const app = express();

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/mentors', mentorRoutes);

// Add registration route
app.post('/api/register', async (req, res) => {
  try {
    const { username, name, email, password, projectTitle, mentorId } = req.body;

    // Validate required fields
    if (!username || !name || !email || !password) {
      return res.status(400).json({ error: 'All fields (username, name, email, password) are required.' });
    }

    // Check for existing user
    const existingUser = await User.findOne({ where: { email }, paranoid: false });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    // Hash password
    const hashedPassword = await bcryptjs.hash(password, 10);

    // Create new user
    const newUser = await User.create({
      username,
      name,
      email,
      password: hashedPassword,
      projectTitle,
      mentorId,
      role: 'mentee', // Default role
    });

    res.status(201).json({ message: 'Registration successful', user: newUser });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Sync database and start server
const PORT = process.env.PORT || 5000;

async function initializeServer() {
  try {
    await sequelize.authenticate();
    console.log('Connected to SQLite');

    // Disable foreign keys temporarily
    await sequelize.query('PRAGMA foreign_keys = OFF;');

    // Create table if not exists (no alter or force)
    await sequelize.sync({ force: false });
    console.log('Table created if not exists');

    // Get current columns
    const columnInfo = await sequelize.query('PRAGMA table_info(Users)', { type: sequelize.QueryTypes.SELECT });
    const columns = columnInfo.map(col => col.name);

    // Add missing columns with ALTER TABLE
    if (!columns.includes('role')) {
      await sequelize.query('ALTER TABLE Users ADD COLUMN `role` VARCHAR(255) NOT NULL DEFAULT \'mentee\';');
      console.log('Added role column');
    }
    if (!columns.includes('deletedAt')) {
      await sequelize.query('ALTER TABLE Users ADD COLUMN `deletedAt` DATETIME;');
      console.log('Added deletedAt column');
    }

    // Validate existing data
    const users = await sequelize.query(
      'SELECT id, username, name, email, password, role, mentorId, deletedAt FROM Users',
      { type: sequelize.QueryTypes.SELECT }
    );

    for (const user of users) {
      let updates = {};
      let needsUpdate = false;

      // Validate username
      if (!user.username || user.username.trim() === '') {
        console.warn(`Invalid username for user ${user.id}. Setting to 'user_${user.id}'.`);
        updates.username = `user_${user.id}`;
        needsUpdate = true;
      }

      // Validate name
      if (!user.name || user.name.trim() === '') {
        console.warn(`Invalid name for user ${user.id}. Setting to 'Unknown'.`);
        updates.name = 'Unknown';
        needsUpdate = true;
      }

      // Validate email
      if (!user.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email.trim())) {
        console.warn(`Invalid email for user ${user.id}. Setting to 'user_${user.id}@example.com'.`);
        updates.email = `user_${user.id}@example.com`;
        needsUpdate = true;
      }

      // Validate password (check if it looks like a hashed password)
      const isHashed = user.password && (user.password.startsWith('$2a$') || user.password.startsWith('$2b$'));
      if (!user.password || !isHashed) {
        console.warn(`Invalid or non-hashed password for user ${user.id}. Setting to default.`);
        updates.password = await bcryptjs.hash('defaultpassword123', 10);
        needsUpdate = true;
      }

      // Validate role
      if (!['mentee', 'mentor', 'admin'].includes(user.role)) {
        console.warn(`Invalid role for user ${user.id}. Setting to 'mentee'.`);
        updates.role = 'mentee';
        needsUpdate = true;
      }

      // Validate mentorId
      if (user.mentorId) {
        const mentor = await User.findOne({ where: { id: user.mentorId }, paranoid: true });
        if (!mentor) {
          console.warn(`Invalid mentorId ${user.mentorId} for user ${user.id}. Setting to NULL.`);
          updates.mentorId = null;
          needsUpdate = true;
        }
      }

      // Skip updating soft-deleted records
      if (user.deletedAt) {
        console.warn(`Soft-deleted user ${user.id} found. Skipping validation.`);
        continue;
      }

      // Apply updates if needed
      if (needsUpdate) {
        await sequelize.query(
          'UPDATE Users SET username = :username, name = :name, email = :email, password = :password, role = :role, mentorId = :mentorId WHERE id = :id',
          {
            replacements: {
              id: user.id,
              username: updates.username || user.username,
              name: updates.name || user.name,
              email: updates.email || user.email,
              password: updates.password || user.password,
              role: updates.role || user.role,
              mentorId: updates.mentorId !== undefined ? updates.mentorId : user.mentorId,
            },
            type: sequelize.QueryTypes.UPDATE,
          }
        );
      }
    }

    // Check for duplicate username (excluding soft-deleted)
    const duplicateUsernames = await sequelize.query(
      'SELECT username, COUNT(*) as count FROM Users WHERE deletedAt IS NULL GROUP BY username HAVING count > 1',
      { type: sequelize.QueryTypes.SELECT }
    );
    if (duplicateUsernames.length > 0) {
      console.error('Duplicate usernames found:', duplicateUsernames);
      throw new Error('Duplicate usernames detected. Please resolve manually.');
    }

    // Check for duplicate email (excluding soft-deleted)
    const duplicateEmails = await sequelize.query(
      'SELECT email, COUNT(*) as count FROM Users WHERE deletedAt IS NULL GROUP BY email HAVING count > 1',
      { type: sequelize.QueryTypes.SELECT }
    );
    if (duplicateEmails.length > 0) {
      console.error('Duplicate emails found:', duplicateEmails);
      throw new Error('Duplicate emails detected. Please resolve manually.');
    }

    console.log('Database synced');

    // Re-enable foreign keys
    await sequelize.query('PRAGMA foreign_keys = ON;');

    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error('Startup error:', {
      message: err.message,
      stack: err.stack,
    });
    try {
      await sequelize.query('PRAGMA foreign_keys = ON;');
    } catch (e) {
      console.error('Error re-enabling foreign keys:', e);
    }
    process.exit(1);
  }
}

initializeServer();