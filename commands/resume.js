const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('resume')
    .setDescription('Nastavlja pauziranu pesmu'),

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

    try {
      queue.resume();
      
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription('▶️ Pesma je nastavljena!')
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
