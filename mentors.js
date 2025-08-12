 const express = require('express');
const router = express.Router();
const sequelize = require('../config/database');
const User = sequelize.models.User; // Access the initialized model from sequelize

// GET /api/mentors - Fetch all users with role 'mentor'
router.get('/', async (req, res) => {
  console.log('Mentors route hit'); // Debug log
  try {
    const mentors = await User.findAll({
      where: {
        role: 'mentor',
        deletedAt: null, // Respect soft deletes
      },
      attributes: ['id', 'username', 'name', 'email', 'projectTitle', 'mentorId', 'role', 'createdAt', 'updatedAt'],
    });
    if (!mentors || mentors.length === 0) {
      return res.status(200).json([]); // Return empty array if no mentors
    }
    const safeMentors = mentors.map(mentor => {
      if (typeof mentor.getSafeUser === 'function') {
        return mentor.getSafeUser();
      }
      return {
        id: mentor.id,
        username: mentor.username,
        name: mentor.name,
        email: mentor.email,
        projectTitle: mentor.projectTitle,
        mentorId: mentor.mentorId,
        role: mentor.role,
        createdAt: mentor.createdAt,
        updatedAt: mentor.updatedAt,
      };
    });
    res.json(safeMentors);
  } catch (error) {
    console.error('Error fetching mentors:', {
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error while fetching mentors', error: error.message });
  }
});

module.exports = router;