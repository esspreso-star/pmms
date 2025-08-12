 const sequelize = require('../config/database');
const User = require('../models/User')(sequelize);
const bcryptjs = require('bcryptjs');

const seedDatabase = async () => {
  try {
    console.log('Starting sync process...');

    // Manually drop the table to ensure a clean slate
    await sequelize.query('DROP TABLE IF EXISTS Users');
    console.log('Table dropped manually.');

    // Force sync to recreate the table based on the current model
    await sequelize.sync({ force: true });
    console.log('Database schema recreated.');

    // Log current table schema to verify
    const [results] = await sequelize.query("PRAGMA table_info('Users');");
    console.log('Current Users table schema:', results);

    // Clear any existing data (redundant with force but ensures consistency)
    await User.destroy({ truncate: true });
    console.log('Existing user data cleared.');

    const commonPassword = 'SecurePass2025!'; // Let model hash it

    const users = [
      { 
        username: 'alice.johnson',
        name: 'Alice Johnson',
        email: 'alice.johnson@example.com',
        password: commonPassword,
        role: 'admin',
        expertise: null,
        availability: null,
        projectTitle: null,
        mentorId: null
      },
      { 
        username: 'bob.smith',
        name: 'Bob Smith',
        email: 'bob.smith@example.com',
        password: commonPassword,
        role: 'mentor',
        expertise: 'Web Development',
        availability: 'Weekdays 9-5',
        projectTitle: null,
        mentorId: null
      },
      { 
        username: 'clara.davis',
        name: 'Clara Davis',
        email: 'clara.davis@example.com',
        password: commonPassword,
        role: 'mentor',
        expertise: 'Data Science',
        availability: 'Evenings',
        projectTitle: null,
        mentorId: null
      },
      { 
        username: 'david.lee',
        name: 'David Lee',
        email: 'david.lee@example.com',
        password: commonPassword,
        role: 'mentee',
        expertise: 'Beginner Web Development',
        availability: 'Flexible',
        projectTitle: 'My Web App',
        mentorId: null
      },
      { 
        username: 'emma.wilson',
        name: 'Emma Wilson',
        email: 'emma.wilson@example.com',
        password: commonPassword,
        role: 'mentee',
        expertise: 'Beginner Data Science',
        availability: 'Weekends',
        projectTitle: 'Data Analysis Tool',
        mentorId: null
      }
    ];

    // Validate required fields before insertion
    console.log('Validating user data...');
    users.forEach(user => {
      if (!user.name) {
        throw new Error(`Missing name for user: ${user.username}`);
      }
    });

    console.log('Inserting users...');
    const createdUsers = await User.bulkCreate(users, {
      individualHooks: true, // For password hashing
      returning: true,       // Ensure all fields are returned
      validate: true         // Force model validation
    });
    console.log('Users inserted:', createdUsers.map(u => u.username));

    // Update mentor assignments
    console.log('Setting up mentor relationships...');
    const bob = await User.findOne({ where: { username: 'bob.smith' } });
    const clara = await User.findOne({ where: { username: 'clara.davis' } });
    
    await User.update({ mentorId: bob.id }, { where: { username: 'david.lee' } });
    await User.update({ mentorId: clara.id }, { where: { username: 'emma.wilson' } });
    console.log('Mentor assignments completed.');

    console.log('Database seeded successfully!');
    console.log('Admin credentials:');
    console.log('Username: alice.johnson');
    console.log('Password: SecurePass2025!');
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

// Run the seeder if executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = seedDatabase;