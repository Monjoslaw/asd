/**
 * Radio utilities - za radio stream-ove
 */
class RadioUtils {
  // Lista popularnih radio stanica (primeri)
  static presetStations = {
    // Srbija
    'radio-b92': { name: 'Radio B92', url: 'https://stream.b92.net:7999/radio-b92.mp3', country: 'Srbija' },
    'radio-s1': { name: 'Radio S1', url: 'https://media2.streambrothers.com:1936/s1zabavna.mp3', country: 'Srbija' },
    'radio-dar-fm': { name: 'Radio DAR FM', url: 'https://streams.liveradio.sw/www.odt69.local.stream.mp3', country: 'Srbija' },
    
    // Hrvatska
    'radio-101': { name: 'Radio 101', url: 'https://live.radio101.hr:8001/live', country: 'Hrvatska' },
    'narodni-radio': { name: 'Narodni Radio', url: 'https://stream.narodni.hr/narodni.mp3', country: 'Hrvatska' },
    
    // Bosna i Hercegovina
    'radio-bih': { name: 'Radio BH', url: 'https://stream.zeno.fm/yn65fsaurfhvv', country: 'BiH' },
    
    // International
    'bbc-world': { name: 'BBC World Service', url: 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service', country: 'UK' },
    'jazz-fm': { name: 'Jazz FM', url: 'https://edge-bauerall-01-gos2.sharp-stream.com/jazz.mp3', country: 'UK' },
    'lofi-hiphop': { name: 'Lofi Hip Hop Radio', url: 'https://streams.ilovemusic.de/iloveradio17.mp3', country: 'International' },
    'deep-house': { name: 'Deep House Radio', url: 'https://streams.ilovemusic.de/iloveradio14.mp3', country: 'International' }
  };

  /**
   * Proverava da li je URL validan audio stream
   */
  static async isValidStreamUrl(url) {
    try {
      const urlObj = new URL(url);
      
      // Podržani protokoli
      if (!['http:', 'https:', 'icy:'].includes(urlObj.protocol)) {
        return false;
      }

      // Proveri da li je stream dostupan
      const response = await fetch(url, { 
        method: 'HEAD',
        signal: AbortSignal.timeout(5000)
      });

      const contentType = response.headers.get('content-type');
      
      // Prihvati audio tipove i icecast/shoutcast
      return contentType?.includes('audio') || 
             contentType?.includes('ogg') ||
             contentType?.includes('mpeg') ||
             contentType?.includes('aac') ||
             response.status === 200;
      
    } catch (error) {
      // Stream možda ipak radi (neki serveri ne podržavaju HEAD)
      return url.includes('.mp3') || 
             url.includes('.m3u') || 
             url.includes('.pls') ||
             url.includes(':8000') ||
             url.includes('/stream');
    }
  }

  /**
   * Vraća listu preset stanica
   */
  static getPresetStations() {
    return Object.entries(this.presetStations).map(([id, station]) => ({
      id,
      ...station
    }));
  }

  /**
   * Vraća info o preset stanici
   */
  static getPresetStation(id) {
    return this.presetStations[id] || null;
  }

  /**
   * Pretražuje stanice po imenu
   */
  static searchPresets(query) {
    const lowerQuery = query.toLowerCase();
    return Object.entries(this.presetStations)
      .filter(([id, station]) => 
        station.name.toLowerCase().includes(lowerQuery) ||
        station.country.toLowerCase().includes(lowerQuery)
      )
      .map(([id, station]) => ({ id, ...station }));
  }

  /**
   * Pokušava da dobavi naziv stanice iz stream metapodataka
   */
  static async getStreamInfo(url) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(10000)
      });

      // Pokušaj da pročita icy-name header
      const stationName = response.headers.get('icy-name');
      const genre = response.headers.get('icy-genre');
      const bitrate = response.headers.get('icy-br');

      return {
        name: stationName || 'Unknown Station',
        genre: genre || null,
        bitrate: bitrate ? `${bitrate}kbps` : null,
        url: url
      };
    } catch (error) {
      return {
        name: 'Radio Stream',
        genre: null,
        bitrate: null,
        url: url
      };
    }
  }

  /**
   * Parsira PLS playlist fajl
   */
  static async parsePlsPlaylist(url) {
    try {
      const response = await fetch(url);
      const text = await response.text();
      const lines = text.split('\n');
      const streams = [];

      for (const line of lines) {
        const match = line.match(/File\d+=(.+)/i);
        if (match) {
          streams.push(match[1].trim());
        }
      }

      return streams;
    } catch (error) {
      throw new Error(`Ne mogu da parsiram PLS playlistu: ${error.message}`);
    }
  }

  /**
   * Parsira M3U playlist fajl
   */
  static async parseM3uPlaylist(url) {
    try {
      const response = await fetch(url);
      const text = await response.text();
      const lines = text.split('\n');
      const streams = [];

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          streams.push(trimmed);
        }
      }

      return streams;
    } catch (error) {
      throw new Error(`Ne mogu da parsiram M3U playlistu: ${error.message}`);
    }
  }

  /**
   * Detektuje tip radio URL-a
   */
  static detectUrlType(url) {
    if (url.endsWith('.pls')) return 'pls';
    if (url.endsWith('.m3u') || url.endsWith('.m3u8')) return 'm3u';
    return 'stream';
  }

  /**
   * Procesira radio URL i vraća pravi stream URL
   */
  static async processRadioUrl(url) {
    const type = this.detectUrlType(url);

    switch (type) {
      case 'pls': {
        const streams = await this.parsePlsPlaylist(url);
        return streams[0] || null;
      }
      case 'm3u': {
        const streams = await this.parseM3uPlaylist(url);
        return streams[0] || null;
      }
      default:
        return url;
    }
  }

  /**
   * Vraća sve dostupne radio komande i njihove opise
   */
  static getHelpInfo() {
    return {
      presets: Object.keys(this.presetStations),
      usage: [
        '`!radio <url>` - Reprodukuje radio sa URL-a',
        '`!radio preset <id>` - Reprodukuje preset stanicu',
        '`!radio list` - Prikazuje listu preset stanica',
        '`!radio search <query>` - Pretražuje preset stanice'
      ]
    };
  }
}

module.exports = { RadioUtils };
