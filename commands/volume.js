const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('volume')
    .setDescription('Podešava jačinu zvuka')
    .addIntegerOption(option =>
      option
        .setName('level')
        .setDescription('Nivo jačine zvuka (1-100)')
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true)
    ),

  async execute(interaction) {
    const queue = musicManager.getQueue(interaction.guild);

    if (!queue) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Nema aktivnog queue-a!')
        ],
        ephemeral: true
      });
    }

    const level = interaction.options.getInteger('level');

    try {
      const newVolume = queue.setVolume(level);
      
      // Vizuelni prikaz volume-a
      const bars = Math.round(newVolume / 10);
      const volumeBar = '▓'.repeat(bars) + '░'.repeat(10 - bars);
      
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription(`🔊 Volume podešen na **${newVolume}%**\n\`${volumeBar}\``)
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
