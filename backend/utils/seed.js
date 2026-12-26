require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const seedDatabase = require('./seedData');

const runSeed = async () => {
  try {
    await connectDB();
    await seedDatabase();
    console.log('Database seeded successfully across all 10 collections!');
    console.log('Demo Accounts (Password: Password@123):');
    console.log('  Admin:   admin@sms.edu');
    console.log('  Faculty: faculty@sms.edu');
    console.log('  Student: student@sms.edu');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

runSeed();
