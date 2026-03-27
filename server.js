require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');

// --- App Setup ---
const app = express();

// Middleware
app.use(express.json());

// CORS
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:5173', // Vite default
  'http://localhost:3000', // Alternative dev port
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length > 0 ? allowedOrigins : '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(helmet({
  contentSecurityPolicy: false,
}));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// --- Routes ---
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/scrims', require('./routes/scrimRoutes'));
app.use('/api/stats', require('./routes/statsRoutes'));
app.use('/api/players', require('./routes/playerRoutes'));

// Health check
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    message: 'Scrim Keeper API Protocol Active',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Global Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

// --- Owner Seeding ---
// Defined as a regular `function` declaration so it is hoisted and can be safely
// called inside the connectDB().then() block above.
async function seedOwner() {
  try {
    const ownerEmail = process.env.OWNER_EMAIL || '0907mayank@gmail.com';
    const ownerName = process.env.OWNER_NAME || 'Mayank';
    const ownerPassword = process.env.OWNER_PASSWORD || 'mayank';

    let user = await User.findOne({ email: ownerEmail });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(ownerPassword, salt);

    if (!user) {
      user = await User.create({
        name: ownerName,
        email: ownerEmail,
        password: hashedPassword,
        role: 'owner',
      });
      console.log(`Default Owner Created: email: ${ownerEmail}`);
    } else if (user.role !== 'owner') {
      user.role = 'owner';
      user.password = hashedPassword;
      await user.save();
      console.log(`User ${ownerEmail} upgraded to Owner role.`);
    } else {
      console.log(`Owner account already exists: ${ownerEmail}`);
    }
  } catch (error) {
    console.error('Error seeding owner:', error.message);
  }
}

// --- Database & Seeding Initialization ---
// connectDB is async; seedOwner is called only after DB is ready.
connectDB().then(async () => {
  try {
    console.log('Synchronizing database indexes...');
    // Drop the old non-sparse googleId index if it exists (fixes E11000 null duplicate errors)
    await User.collection.dropIndex('googleId_1');
    console.log('Index synchronization successful.');
  } catch (error) {
    if (error.codeName !== 'IndexNotFound') {
      console.warn('Index synchronization notice:', error.message);
    }
  }
  await seedOwner();
});

// --- Start Server ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
