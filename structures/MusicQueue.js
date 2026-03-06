const { Song } = require('./Song');
const {
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  NoSubscriberBehavior,
  joinVoiceChannel,
  StreamType
} = require('@discordjs/voice');
const { YouTubeUtils } = require('../utils/YouTubeUtils');
const https = require('https');
const http = require('http');
const { spawn } = require('child_process');

/**
 * MusicQueue klasa - upravlja redom pesama i reprodukcijom
 */
class MusicQueue {
  constructor(guild, voiceChannel, textChannel) {
    this.guild = guild;
    this.voiceChannel = voiceChannel;
    this.textChannel = textChannel;
    this.songs = [];
    this.volume = 0.5;
    this.isPlaying = false;
    this.isPaused = false;
    this.loopMode = 'none';
    this.currentSong = null;
    this.connection = null;
    this.player = null;
    this.lastPlayingMessage = null;
    
    this._setupAudioPlayer();
    this._joinVoiceChannel();
  }

  _setupAudioPlayer() {
    this.player = createAudioPlayer({
      behaviors: {
        noSubscriber: NoSubscriberBehavior.Pause
      }
    });

    this.player.on(AudioPlayerStatus.Idle, () => {
      this.isPlaying = false;
      this._handleSongEnd();
    });

    this.player.on(AudioPlayerStatus.Playing, () => {
      this.isPlaying = true;
      this.isPaused = false;
      console.log('[MusicQueue] Now playing audio');
    });

    this.player.on(AudioPlayerStatus.Paused, () => {
      this.isPaused = true;
    });

    this.player.on('error', (error) => {
      console.error(`[MusicQueue] Player error: ${error.message}`);
      this._handleError(error);
    });
  }

  _joinVoiceChannel() {
    this.connection = joinVoiceChannel({
      channelId: this.voiceChannel.id,
      guildId: this.guild.id,
      adapterCreator: this.guild.voiceAdapterCreator
    });
    this.connection.subscribe(this.player);
  }

  async _handleSongEnd() {
    if (this.loopMode === 'song' && this.currentSong) {
      await this._playSong(this.currentSong);
      return;
    }

    if (this.loopMode === 'queue' && this.currentSong) {
      this.songs.push(this.currentSong);
    }

    const nextSong = this.songs.shift();
    if (nextSong) {
      await this._playSong(nextSong);
    } else {
      this.currentSong = null;
      console.log('[MusicQueue] Queue finished');
    }
  }

  _handleError(error) {
    console.error(`[MusicQueue] Error: ${error.message}`);
    
    if (this.textChannel) {
      this.textChannel.send(`❌ Greška pri reprodukciji: ${error.message}`).catch(() => {});
    }
    
    this._handleSongEnd();
  }

  async _playSong(song) {
    try {
      console.log(`[MusicQueue] Starting to play: ${song.title}`);
      this.currentSong = song;
      
      const { stream, type } = await this._getStream(song);
      
      const resource = createAudioResource(stream, {
        inlineVolume: true,
        inputType: type
      });
      
      resource.volume.setVolume(this.volume);
      this.player.play(resource);
      
      if (this.textChannel) {
        const { EmbedBuilder } = require('discord.js');
        const embed = new EmbedBuilder()
          .setColor(0x9B59B6)
          .setTitle(`${song.sourceIcon} Sada svira`)
          .setDescription(`**[${song.title.substring(0, 100)}](${song.url})**`)
          .addFields(
            { name: 'Dužina', value: song.formattedDuration, inline: true },
            { name: 'Tražio/la', value: `<@${song.requestedBy.id}>`, inline: true }
          )
          .setThumbnail(song.thumbnail)
          .setTimestamp();
        
        if (this.lastPlayingMessage) {
          this.lastPlayingMessage.delete().catch(() => {});
        }
        
        this.lastPlayingMessage = await this.textChannel.send({ embeds: [embed] });
      }
      
    } catch (error) {
      console.error(`[MusicQueue] Failed to play song: ${error.message}`);
      throw error;
    }
  }

  async _getStream(song) {
    console.log(`[MusicQueue] Getting stream for source: ${song.source}`);
    
    // Radio stream
    if (song.source === 'radio') {
      return await this._getRadioStream(song.url);
    }
    
    // YouTube stream (uključujući Spotify konvertovane)
    const streamInfo = await YouTubeUtils.getStream(song.url);
    
    // yt-dlp returns a URL, we need to create a stream from it
    if (streamInfo.url) {
      return await this._createStreamFromUrl(streamInfo.url);
    }
    
    return streamInfo;
  }

  async _createStreamFromUrl(url) {
    return new Promise((resolve, reject) => {
      try {
        const urlObj = new URL(url);
        const protocol = urlObj.protocol === 'https:' ? https : http;
        
        console.log(`[MusicQueue] Creating stream from URL`);
        
        const req = protocol.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': '*/*'
          }
        }, (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            this._createStreamFromUrl(res.headers.location).then(resolve).catch(reject);
            return;
          }
          
          if (res.statusCode !== 200) {
            reject(new Error(`Stream returned status ${res.statusCode}`));
            return;
          }
          
          console.log(`[MusicQueue] Stream connected successfully`);
          resolve({
            stream: res,
            type: StreamType.Arbitrary
          });
        });
        
        req.on('error', reject);
        req.setTimeout(15000, () => {
          req.destroy();
          reject(new Error('Stream connection timeout'));
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  async _getRadioStream(url) {
    return new Promise((resolve, reject) => {
      try {
        const urlObj = new URL(url);
        const protocol = urlObj.protocol === 'https:' ? https : http;
        
        console.log(`[MusicQueue] Connecting to radio: ${url}`);
        
        const req = protocol.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0',
            'Icy-MetaData': '1',
            'Accept': '*/*'
          }
        }, (res) => {
          console.log(`[MusicQueue] Radio response: ${res.statusCode}`);
          
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            // Redirect
            this._getRadioStream(res.headers.location).then(resolve).catch(reject);
            return;
          }
          
          if (res.statusCode !== 200) {
            reject(new Error(`Radio returned status ${res.statusCode}`));
            return;
          }
          
          resolve({
            stream: res,
            type: StreamType.Arbitrary
          });
        });
        
        req.on('error', (err) => {
          console.error(`[MusicQueue] Radio error: ${err.message}`);
          reject(err);
        });
        
        req.setTimeout(15000, () => {
          req.destroy();
          reject(new Error('Radio connection timeout'));
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  async addSong(song) {
    if (this.songs.length >= 100) {
      throw new Error('Queue je pun (max 100 pesama)');
    }
    
    this.songs.push(song);
    
    if (!this.isPlaying && !this.currentSong) {
      const songToPlay = this.songs.shift();
      await this._playSong(songToPlay);
    }
    
    return {
      position: this.songs.length,
      song
    };
  }

  async addSongs(songs) {
    if (this.songs.length + songs.length > 100) {
      throw new Error('Previše pesama! Queue je limitiran na 100 pesama.');
    }
    
    const firstSong = songs.shift();
    this.songs.push(...songs);
    
    if (!this.isPlaying && !this.currentSong) {
      await this._playSong(firstSong);
    } else {
      this.songs.unshift(firstSong);
    }
    
    return songs.length + 1;
  }

  skip() {
    if (!this.isPlaying && !this.currentSong) {
      throw new Error('Trenutno ništa ne svira!');
    }
    
    this.player.stop();
    return this.currentSong;
  }

  pause() {
    if (!this.isPlaying) {
      throw new Error('Trenutno ništa ne svira!');
    }
    
    this.player.pause();
    return true;
  }

  resume() {
    if (!this.isPaused) {
      throw new Error('Pesma nije pauzirana!');
    }
    
    this.player.unpause();
    return true;
  }

  stop() {
    this.songs = [];
    this.currentSong = null;
    this.loopMode = 'none';
    this.player.stop();
    return true;
  }

  setVolume(volume) {
    this.volume = Math.min(1, Math.max(0, volume / 100));
    
    const resource = this.player.state?.resource;
    if (resource?.volume) {
      resource.volume.setVolume(this.volume);
    }
    
    return Math.round(this.volume * 100);
  }

  setLoop(mode) {
    if (!['none', 'song', 'queue'].includes(mode)) {
      throw new Error('Nevalidan loop mode!');
    }
    
    this.loopMode = mode;
    return mode;
  }

  shuffle() {
    for (let i = this.songs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.songs[i], this.songs[j]] = [this.songs[j], this.songs[i]];
    }
    return this.songs.length;
  }

  remove(index) {
    if (index < 1 || index > this.songs.length) {
      throw new Error('Nevalidan indeks!');
    }
    
    const removed = this.songs.splice(index - 1, 1);
    return removed[0];
  }

  clear() {
    const count = this.songs.length;
    this.songs = [];
    return count;
  }

  move(from, to) {
    if (from < 1 || from > this.songs.length) {
      throw new Error('Nevalidna "from" pozicija!');
    }
    if (to < 1 || to > this.songs.length) {
      throw new Error('Nevalidna "to" pozicija!');
    }
    
    const song = this.songs.splice(from - 1, 1)[0];
    this.songs.splice(to - 1, 0, song);
    return song;
  }

  destroy() {
    this.stop();
    if (this.connection) {
      this.connection.destroy();
    }
  }

  get status() {
    return {
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
      loopMode: this.loopMode,
      volume: Math.round(this.volume * 100),
      queueLength: this.songs.length,
      currentSong: this.currentSong,
      voiceChannel: this.voiceChannel.name
    };
  }
}

module.exports = { MusicQueue };
