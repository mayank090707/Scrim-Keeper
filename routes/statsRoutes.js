const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { getOverview, getMapStats, getPlayerStats } = require('../controllers/statsController');

router.get('/overview', protect, getOverview);
router.get('/maps', protect, getMapStats);
router.get('/players', protect, getPlayerStats);

module.exports = router;
