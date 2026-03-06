const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('shuffle')
    .setDescription('Meša redosled pesama u queue-u'),

  async execute(interaction) {
    const queue = musicManager.getQueue(interaction.guild);

    if (!queue || queue.songs.length < 2) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Nema dovoljno pesama u queue-u za mešanje!')
        ],
        ephemeral: true
      });
    }

    try {
      const count = queue.shuffle();
      
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription(`🔀 Izmješano ${count} pesama u queue-u!`)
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
