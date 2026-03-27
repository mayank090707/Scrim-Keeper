const Scrim = require('../models/Scrim');

// @desc    Get overall stats
// @route   GET /api/stats/overview
// @access  Private
const getOverview = async (req, res) => {
  try {
    const scrims = await Scrim.find({ 
      userId: req.user._id,
      status: 'Completed' 
    }).sort({ dateTime: -1 });
    
    const totalScrims = scrims.length;
    let wins = 0;
    let losses = 0;
    let currentStreak = 0;
    let breakingStreak = false;

    for (const scrim of scrims) {
      if (scrim.overallResult === 'Victory') {
        wins++;
        if (!breakingStreak) currentStreak++;
      } else {
        losses++;
        breakingStreak = true;
      }
    }

    const winRate = totalScrims > 0 ? ((wins / totalScrims) * 100).toFixed(2) : 0;

    res.json({
      totalScrims,
      wins,
      losses,
      winRate: Number(winRate),
      winStreak: currentStreak
    });

  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get map-wise performance
// @route   GET /api/stats/maps
// @access  Private
const getMapStats = async (req, res) => {
  try {
    const stats = await Scrim.aggregate([
      { $match: { userId: req.user._id, status: 'Completed' } },
      { $unwind: '$matches' },
      {
        $group: {
          _id: '$matches.map',
          totalMatches: { $sum: 1 },
          wins: { $sum: { $cond: [{ $eq: ['$matches.result', 'Victory'] }, 1, 0] } },
          losses: { $sum: { $cond: [{ $eq: ['$matches.result', 'Defeat'] }, 1, 0] } }
        }
      },
      {
        $project: {
          map: '$_id',
          _id: 0,
          totalMatches: 1,
          wins: 1,
          losses: 1,
          winRate: {
            $cond: [
              { $gt: ['$totalMatches', 0] },
              { $multiply: [{ $divide: ['$wins', '$totalMatches'] }, 100] },
              0
            ]
          }
        }
      },
      { $sort: { totalMatches: -1 } }
    ]);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get player stats
// @route   GET /api/stats/players
// @access  Private
const getPlayerStats = async (req, res) => {
  try {
    const stats = await Scrim.aggregate([
      { $match: { userId: req.user._id, status: 'Completed' } },
      { $unwind: '$players' },
      { $match: { 'players.team': 'ally' } },
      {
        $group: {
          _id: '$players.name',
          matchesPlayed: { $sum: 1 },
          totalKills: { $sum: '$players.kills' },
          totalDeaths: { $sum: '$players.deaths' },
          totalAssists: { $sum: '$players.assists' },
          totalImpact: { $sum: '$players.impact' },
          mvpCount: { $sum: { $cond: ['$players.isMVP', 1, 0] } }
        }
      },
      {
        $project: {
          name: '$_id',
          _id: 0,
          matchesPlayed: 1,
          avgKills: { $divide: ['$totalKills', '$matchesPlayed'] },
          avgDeaths: { $divide: ['$totalDeaths', '$matchesPlayed'] },
          avgAssists: { $divide: ['$totalAssists', '$matchesPlayed'] },
          avgImpact: { $divide: ['$totalImpact', '$matchesPlayed'] },
          mvpCount: 1
        }
      },
      { $sort: { mvpCount: -1, avgKills: -1 } }
    ]);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

module.exports = {
  getOverview,
  getMapStats,
  getPlayerStats
};
