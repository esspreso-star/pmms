const express = require('express');
const jwt = require('jsonwebtoken');
const Feedback = require('../models/Feedback');
const User = require('../models/User');
const Project = require('../models/Project');
const router = express.Router();

const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = jwt.verify(token, 'secret');
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

router.post('/', authenticate, async (req, res) => {
  if (req.user.role !== 'Mentor' && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Unauthorized' });
  }
  const { rating, comments, menteeId, projectId } = req.body;
  try {
    const feedback = await Feedback.create({
      rating,
      comments,
      mentorId: req.user.id,
      menteeId,
      projectId,
    });
    res.status(201).json(feedback);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/project/:projectId', authenticate, async (req, res) => {
  try {
    const feedback = await Feedback.findAll({
      where: { projectId: req.params.projectId },
      include: [
        { model: User, as: 'mentor' },
        { model: User, as: 'mentee' },
        { model: Project },
      ],
    });
    res.json(feedback);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;