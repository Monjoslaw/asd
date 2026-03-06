const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('nowplaying')
    .setDescription('Prikazuje informacije o trenutnoj pesmi'),

  async execute(interaction) {
    const queue = musicManager.getQueue(interaction.guild);

    if (!queue || !queue.currentSong) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Trenutno ništa ne svira!')
        ],
        ephemeral: true
      });
    }

    const song = queue.currentSong;
    const status = queue.status;

    // Napravi progress bar (aproksimacija)
    let progressBar = '🔴 LIVE';
    if (song.duration > 0) {
      // Pošto nemamo tačnu poziciju, prikaži samo indikator
      const bars = queue.isPaused ? 5 : 7;
      progressBar = '▬'.repeat(bars) + '🔘' + '▬'.repeat(10 - bars);
    }

    const embed = new EmbedBuilder()
      .setColor(config.colors.music)
      .setTitle(`${song.sourceIcon} Sada svira`)
      .setDescription(`**[${song.title}](${song.url})**`)
      .addFields(
        { name: '👤 Autor', value: song.author || 'Nepoznat', inline: true },
        { name: '⏱️ Dužina', value: song.formattedDuration, inline: true },
        { name: '📢 Tražio/la', value: `<@${song.requestedBy.id}>`, inline: true },
        { name: '🔊 Volume', value: `${status.volume}%`, inline: true },
        { name: '🔁 Loop', value: status.loopMode === 'none' ? 'Isključen' : status.loopMode, inline: true },
        { name: '📊 Status', value: queue.isPaused ? '⏸️ Pauzirano' : '▶️ Reprodukuje', inline: true },
        { name: 'Progress', value: progressBar, inline: false }
      )
      .setThumbnail(song.thumbnail)
      .setFooter({ 
        text: `U queue-u: ${status.queueLength} pesama • Voice: ${status.voiceChannel}` 
      })
      .setTimestamp();

    // Dodaj dugmad za kontrolu
    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('np_pause')
          .setLabel(queue.isPaused ? '▶️ Resume' : '⏸️ Pause')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('np_skip')
          .setLabel('⏭️ Skip')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId('np_stop')
          .setLabel('⏹️ Stop')
          .setStyle(ButtonStyle.Danger)
      );

    await interaction.reply({ 
      embeds: [embed], 
      components: [row]
    });
  }
};
