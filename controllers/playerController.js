const Player = require('../models/Player');

// @desc    Get all players for user
// @route   GET /api/players
// @access  Private
const getPlayers = async (req, res) => {
  try {
    const players = await Player.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(players);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Add new player
// @route   POST /api/players
// @access  Private (Owner only)
const createPlayer = async (req, res) => {
  try {
    const { name, role, modes, preferredWeapon, notes, currentRank } = req.body;

    console.log('[BACKEND] Creating player:', name, 'with modes:', JSON.stringify(modes));

    const player = new Player({
      userId: req.user._id,
      name,
      role,
      modes: modes || {
        hardpoint: { weaponRole: 'Unassigned', operator: 'Unassigned' },
        snd: { weaponRole: 'Unassigned', operator: 'Unassigned' },
        control: { weaponRole: 'Unassigned', operator: 'Unassigned' }
      },
      preferredWeapon,
      notes,
      currentRank,
      rankHistory: currentRank ? [{ rank: currentRank }] : []
    });

    const createdPlayer = await player.save();
    res.status(201).json(createdPlayer);
  } catch (error) {
    res.status(400).json({ message: 'Invalid data', error: error.message });
  }
};

// @desc    Update player
// @route   PUT /api/players/:id
// @access  Private (Owner only)
const updatePlayer = async (req, res) => {
  try {
    const player = await Player.findById(req.params.id);

    if (player && player.userId.toString() === req.user._id.toString()) {
      const { name, role, modes, preferredWeapon, notes, currentRank } = req.body;

      if (currentRank && currentRank !== player.currentRank) {
        player.rankHistory.push({ rank: currentRank });
      }

      player.name = name || player.name;
      player.role = role || player.role;
      player.modes = modes || player.modes;
      player.preferredWeapon = preferredWeapon || player.preferredWeapon;
      player.notes = notes || player.notes;
      player.currentRank = currentRank || player.currentRank;

      const updatedPlayer = await player.save();
      res.json(updatedPlayer);
    } else {
      res.status(404).json({ message: 'Player not found' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Invalid data', error: error.message });
  }
};

// @desc    Delete player
// @route   DELETE /api/players/:id
// @access  Private (Owner only)
const deletePlayer = async (req, res) => {
  try {
    const player = await Player.findById(req.params.id);

    if (player && player.userId.toString() === req.user._id.toString()) {
      await player.deleteOne();
      res.json({ message: 'Player removed' });
    } else {
      res.status(404).json({ message: 'Player not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

module.exports = {
  getPlayers,
  createPlayer,
  updatePlayer,
  deletePlayer
};
