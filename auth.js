 const express = require('express');
const router = express.Router();
const sequelize = require('../config/database');
const { Op } = require('sequelize');
const User = require('../models/User')(sequelize);
const jwt = require('jsonwebtoken');

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    const user = await User.findOne({ 
      where: {
        [Op.or]: [{ username: username }, { email: username }]
      },
      paranoid: true, // Respect soft deletes
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Log the user object to verify it's a proper instance
    console.log('User instance:', user instanceof User, user.toJSON());

    // Verify comparePassword exists
    if (typeof user.comparePassword !== 'function') {
      console.error('comparePassword is not a function on user:', user);
      throw new Error('User model is missing comparePassword method');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not defined');
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      secret,
      { expiresIn: '1h' }
    );

    res.json({ token, user: user.getSafeUser() });
  } catch (error) {
    console.error('Login error:', {
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { username, name, email, password, projectTitle, mentorId, role } = req.body;

    if (!username || !name || !email || !password) {
      return res.status(400).json({ message: 'Username, name, email, and password are required' });
    }

    const existingUser = await User.findOne({ 
      where: { email },
      paranoid: true,
    });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const user = await User.create({
      username,
      name,
      email,
      password,
      projectTitle: projectTitle || null,
      mentorId: mentorId ? parseInt(mentorId) : null,
      role: role || 'mentee',
    });

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not defined');
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      secret,
      { expiresIn: '1h' }
    );

    res.status(201).json({ token, user: user.getSafeUser(), message: 'User registered successfully' });
  } catch (error) {
    console.error('Register error:', {
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error during registration', error: error.message });
  }
});

router.get('/mentors', async (req, res) => {
  try {
    const mentors = await User.findAll({ 
      where: { role: 'mentor' },
      paranoid: true,
    });
    res.json(mentors.map(mentor => mentor.getSafeUser()));
  } catch (error) {
    console.error('Error fetching mentors:', {
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;