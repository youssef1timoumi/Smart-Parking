// MongoDB connection (this service's own database only). Retries while MongoDB starts.
const mongoose = require('mongoose');
const config = require('./config');

async function connectDb(retries = 20) {
  mongoose.set('strictQuery', true);
  for (let i = 1; i <= retries; i++) {
    try {
      await mongoose.connect(config.mongoUrl, { serverSelectionTimeoutMS: 3000 });
      console.log(`[db] connected to ${config.mongoUrl.replace(/\/\/[^@]*@/, '//***@')}`);
      return;
    } catch (e) {
      console.log(`[db] MongoDB not ready (${i}/${retries}): ${e.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error('MongoDB unreachable');
}

module.exports = { connectDb, mongoose };
