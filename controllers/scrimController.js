const Scrim = require('../models/Scrim');

// @desc    Get all scrims for user
// @route   GET /api/scrims
// @access  Private
const getScrims = async (req, res) => {
  try {
    const { map, mode, result } = req.query;

    // Build query - User specific data only!
    const query = { userId: req.user._id };
    if (map) query.map = map;
    if (mode) query.mode = mode;
    if (result) query.result = result;

    const scrims = await Scrim.find(query).sort({ dateTime: -1 });
    res.json(scrims);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Add new scrim series
// @route   POST /api/scrims
// @access  Private
const createScrim = async (req, res) => {
  try {
    const { dateTime, opponent, seriesType, matches, status, participatingPlayers } = req.body;

    if (!dateTime || !opponent) {
      return res.status(400).json({ message: 'DateTime and Opponent are required fields' });
    }

    const scrim = new Scrim({
      userId: req.user._id,
      dateTime,
      opponent,
      seriesType: seriesType || 'BO3',
      matches: matches || [],
      status: status || 'Scheduled',
      participatingPlayers: participatingPlayers || []
    });

    const createdScrim = await scrim.save();
    res.status(201).json(createdScrim);
  } catch (error) {
    console.error('Create Scrim Error:', error);
    res.status(400).json({ message: 'Invalid data', error: error.message });
  }
};

// @desc    Update scrim series (Finalize results)
// @route   PUT /api/scrims/:id
// @access  Private
const updateScrim = async (req, res) => {
  try {
    const scrim = await Scrim.findById(req.params.id);

    if (scrim && scrim.userId.toString() === req.user._id.toString()) {
      const { matches, status, players, participatingPlayers } = req.body;

      if (matches) {
        scrim.matches = matches;
        
        // Calculate series results
        let allyWins = 0;
        let enemyWins = 0;
        
        matches.forEach(m => {
          if (m.result === 'Victory') allyWins++;
          else if (m.result === 'Defeat') enemyWins++;
        });

        scrim.seriesResult = `${allyWins}-${enemyWins}`;
        if (allyWins > enemyWins) {
          scrim.overallResult = 'Victory';
        } else if (enemyWins > allyWins) {
          scrim.overallResult = 'Defeat';
        } else {
          scrim.overallResult = 'Draw';
        }
      }

      scrim.status = status || scrim.status;
      scrim.players = players || scrim.players;
      scrim.participatingPlayers = participatingPlayers || scrim.participatingPlayers;

      const updatedScrim = await scrim.save();
      res.json(updatedScrim);
    } else {
      res.status(404).json({ message: 'Scrim not found' });
    }
  } catch (error) {
    console.error('Update Scrim Error:', error);
    res.status(400).json({ message: 'Invalid data', error: error.message });
  }
};

// @desc    Get scrim by ID
// @route   GET /api/scrims/:id
// @access  Private
const getScrimById = async (req, res) => {
  try {
    const scrim = await Scrim.findById(req.params.id).populate('participatingPlayers', 'name');
    if (scrim && scrim.userId.toString() === req.user._id.toString()) {
      res.json(scrim);
    } else {
      res.status(404).json({ message: 'Scrim not found' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Invalid ID', error: error.message });
  }
};

// @desc    Delete scrim
// @route   DELETE /api/scrims/:id
// @access  Private
const deleteScrim = async (req, res) => {
  try {
    const scrim = await Scrim.findById(req.params.id);
    if (scrim && scrim.userId.toString() === req.user._id.toString()) {
      await scrim.deleteOne();
      res.json({ message: 'Scrim removed' });
    } else {
      res.status(404).json({ message: 'Scrim not found' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Error deleting scrim', error: error.message });
  }
};

module.exports = {
  getScrims,
  createScrim,
  getScrimById,
  deleteScrim,
  updateScrim
};