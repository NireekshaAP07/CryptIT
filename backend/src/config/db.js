const mongoose = require('mongoose');

/**
 * Connect to MongoDB with retry logic
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/zynex_cert_db', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`[DB] MongoDB Connected: ${conn.connection.host}`);
    console.log(`[DB] MongoDB URI: ${process.env.MONGO_URI}`);
  } catch (error) {
    console.error(`[DB] MongoDB connection error: ${error.message}`);
    // Retry after 5 seconds
    setTimeout(connectDB, 5000);
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('[DB] MongoDB disconnected. Reconnecting...');
  connectDB();
});

module.exports = { connectDB };
