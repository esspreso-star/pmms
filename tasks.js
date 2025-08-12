const express = require('express');
const jwt = require('jsonwebtoken');
const Task = require('../models/Task');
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
  if (req.user.role !== 'Mentor' && req.user.role !== 'Coordinator' && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Unauthorized' });
  }
  const { title, description, projectId, assigneeId, dueDate } = req.body;
  try {
    const task = await Task.create({ title, description, projectId, assigneeId, dueDate });
    res.status(201).json(task);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/project/:projectId', authenticate, async (req, res) => {
  try {
    const tasks = await Task.findAll({
      where: { projectId: req.params.projectId },
      include: [{ model: Project }, { model: User, as: 'assignee' }],
    });
    res.json(tasks);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;