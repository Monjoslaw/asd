const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('loop')
    .setDescription('Podešava loop mode')
    .addStringOption(option =>
      option
        .setName('mode')
        .setDescription('Loop mode')
        .setRequired(true)
        .addChoices(
          { name: '🔴 Isključi loop', value: 'none' },
          { name: '🔁 Loop pesma', value: 'song' },
          { name: '🔂 Loop queue', value: 'queue' }
        )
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

    const mode = interaction.options.getString('mode');

    try {
      queue.setLoop(mode);
      
      const modeText = {
        'none': '🔴 Loop isključen',
        'song': '🔁 Loop pesma - trenutna pesma će se ponavljati',
        'queue': '🔂 Loop queue - ceo queue će se ponavljati'
      };
      
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription(modeText[mode])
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
