const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Briše sve pesme iz queue-a (osim trenutne)'),

  async execute(interaction) {
    const queue = musicManager.getQueue(interaction.guild);

    if (!queue || queue.songs.length === 0) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Queue je već prazan!')
        ],
        ephemeral: true
      });
    }

    try {
      const count = queue.clear();
      
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription(`🗑️ Obrisano ${count} pesama iz queue-a!`)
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
