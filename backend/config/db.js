const mongoose = require('mongoose');

/**
 * Connects to MongoDB using Mongoose.
 * @param {string} [mongoUri] - Optional connection string override (used in tests).
 * @returns {Promise<typeof mongoose>}
 */
async function connectDB(mongoUri = process.env.MONGODB_URI) {
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not defined.');
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(mongoUri);
  return conn;
}

module.exports = { connectDB };
