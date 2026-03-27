const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { admin } = require('../middlewares/adminMiddleware');
const { getPlayers, createPlayer, updatePlayer, deletePlayer } = require('../controllers/playerController');

router.route('/')
  .get(protect, getPlayers)
  .post(protect, admin, createPlayer);

router.route('/:id')
  .put(protect, admin, updatePlayer)
  .delete(protect, admin, deletePlayer);

module.exports = router;
