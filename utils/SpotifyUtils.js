const config = require('../config');
const { YouTubeUtils } = require('./YouTubeUtils');

/**
 * Spotify utilities
 */
class SpotifyUtils {
  static initialized = false;

  /**
   * Inicijalizuje Spotify autorizaciju
   */
  static async init() {
    if (!config.spotify.enabled) {
      console.log('[Spotify] Spotify API nije konfigurisan - onemogućeno');
      return false;
    }

    this.initialized = true;
    console.log('[Spotify] Initialized successfully');
    return true;
  }

  /**
   * Proverava da li je Spotify omogućen
   */
  static isEnabled() {
    return this.initialized && config.spotify.enabled;
  }

  /**
   * Proverava da li je URL validan Spotify URL
   */
  static isSpotifyUrl(url) {
    const patterns = [
      /^(https?:\/\/)?(www\.)?open\.spotify\.com\/track\/[\w]+/,
      /^(https?:\/\/)?(www\.)?open\.spotify\.com\/album\/[\w]+/,
      /^(https?:\/\/)?(www\.)?open\.spotify\.com\/playlist\/[\w]+/,
      /^(https?:\/\/)?(www\.)?open\.spotify\.com\/artist\/[\w]+/,
      /^(spotify:track:)[\w]+/,
      /^(spotify:album:)[\w]+/,
      /^(spotify:playlist:)[\w]+/
    ];
    
    return patterns.some(pattern => pattern.test(url));
  }

  /**
   * Ekstraktuje Spotify ID iz URL-a
   */
  static extractSpotifyId(url) {
    const match = url.match(/\/(track|album|playlist|artist)\/([a-zA-Z0-9]+)/);
    return match ? match[2] : null;
  }

  /**
   * Određuje tip Spotify URL-a
   */
  static getSpotifyType(url) {
    if (/\/track\//.test(url) || url.startsWith('spotify:track:')) return 'track';
    if (/\/album\//.test(url) || url.startsWith('spotify:album:')) return 'album';
    if (/\/playlist\//.test(url) || url.startsWith('spotify:playlist:')) return 'playlist';
    if (/\/artist\//.test(url) || url.startsWith('spotify:artist:')) return 'artist';
    return null;
  }

  /**
   * Dobavlja info o Spotify trci koristeći API
   */
  static async getTrackInfo(url) {
    if (!this.isEnabled()) {
      throw new Error('Spotify nije konfigurisan! Dodaj SPOTIFY_CLIENT_ID i SPOTIFY_CLIENT_SECRET u .env');
    }

    const trackId = this.extractSpotifyId(url);
    
    try {
      const response = await fetch(`https://api.spotify.com/v1/tracks/${trackId}`, {
        headers: {
          'Authorization': `Bearer ${await this._getAccessToken()}`
        }
      });

      if (!response.ok) {
        throw new Error(`Spotify API error: ${response.status}`);
      }

      const track = await response.json();
      
      return {
        type: 'track',
        name: track.name,
        artists: track.artists.map(a => ({ name: a.name })),
        album: { name: track.album?.name },
        duration_ms: track.duration_ms,
        thumbnail: track.album?.images?.[0]?.url,
        spotifyUrl: url
      };
    } catch (error) {
      console.error('[Spotify] Get track info error:', error.message);
      throw new Error(`Ne mogu da dobavim info o trci: ${error.message}`);
    }
  }

  /**
   * Dobavlja access token
   */
  static async _getAccessToken() {
    const credentials = Buffer.from(`${config.spotify.clientId}:${config.spotify.clientSecret}`).toString('base64');
    
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: 'grant_type=client_credentials'
    });

    const data = await response.json();
    return data.access_token;
  }

  /**
   * Dobavlja info o Spotify albumu
   */
  static async getAlbumInfo(url) {
    if (!this.isEnabled()) {
      throw new Error('Spotify nije konfigurisan!');
    }

    const albumId = this.extractSpotifyId(url);
    
    try {
      const token = await this._getAccessToken();
      const response = await fetch(`https://api.spotify.com/v1/albums/${albumId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const album = await response.json();
      
      return {
        type: 'album',
        name: album.name,
        artists: album.artists.map(a => ({ name: a.name })),
        thumbnail: album.images?.[0]?.url,
        trackCount: album.tracks?.items?.length || 0,
        tracks: album.tracks?.items?.map(track => ({
          name: track.name,
          artists: track.artists?.map(a => ({ name: a.name })) || [],
          duration_ms: track.duration_ms,
          trackNumber: track.track_number
        })) || []
      };
    } catch (error) {
      console.error('[Spotify] Get album info error:', error.message);
      throw new Error(`Ne mogu da dobavim info o albumu: ${error.message}`);
    }
  }

  /**
   * Dobavlja info o Spotify playlisti
   */
  static async getPlaylistInfo(url) {
    if (!this.isEnabled()) {
      throw new Error('Spotify nije konfigurisan!');
    }

    const playlistId = this.extractSpotifyId(url);
    
    try {
      const token = await this._getAccessToken();
      const response = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const playlist = await response.json();
      
      return {
        type: 'playlist',
        name: playlist.name,
        owner: playlist.owner?.display_name,
        thumbnail: playlist.images?.[0]?.url,
        trackCount: playlist.tracks?.items?.length || 0,
        tracks: playlist.tracks?.items?.map(item => ({
          name: item.track?.name,
          artists: item.track?.artists?.map(a => ({ name: a.name })) || [],
          duration_ms: item.track?.duration_ms
        })).filter(t => t.name) || []
      };
    } catch (error) {
      console.error('[Spotify] Get playlist info error:', error.message);
      throw new Error(`Ne mogu da dobavim info o playlisti: ${error.message}`);
    }
  }

  /**
   * Pretražuje YouTube za odgovarajući video
   */
  static async findYouTubeMatch(trackData) {
    const artistNames = trackData.artists?.map(a => a.name || a).join(', ') || '';
    const searchQuery = `${artistNames} - ${trackData.name}`;
    
    console.log(`[Spotify] Searching YouTube for: ${searchQuery}`);
    
    try {
      const results = await YouTubeUtils.search(searchQuery, 1);
      if (results.length > 0) {
        return results[0];
      }
      throw new Error('Nije pronađen odgovarajući YouTube video');
    } catch (error) {
      console.error('[Spotify] YouTube match error:', error.message);
      throw error;
    }
  }

  /**
   * Konvertuje Spotify URL u odgovarajući YouTube URL
   */
  static async spotifyToYouTube(spotifyUrl) {
    const type = this.getSpotifyType(spotifyUrl);
    
    if (!type) {
      throw new Error('Nevalidan Spotify URL');
    }

    switch (type) {
      case 'track': {
        const trackInfo = await this.getTrackInfo(spotifyUrl);
        const youtubeMatch = await this.findYouTubeMatch(trackInfo);
        return {
          type: 'track',
          spotifyData: trackInfo,
          youtubeData: youtubeMatch
        };
      }
      
      case 'album':
      case 'playlist': {
        const info = type === 'album' 
          ? await this.getAlbumInfo(spotifyUrl)
          : await this.getPlaylistInfo(spotifyUrl);
        
        const convertedTracks = [];
        for (const track of info.tracks) {
          try {
            const ytMatch = await this.findYouTubeMatch(track);
            convertedTracks.push({
              spotifyData: track,
              youtubeData: ytMatch
            });
            // Kratka pauza da ne bi preopteretili
            await new Promise(r => setTimeout(r, 300));
          } catch (err) {
            console.warn(`[Spotify] Failed to convert: ${track.name}`);
          }
        }
        
        return {
          type: type,
          name: info.name,
          trackCount: convertedTracks.length,
          tracks: convertedTracks
        };
      }
      
      default:
        throw new Error('Nepodržan tip Spotify URL-a');
    }
  }

  /**
   * Validira Spotify URL
   */
  static validateUrl(url) {
    if (!this.isSpotifyUrl(url)) {
      return { valid: false, type: null };
    }
    
    return { valid: true, type: this.getSpotifyType(url) };
  }
}

module.exports = { SpotifyUtils };
