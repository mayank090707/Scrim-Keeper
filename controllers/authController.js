const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET || 'secret', {
    expiresIn: '30d',
  });
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = async (req, res) => {
  console.log('Register attempt:', req.body.email);
  try {
    const { name, email, password } = req.body;

    // Task 2: Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide name, email and password' });
    }

    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Task 2: Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Task 2: Save user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    if (user) {
      console.log('User registered successfully:', email);
      // Task 2: Return JWT with role
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id, user.role),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error during registration', error: error.message });
  }
};

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res) => {
  console.log('Login attempt:', req.body.email);
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    // Task 2: Find user by email
    const user = await User.findOne({ email });

    // Task 2: Return specific error if user not found
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Task 2: Compare password using bcrypt
    const isMatch = user.password ? await bcrypt.compare(password, user.password) : false;

    if (isMatch) {
      console.log('User logged in successfully:', email);
      // Task 2: If valid, generate JWT including role, return token + user
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id, user.role),
      });
    } else {
      // Task 2: Specific error for invalid password
      res.status(401).json({ message: 'Invalid credentials' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login', error: error.message });
  }
};

/**
 * @desc    Google login verify and sync
 * @route   POST /api/auth/google
 * @access  Public
 */
const googleLogin = async (req, res) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ message: 'Google ID Token is required' });
    }

    // Task 3: Verify token properly
    console.log('Verifying Google token...');
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { name, email, sub: googleId } = payload;
    console.log('Google token verified for:', email);

    // Task 3: Sync user
    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (!user) {
      console.log('Creating new Google user:', email);
      user = await User.create({
        name,
        email,
        googleId,
        // Default role is "user", if email is Mayank's it will be seeded as owner in server.js anyway
      });
    } else {
      if (!user.googleId) {
        console.log('Linking Google ID to existing email user:', email);
        user.googleId = googleId;
        await user.save();
      }
    }

    // Return token + user with role
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role),
    });
  } catch (error) {
    console.error('Google Auth Error:', error);
    res.status(401).json({ message: 'Invalid Google token or internal verification failure' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  googleLogin,
};
