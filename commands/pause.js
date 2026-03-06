const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pause')
    .setDescription('Pauzira trenutnu pesmu'),

  async execute(interaction) {
    const queue = musicManager.getQueue(interaction.guild);

    if (!queue || !queue.isPlaying) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Trenutno ništa ne svira!')
        ],
        ephemeral: true
      });
    }

    try {
      queue.pause();
      
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.warning)
            .setDescription('⏸️ Pesma je pauzirana!')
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
