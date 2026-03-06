const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('move')
    .setDescription('Premešta pesmu sa jedne pozicije na drugu u queue-u')
    .addIntegerOption(option =>
      option
        .setName('from')
        .setDescription('Trenutna pozicija pesme')
        .setRequired(true)
        .setMinValue(1)
    )
    .addIntegerOption(option =>
      option
        .setName('to')
        .setDescription('Nova pozicija pesme')
        .setRequired(true)
        .setMinValue(1)
    ),

  async execute(interaction) {
    const queue = musicManager.getQueue(interaction.guild);

    if (!queue || queue.songs.length < 2) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Nema dovoljno pesama u queue-u!')
        ],
        ephemeral: true
      });
    }

    const from = interaction.options.getInteger('from');
    const to = interaction.options.getInteger('to');

    try {
      const movedSong = queue.move(from, to);
      
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription(`📤 Premeštena **${movedSong.shortTitle}** sa pozicije #${from} na poziciju #${to}`)
        ]
      });
    } catch (error) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription(`❌ ${error.message}`)
        ],
        ephemeral: true
      });
    }
  }
};
