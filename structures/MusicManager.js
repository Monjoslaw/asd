const { MusicQueue } = require('./MusicQueue');

/**
 * MusicManager - Singleton klasa koja upravlja svim music queue-ovima
 */
class MusicManager {
  constructor() {
    this.queues = new Map();
  }

  /**
   * Kreira novi queue ili vraća postojeći
   */
  getQueue(guild) {
    return this.queues.get(guild.id);
  }

  /**
   * Kreira novi queue za guild
   */
  createQueue(guild, voiceChannel, textChannel) {
    // Ako već postoji queue, uništi ga
    const existingQueue = this.queues.get(guild.id);
    if (existingQueue) {
      existingQueue.destroy();
    }
    
    const queue = new MusicQueue(guild, voiceChannel, textChannel);
    this.queues.set(guild.id, queue);
    
    return queue;
  }

  /**
   * Vraća queue ili kreira novi ako ne postoji
   */
  async getOrCreateQueue(guild, voiceChannel, textChannel) {
    let queue = this.queues.get(guild.id);
    
    if (!queue) {
      queue = this.createQueue(guild, voiceChannel, textChannel);
    } else if (queue.voiceChannel.id !== voiceChannel.id) {
      // Ako je korisnik u drugom kanalu, prebaci tamo
      queue.voiceChannel = voiceChannel;
      queue._joinVoiceChannel();
    }
    
    return queue;
  }

  /**
   * Uništava queue za guild
   */
  deleteQueue(guild) {
    const queue = this.queues.get(guild.id);
    if (queue) {
      queue.destroy();
      this.queues.delete(guild.id);
      return true;
    }
    return false;
  }

  /**
   * Proverava da li guild ima queue
   */
  hasQueue(guild) {
    return this.queues.has(guild.id);
  }

  /**
   * Vraća broj aktivnih queue-ova
   */
  get size() {
    return this.queues.size;
  }
}

// Singleton instanca
const musicManager = new MusicManager();

module.exports = { MusicManager, musicManager };
