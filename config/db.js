const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected:', conn.connection.host);
  } catch (error) {
    console.error('MongoDB Error:', error.message);
    if (error.message.includes('whitelist') || error.message.includes('ENOTFOUND') || error.message.includes('IP')) {
      console.error(
        '\n⚠️  Tip: Your current IP is not whitelisted in MongoDB Atlas.\n' +
        '   Go to: Atlas → Network Access → Add IP Address → Add Current IP\n'
      );
    }
    process.exit(1);
  }
};

module.exports = connectDB;
