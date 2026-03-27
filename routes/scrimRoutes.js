const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { admin } = require('../middlewares/adminMiddleware');
const { getScrims, createScrim, getScrimById, updateScrim, deleteScrim } = require('../controllers/scrimController');

router.route('/')
  .get(protect, getScrims)
  .post(protect, admin, createScrim);

router.route('/:id')
  .get(protect, getScrimById)
  .put(protect, admin, updateScrim)
  .delete(protect, admin, deleteScrim);

module.exports = router;
