 const express = require('express');
const router = express.Router();
const sequelize = require('../config/database');
const User = require('../models/User')(sequelize); // Fixed require statement
const jwt = require('jsonwebtoken');

// Authentication middleware
const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not defined');
    }
    const decoded = jwt.verify(token, secret);
    if (!decoded.id || !decoded.username || !decoded.role) {
      throw new Error('Invalid token payload');
    }
    req.user = decoded;
    next();
  } catch (error) {
    console.error('Token verification error:', {
      message: error.message,
      stack: error.stack,
    });
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// GET /api/users/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      paranoid: true, // Respect soft deletes
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user.getSafeUser());
  } catch (error) {
    console.error('Error fetching user:', {
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

module.exports = router;