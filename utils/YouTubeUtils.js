const { Innertube } = require('youtubei.js');
const https = require('https');

class YouTubeUtils {
  static initialized = false;
  static youtube = null;

  static async init() {
    try {
      this.youtube = await Innertube.create({
        lang: 'en',
        location: 'US',
        retrieve_player: false
      });
      this.initialized = true;
      console.log('[YouTube] Initialized with youtubei.js + Cobalt API');
    } catch (error) {
      console.error('[YouTube] Init error:', error.message);
      this.initialized = true;
      console.log('[YouTube] Initialized in fallback mode');
    }
  }

  static parseDurationToSec(duration) {
    if (!duration) return 0;
    if (typeof duration === 'number') return duration;
    
    const parts = duration.split(':').map(Number);
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  }

  static formatDuration(seconds) {
    if (!seconds) return '0:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hrs > 0) return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  static extractVideoId(url) {
    if (!url) return null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(url)) return url;
    
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|music\.youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  }

  static extractPlaylistId(url) {
    const match = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
  }

  static isYouTubeUrl(url) {
    const patterns = [
      /^(https?:\/\/)?(www\.)?youtube\.com\/watch\?v=[\w-]+/,
      /^(https?:\/\/)?(www\.)?youtu\.be\/[\w-]+/,
      /^(https?:\/\/)?(www\.)?youtube\.com\/playlist\?list=[\w-]+/,
      /^(https?:\/\/)?(music\.youtube\.com)\/watch\?v=[\w-]+/,
      /^(https?:\/\/)?(www\.)?youtube\.com\/embed\/[\w-]+/,
      /^(https?:\/\/)?(www\.)?youtube\.com\/shorts\/[\w-]+/
    ];
    return patterns.some(pattern => pattern.test(url));
  }

  static isPlaylistUrl(url) {
    return /[?&]list=[\w-]+/.test(url);
  }

  static validateUrl(url) {
    if (!this.isYouTubeUrl(url)) return { valid: false, type: null };
    if (this.isPlaylistUrl(url)) return { valid: true, type: 'playlist' };
    return { valid: true, type: 'video' };
  }

  static async search(query, limit = 5) {
    try {
      if (!this.youtube) await this.init();
      
      const results = await this.youtube.search(query, { type: 'video' });
      
      if (!results || !results.results || results.results.length === 0) {
        return [];
      }

      return results.results.slice(0, limit).map(video => ({
        title: video.title?.text || 'Unknown Title',
        url: `https://www.youtube.com/watch?v=${video.id}`,
        id: video.id,
        duration: video.duration?.text || '0:00',
        durationSec: this.parseDurationToSec(video.duration?.text),
        thumbnail: video.thumbnails?.[0]?.url || null,
        author: video.author?.name || 'Unknown',
        views: video.view_count?.text || '0'
      }));
    } catch (error) {
      console.error('[YouTube] Search error:', error.message);
      throw new Error(`Pretraga nije uspela: ${error.message}`);
    }
  }

  static async getVideoInfo(url) {
    try {
      if (!this.youtube) await this.init();
      
      const videoId = this.extractVideoId(url);
      const info = await this.youtube.getBasicInfo(videoId);
      
      return {
        title: info.basic_info?.title || 'Unknown Title',
        url: `https://www.youtube.com/watch?v=${videoId}`,
        duration: this.formatDuration(info.basic_info?.duration),
        durationSec: info.basic_info?.duration || 0,
        thumbnail: info.basic_info?.thumbnail?.[0]?.url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        author: info.basic_info?.author || 'Unknown',
        views: info.basic_info?.view_count || 0
      };
    } catch (error) {
      console.error('[YouTube] Get video info error:', error.message);
      throw new Error(`Ne mogu da dobavim info: ${error.message}`);
    }
  }

  static async getPlaylistInfo(url) {
    try {
      if (!this.youtube) await this.init();
      
      const playlistId = this.extractPlaylistId(url);
      const playlist = await this.youtube.getPlaylist(playlistId);
      
      const videos = playlist.videos.map(video => ({
        title: video.title?.text || 'Unknown',
        url: `https://www.youtube.com/watch?v=${video.id}`,
        id: video.id,
        duration: video.duration?.text || '0:00',
        durationSec: this.parseDurationToSec(video.duration?.text),
        thumbnail: video.thumbnails?.[0]?.url || null,
        author: video.author?.name || 'Unknown'
      }));

      return {
        title: playlist.info?.title || 'Playlist',
        url: url,
        videoCount: videos.length,
        videos: videos
      };
    } catch (error) {
      console.error('[YouTube] Playlist error:', error.message);
      throw new Error(`Playlist greška: ${error.message}`);
    }
  }

  // Cobalt API za audio extraction
  static async getStream(url) {
    try {
      const videoId = this.extractVideoId(url);
      const fullUrl = `https://www.youtube.com/watch?v=${videoId}`;
      
      console.log(`[YouTube] Getting stream via Cobalt: ${videoId}`);
      
      // Koristi Cobalt API za dobijanje audio URL-a
      const audioUrl = await this.getCobaltAudioUrl(fullUrl);
      
      if (audioUrl) {
        console.log('[YouTube] Got audio URL from Cobalt');
        return {
          url: audioUrl,
          type: null
        };
      }
      
      throw new Error('Could not extract audio URL');
      
    } catch (error) {
      console.error('[YouTube] Stream error:', error.message);
      throw new Error(`Stream greška: ${error.message}`);
    }
  }

  static async getCobaltAudioUrl(videoUrl) {
    return new Promise((resolve, reject) => {
      const postData = JSON.stringify({
        url: videoUrl,
        audioBitrate: '320',
        audioFormat: 'best',
        downloadMode: 'audio'
      });

      const options = {
        hostname: 'api.cobalt.tools',
        port: 443,
        path: '/api/json',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      };

      const req = https.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          try {
            const json = JSON.parse(data);
            
            if (json.status === 'redirect' && json.url) {
              resolve(json.url);
            } else if (json.status === 'stream') {
              // Stream URL - we need to handle differently
              resolve(`https://api.cobalt.tools${json.url}`);
            } else if (json.status === 'error') {
              console.error('[Cobalt] Error:', json.error?.code || json.text);
              reject(new Error(json.error?.code || 'Cobalt API error'));
            } else {
              console.error('[Cobalt] Unexpected response:', data.substring(0, 200));
              reject(new Error('Unexpected Cobalt response'));
            }
          } catch (e) {
            console.error('[Cobalt] Parse error:', e.message);
            reject(e);
          }
        });
      });

      req.on('error', (e) => {
        console.error('[Cobalt] Request error:', e.message);
        reject(e);
      });

      req.setTimeout(30000, () => {
        req.destroy();
        reject(new Error('Cobalt request timeout'));
      });

      req.write(postData);
      req.end();
    });
  }
}

module.exports = { YouTubeUtils };
