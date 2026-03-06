/**
 * Structures index
 * Izvozi sve strukture iz jednog mesta
 */

const { Song } = require('./Song');
const { MusicQueue } = require('./MusicQueue');
const { MusicManager, musicManager } = require('./MusicManager');

module.exports = {
  Song,
  MusicQueue,
  MusicManager,
  musicManager
};
