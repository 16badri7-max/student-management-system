const mongoose = require('mongoose');

/**
 * Connect to MongoDB Atlas (or local/in-memory MongoDB for dev/testing).
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI environment variable is not defined');
  }

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  if (process.env.NODE_ENV !== 'test') {
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  }
  return conn;
};

module.exports = connectDB;
