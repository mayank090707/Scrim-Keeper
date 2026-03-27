/**
 * @desc    Middleware to restrict access to Owners only
 */
const admin = (req, res, next) => {
  if (req.user && req.user.role === 'owner') {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as an owner. Access denied.' });
  }
};

module.exports = { admin };
