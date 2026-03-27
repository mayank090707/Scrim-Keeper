const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    required: true,
  },
  modes: {
    hardpoint: {
      weaponRole: { type: String, default: 'Unassigned' },
      operator: { type: String, default: 'Unassigned' }
    },
    snd: {
      weaponRole: { type: String, default: 'Unassigned' },
      operator: { type: String, default: 'Unassigned' }
    },
    control: {
      weaponRole: { type: String, default: 'Unassigned' },
      operator: { type: String, default: 'Unassigned' }
    }
  },
  preferredWeapon: {
    type: String,
  },
  notes: {
    type: String,
  },
  currentRank: {
    type: String,
  },
  rankHistory: [{
    rank: String,
    date: { type: Date, default: Date.now }
  }],
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }
}, {
  timestamps: true,
});

const Player = mongoose.model('Player', playerSchema);
module.exports = Player;
