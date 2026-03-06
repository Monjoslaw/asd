const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('queue')
    .setDescription('Prikazuje trenutni queue')
    .addIntegerOption(option =>
      option
        .setName('page')
        .setDescription('Stranica queue-a za prikaz')
        .setMinValue(1)
    ),

  async execute(interaction) {
    const queue = musicManager.getQueue(interaction.guild);

    if (!queue) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Nema aktivnog queue-a na ovom serveru!')
        ],
        ephemeral: true
      });
    }

    const status = queue.status;
    const songs = queue.songs;
    const page = interaction.options.getInteger('page') || 1;
    const itemsPerPage = 10;

    // Ako je queue prazan i ništa ne svira
    if (songs.length === 0 && !status.currentSong) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.info)
            .setDescription('📋 Queue je prazan!')
        ]
      });
    }

    // Izračunaj stranice
    const totalPages = Math.ceil(songs.length / itemsPerPage) || 1;
    const validPage = Math.min(page, totalPages);
    const startIndex = (validPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageSongs = songs.slice(startIndex, endIndex);

    // Napravi listu pesama
    let queueList = '';
    
    if (status.currentSong) {
      queueList += `**▶️ Sada svira:**\n${status.currentSong.sourceIcon} **[${status.currentSong.shortTitle}](${status.currentSong.url})** \`${status.currentSong.formattedDuration}\`\n\n`;
    }

    if (pageSongs.length > 0) {
      queueList += '**📋 U redu:**\n';
      pageSongs.forEach((song, index) => {
        const position = startIndex + index + 1;
        queueList += `\`${position}.\` ${song.sourceIcon} **[${song.shortTitle}](${song.url})** \`${song.formattedDuration}\`\n`;
      });
    }

    // Izračunaj ukupno vreme
    const totalDuration = songs.reduce((acc, song) => acc + (song.duration || 0), 0);
    const currentDuration = status.currentSong?.duration || 0;
    const grandTotal = totalDuration + currentDuration;
    
    const formatTotalTime = (seconds) => {
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = Math.floor(seconds % 60);
      
      if (hours > 0) {
        return `${hours}h ${minutes}m ${secs}s`;
      }
      return `${minutes}m ${secs}s`;
    };

    const embed = new EmbedBuilder()
      .setColor(config.colors.music)
      .setTitle(`🎵 Queue - ${interaction.guild.name}`)
      .setDescription(queueList.substring(0, 4000)) // Discord limit
      .addFields(
        { name: '📊 Ukupno pesama', value: `${songs.length + (status.currentSong ? 1 : 0)}`, inline: true },
        { name: '⏱️ Ukupno vreme', value: formatTotalTime(grandTotal), inline: true },
        { name: '📄 Stranica', value: `${validPage}/${totalPages}`, inline: true },
        { name: '🔊 Volume', value: `${status.volume}%`, inline: true },
        { name: '🔁 Loop', value: status.loopMode === 'none' ? 'Isključen' : status.loopMode === 'song' ? 'Pesma' : 'Queue', inline: true },
        { name: '📻 Kanal', value: status.voiceChannel, inline: true }
      )
      .setFooter({ text: `Koristi /queue <stranica> za navigaciju` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
