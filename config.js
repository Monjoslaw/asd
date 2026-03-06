require('dotenv').config();

module.exports = {
  // Discord postavke
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.CLIENT_ID,
  
  // Spotify postavke
  spotify: {
    clientId: process.env.SPOTIFY_CLIENT_ID,
    clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
    enabled: !!(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET)
  },
  
  // Prefix za legacy komande
  prefix: process.env.PREFIX || '!',
  
  // Boje za embed poruke
  colors: {
    success: 0x00FF00,
    error: 0xFF0000,
    warning: 0xFFFF00,
    info: 0x0099FF,
    music: 0x9B59B6
  },
  
  // Emojis
  emojis: {
    play: '▶️',
    pause: '⏸️',
    stop: '⏹️',
    skip: '⏭️',
    previous: '⏮️',
    volume: '🔊',
    mute: '🔇',
    queue: '📋',
    shuffle: '🔀',
    repeat: '🔁',
    radio: '📻',
    youtube: '📺',
    spotify: '🎧',
    loading: '⏳',
    error: '❌',
    success: '✅'
  },
  
  // Limiteri
  limits: {
    maxQueueSize: 100,
    maxSongDuration: 3600000, // 1 sat u ms
    defaultVolume: 50
  }
};
