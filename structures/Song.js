/**
 * Song klasa - predstavlja jednu pesmu u queue-u
 */
class Song {
  constructor({ title, url, duration, thumbnail, author, source, requestedBy, spotifyData = null }) {
    this.title = title;
    this.url = url;
    this.duration = duration; // u sekundama
    this.thumbnail = thumbnail;
    this.author = author;
    this.source = source; // 'youtube', 'spotify', 'radio'
    this.requestedBy = requestedBy;
    this.spotifyData = spotifyData; // dodatni Spotify podaci ako je source spotify
    this.addedAt = Date.now();
  }

  /**
   * Formatira dužinu pesme u MM:SS ili HH:MM:SS format
   */
  get formattedDuration() {
    if (!this.duration || this.duration === 0) return '🔴 LIVE';
    
    const hours = Math.floor(this.duration / 3600);
    const minutes = Math.floor((this.duration % 3600) / 60);
    const seconds = Math.floor(this.duration % 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  /**
   * Vraća skraćeni naslov (max 50 karaktera)
   */
  get shortTitle() {
    if (this.title.length > 50) {
      return this.title.substring(0, 47) + '...';
    }
    return this.title;
  }

  /**
   * Vraća ikonicu izvora
   */
  get sourceIcon() {
    switch (this.source) {
      case 'youtube': return '📺';
      case 'spotify': return '🎧';
      case 'radio': return '📻';
      default: return '🎵';
    }
  }

  /**
   * Kreira Song objekat iz YouTube podataka (play-dl format)
   */
  static fromYouTube(videoData, requestedBy) {
    return new Song({
      title: videoData.title || 'Nepoznat naslov',
      url: videoData.url,
      duration: videoData.durationRaw ? parseDuration(videoData.durationRaw) : 0,
      thumbnail: videoData.thumbnails?.[0]?.url || null,
      author: videoData.channel?.name || 'Nepoznat autor',
      source: 'youtube',
      requestedBy
    });
  }

  /**
   * Kreira Song objekat iz Spotify podataka
   */
  static fromSpotify(trackData, youtubeUrl, requestedBy) {
    return new Song({
      title: `${trackData.artists?.[0]?.name || ''} - ${trackData.name || 'Nepoznat naslov'}`,
      url: youtubeUrl,
      duration: Math.floor((trackData.duration_ms || 0) / 1000),
      thumbnail: trackData.album?.images?.[0]?.url || null,
      author: trackData.artists?.[0]?.name || 'Nepoznat autor',
      source: 'spotify',
      requestedBy,
      spotifyData: {
        name: trackData.name,
        artists: trackData.artists?.map(a => a.name) || [],
        album: trackData.album?.name,
        spotifyUrl: trackData.external_urls?.spotify
      }
    });
  }

  /**
   * Kreira Song objekat za radio stream
   */
  static fromRadio(url, name, requestedBy) {
    return new Song({
      title: name || 'Radio Stream',
      url: url,
      duration: 0, // 0 označava live stream
      thumbnail: null,
      author: 'Radio Station',
      source: 'radio',
      requestedBy
    });
  }
}

/**
 * Parsira duration string u sekunde
 */
function parseDuration(durationStr) {
  if (!durationStr) return 0;
  
  const parts = durationStr.split(':').map(Number);
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

module.exports = { Song };
