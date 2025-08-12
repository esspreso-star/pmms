const express = require('express');
const jwt = require('jsonwebtoken');
const Project = require('../models/Project');
const User = require('../models/User');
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
  if (req.user.role !== 'Coordinator' && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Unauthorized' });
  }
  const { title, description, mentorId, menteeIds } = req.body;
  try {
    const project = await Project.create({ title, description, mentorId, status: 'Proposed' });
    if (menteeIds) await project.setMentees(menteeIds);
    res.status(201).json(project);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const projects = await Project.findAll({
      include: [{ model: User, as: 'mentor' }, { model: User, as: 'mentees' }],
    });
    res.json(projects);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;