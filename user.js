 const { DataTypes } = require('sequelize');
const bcryptjs = require('bcryptjs');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    username: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true,
      },
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [8, 128],
      },
    },
    projectTitle: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    mentorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    role: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'mentee',
      validate: {
        isIn: [['mentee', 'mentor', 'admin']],
      },
    },
  }, {
    tableName: 'Users',
    timestamps: true,
    paranoid: true,
    hooks: {
      beforeCreate: async (user) => {
        try {
          if (user.password) {
            const salt = await bcryptjs.genSalt(10);
            user.password = await bcryptjs.hash(user.password, salt);
          }
        } catch (error) {
          console.error('Error in beforeCreate hook:', {
            message: error.message,
            stack: error.stack,
          });
          throw new Error('Failed to hash password');
        }
      },
      beforeUpdate: async (user) => {
        try {
          if (user.changed('password')) {
            const salt = await bcryptjs.genSalt(10);
            user.password = await bcryptjs.hash(user.password, salt);
          }
        } catch (error) {
          console.error('Error in beforeUpdate hook:', {
            message: error.message,
            stack: error.stack,
          });
          throw new Error('Failed to hash password');
        }
      },
    },
  });

  User.prototype.comparePassword = function (candidatePassword) {
    try {
      return bcryptjs.compareSync(candidatePassword, this.password);
    } catch (error) {
      console.error('Error comparing password:', {
        message: error.message,
        stack: error.stack,
      });
      throw new Error('Password comparison failed');
    }
  };

  User.prototype.getSafeUser = function () {
    return {
      id: this.id,
      username: this.username,
      name: this.name,
      email: this.email,
      projectTitle: this.projectTitle,
      mentorId: this.mentorId,
      role: this.role,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  };

  // Define relationships
  User.belongsTo(User, { as: 'mentor', foreignKey: 'mentorId' });

  return User;
};