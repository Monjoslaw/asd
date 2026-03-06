const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Prikazuje listu svih komandi'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(config.colors.music)
      .setTitle('🎵 Music Bot - Komande')
      .setDescription('Lista svih dostupnih komandi:')
      .addFields(
        { 
          name: '🎶 Reprodukcija', 
          value: [
            '`/play <query>` - Reprodukuje pesmu (YouTube/Spotify/Radio)',
            '`/playlist <url>` - Dodaje celu playlistu',
            '`/radio play <station>` - Reprodukuje radio stream',
            '`/skip` - Preskače trenutnu pesmu',
            '`/stop` - Zaustavlja reprodukciju',
            '`/pause` - Pauzira pesmu',
            '`/resume` - Nastavlja pesmu'
          ].join('\n'),
          inline: false
        },
        { 
          name: '📋 Queue', 
          value: [
            '`/queue` - Prikazuje queue',
            '`/nowplaying` - Info o trenutnoj pesmi',
            '`/shuffle` - Meša queue',
            '`/clear` - Briše queue',
            '`/remove <pos>` - Uklanja pesmu',
            '`/move <from> <to>` - Premešta pesmu'
          ].join('\n'),
          inline: false
        },
        { 
          name: '⚙️ Podešavanja', 
          value: [
            '`/volume <1-100>` - Podešava jačinu',
            '`/loop <mode>` - Loop mode (off/song/queue)',
            '`/radio list` - Lista radio stanica',
            '`/radio search <query>` - Pretraga stanica'
          ].join('\n'),
          inline: false
        },
        { 
          name: '📌 Podržani izvori', 
          value: [
            '📺 YouTube - Video i Playlist',
            '🎧 Spotify - Track, Album, Playlist',
            '📻 Radio - Stream URL i Preset stanice'
          ].join('\n'),
          inline: false
        }
      )
      .setFooter({ text: 'Music Bot v1.0 | Napravljen sa ❤️' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
