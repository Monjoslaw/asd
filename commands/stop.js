const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('stop')
    .setDescription('Zaustavlja reprodukciju i čisti queue'),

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

    // Proveri da li je korisnik u istom voice kanalu
    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel || voiceChannel.id !== queue.voiceChannel.id) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Morate biti u istom voice kanalu kao bot!')
        ],
        ephemeral: true
      });
    }

    try {
      queue.stop();
      musicManager.deleteQueue(interaction.guild);
      
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription('⏹️ Reprodukcija je zaustavljena i queue je obrisan!')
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
