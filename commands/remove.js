const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('remove')
    .setDescription('Uklanja pesmu iz queue-a po poziciji')
    .addIntegerOption(option =>
      option
        .setName('position')
        .setDescription('Pozicija pesme koju želite da uklonite')
        .setRequired(true)
        .setMinValue(1)
    ),

  async execute(interaction) {
    const queue = musicManager.getQueue(interaction.guild);

    if (!queue || queue.songs.length === 0) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Queue je prazan!')
        ],
        ephemeral: true
      });
    }

    const position = interaction.options.getInteger('position');

    try {
      const removed = queue.remove(position);
      
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription(`🗑️ Uklonjena pesma #${position}: **${removed.shortTitle}**`)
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
