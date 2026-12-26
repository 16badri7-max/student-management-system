require('dotenv').config();
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('./app');
const seedDatabase = require('./utils/seedData');

const PORT = process.env.PORT || 5000;

const startLocal = async () => {
  try {
    const mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    await seedDatabase();
    console.log('In-memory MongoDB started and seeded across all 10 collections.');

    app.listen(PORT, () => {
      console.log(`Backend API running on http://localhost:${PORT}`);
      console.log('Demo Accounts (Password: Password@123):');
      console.log('  Admin:   admin@sms.edu');
      console.log('  Faculty: faculty@sms.edu');
      console.log('  Student: student@sms.edu');
    });
  } catch (error) {
    console.error('Failed to start local server:', error);
    process.exit(1);
  }
};

startLocal();
