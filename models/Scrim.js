const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  score: { type: Number, required: true },
  kills: { type: Number, required: true },
  deaths: { type: Number, required: true },
  assists: { type: Number, required: true },
  impact: { type: Number, default: 0 },
  isMVP: { type: Boolean, default: false },
  team: { type: String, enum: ['ally', 'enemy'], required: true }
});

const matchSchema = new mongoose.Schema({
  mode: { type: String, required: true },
  map: { type: String, required: true },
  result: { type: String, enum: ['Victory', 'Defeat'], required: false }, // Optional until completed
  score: { type: String, required: false }, // Optional until completed
  mvp: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: false }, // Selected from participatingPlayers
  playerStats: [{
    player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    kills: { type: Number, default: 0 },
    deaths: { type: Number, default: 0 },
    assists: { type: Number, default: 0 },
    score: { type: Number, default: 0 }
  }]
});

const scrimSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User'
  },
  opponent: {
    type: String,
    required: true,
  },
  seriesType: {
    type: String,
    enum: ['BO3', 'BO5'],
    default: 'BO3'
  },
  status: {
    type: String,
    enum: ['Scheduled', 'Completed'],
    default: 'Scheduled',
  },
  dateTime: {
    type: Date,
    required: true,
  },
  participatingPlayers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player'
  }],
  // Overall series result derived from matches
  seriesResult: {
    type: String, // e.g., "3-2"
    required: false
  },
  overallResult: {
    type: String,
    enum: ['Victory', 'Defeat', 'Draw'],
    required: false
  },
  matches: [matchSchema],
  players: [playerSchema] // Historical stats link
}, {
  timestamps: true,
});

const Scrim = mongoose.model('Scrim', scrimSchema);
module.exports = Scrim;
