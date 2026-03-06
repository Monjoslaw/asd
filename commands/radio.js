const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const { Song } = require('../structures/Song');
const { RadioUtils } = require('../utils/RadioUtils');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('radio')
    .setDescription('Reprodukuje radio stream')
    .addSubcommand(subcommand =>
      subcommand
        .setName('play')
        .setDescription('Reprodukuje radio stanice')
        .addStringOption(option =>
          option
            .setName('station')
            .setDescription('URL radio stanice ili ID preset stanice')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('list')
        .setDescription('Prikazuje listu dostupnih preset stanica')
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('search')
        .setDescription('Pretražuje preset stanice')
        .addStringOption(option =>
          option
            .setName('query')
            .setDescription('Ime stanice ili država')
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    // List subcommand
    if (subcommand === 'list') {
      const stations = RadioUtils.getPresetStations();
      
      const stationList = stations.map(s => 
        `\`${s.id}\` - **${s.name}** (${s.country})`
      ).join('\n');

      const embed = new EmbedBuilder()
        .setColor(config.colors.music)
        .setTitle('📻 Dostupne Radio Stanice')
        .setDescription(stationList.substring(0, 4000))
        .setFooter({ text: 'Koristi /radio play <id> za reprodukciju' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // Search subcommand
    if (subcommand === 'search') {
      const query = interaction.options.getString('query');
      const results = RadioUtils.searchPresets(query);
      
      if (results.length === 0) {
        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(config.colors.error)
              .setDescription('❌ Nije pronađena nijedna stanica!')
          ],
          ephemeral: true
        });
      }

      const resultList = results.map(s => 
        `\`${s.id}\` - **${s.name}** (${s.country})`
      ).join('\n');

      const embed = new EmbedBuilder()
        .setColor(config.colors.music)
        .setTitle(`📻 Rezultati pretrage: "${query}"`)
        .setDescription(resultList)
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // Play subcommand
    if (subcommand === 'play') {
      await interaction.deferReply();

      const stationInput = interaction.options.getString('station');
      const voiceChannel = interaction.member.voice.channel;

      // Proveri da li je korisnik u voice kanalu
      if (!voiceChannel) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(config.colors.error)
              .setDescription('❌ Morate biti u voice kanalu da biste koristili ovu komandu!')
          ]
        });
      }

      // Proveri dozvole
      const permissions = voiceChannel.permissionsFor(interaction.guild.members.me);
      if (!permissions.has('Connect') || !permissions.has('Speak')) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(config.colors.error)
              .setDescription('❌ Nemam dozvole da se povežem ili pričam u tom kanalu!')
          ]
        });
      }

      try {
        let streamUrl;
        let stationName;

        // Proveri da li je preset ID
        const preset = RadioUtils.getPresetStation(stationInput);
        
        if (preset) {
          streamUrl = preset.url;
          stationName = preset.name;
        } else {
          // Pretpostavi da je URL
          streamUrl = await RadioUtils.processRadioUrl(stationInput);
          const info = await RadioUtils.getStreamInfo(streamUrl);
          stationName = info.name;
        }

        // Kreiraj Song objekat
        const song = new Song({
          title: stationName,
          url: streamUrl,
          duration: 0,
          thumbnail: null,
          author: 'Radio Station',
          source: 'radio',
          requestedBy: interaction.member
        });

        // Kreiraj ili dobavi queue
        const queue = await musicManager.getOrCreateQueue(
          interaction.guild,
          voiceChannel,
          interaction.channel
        );

        // Zaustavi trenutnu pesmu ako svira i dodaj radio
        if (queue.isPlaying) {
          queue.skip();
        }

        // Dodaj radio u queue
        await queue.addSong(song);

        const embed = new EmbedBuilder()
          .setColor(config.colors.success)
          .setTitle('📻 Radio Stream')
          .setDescription(`**${stationName}**`)
          .addFields(
            { name: 'URL', value: streamUrl.substring(0, 50) + '...' },
            { name: '📢 Pustio/la', value: `<@${interaction.member.id}>`, inline: true }
          )
          .setTimestamp();

        await interaction.editReply({ embeds: [embed] });

      } catch (error) {
        console.error('[Radio Command] Error:', error);
        
        await interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(config.colors.error)
              .setDescription(`❌ Greška: ${error.message}`)
          ]
        });
      }
    }
  }
};
