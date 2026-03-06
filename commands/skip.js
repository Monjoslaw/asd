const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('skip')
    .setDescription('Preskače trenutnu pesmu')
    .addIntegerOption(option =>
      option
        .setName('position')
        .setDescription('Pozicija pesme koju želite da preskočite (opciono)')
        .setMinValue(1)
    ),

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

    const position = interaction.options.getInteger('position');

    try {
      if (position) {
        // Preskoči određenu pesmu iz queue-a
        const removed = queue.remove(position);
        
        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(config.colors.success)
              .setDescription(`⏭️ Uklonjena pesma #${position}: **${removed.shortTitle}**`)
          ]
        });
      } else {
        // Preskoči trenutnu pesmu
        const skipped = queue.skip();
        
        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(config.colors.success)
              .setDescription(`⏭️ Preskočena: **${skipped.shortTitle}**`)
          ]
        });
      }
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
