const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('leave')
    .setDescription('Izbacuje bota iz voice kanala'),

  async execute(interaction) {
    const queue = musicManager.getQueue(interaction.guild);

    if (!queue) {
      // Proveri da li je bot uopšte u voice kanalu
      const botVoiceChannel = interaction.guild.members.me.voice.channel;
      if (!botVoiceChannel) {
        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(config.colors.error)
              .setDescription('❌ Nisam u voice kanalu!')
          ],
          ephemeral: true
        });
      }

      // Samo napusti kanal
      interaction.guild.members.me.voice.disconnect();
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription('👋 Napustio sam voice kanal!')
        ]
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
      queue.destroy();
      musicManager.deleteQueue(interaction.guild);
      
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription('👋 Napustio sam voice kanal i očistio queue!')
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
