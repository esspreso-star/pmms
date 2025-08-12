const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./user');

const Project = sequelize.define('Project', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('Proposed', 'Active', 'Completed'),
    defaultValue: 'Proposed',
  },
});

Project.belongsTo(User, { as: 'mentor', foreignKey: 'mentorId' });
Project.belongsToMany(User, { as: 'mentees', through: 'ProjectMentees' });

module.exports = Project;