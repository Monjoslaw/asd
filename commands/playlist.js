const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const { Song } = require('../structures/Song');
const { YouTubeUtils } = require('../utils/YouTubeUtils');
const { SpotifyUtils } = require('../utils/SpotifyUtils');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('playlist')
    .setDescription('Dodaje celu playlistu u queue')
    .addStringOption(option =>
      option
        .setName('url')
        .setDescription('YouTube ili Spotify playlist URL')
        .setRequired(true)
    ),

  async execute(interaction) {
    await interaction.deferReply();

    const url = interaction.options.getString('url');
    const voiceChannel = interaction.member.voice.channel;

    if (!voiceChannel) {
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Morate biti u voice kanalu!')
        ]
      });
    }

    const permissions = voiceChannel.permissionsFor(interaction.guild.members.me);
    if (!permissions.has('Connect') || !permissions.has('Speak')) {
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription('❌ Nemam dozvole!')
        ]
      });
    }

    try {
      let songs = [];
      let playlistName = 'Playlist';

      if (YouTubeUtils.isPlaylistUrl(url)) {
        console.log(`[Playlist] Loading YouTube playlist: ${url}`);
        
        const playlistInfo = await YouTubeUtils.getPlaylistInfo(url);
        playlistName = playlistInfo.title;
        
        songs = playlistInfo.videos.map(video => new Song({
          title: video.title || 'Unknown',
          url: video.url,
          duration: video.durationSec || 0,
          thumbnail: video.thumbnail,
          author: video.author || 'Unknown',
          source: 'youtube',
          requestedBy: interaction.member
        }));
        
      } else if (SpotifyUtils.isSpotifyUrl(url)) {
        const type = SpotifyUtils.getSpotifyType(url);
        
        if (type !== 'playlist' && type !== 'album') {
          return interaction.editReply({
            embeds: [
              new EmbedBuilder()
                .setColor(config.colors.error)
                .setDescription('❌ Ovo nije playlista ili album!')
            ]
          });
        }

        if (!SpotifyUtils.isEnabled()) {
          return interaction.editReply({
            embeds: [
              new EmbedBuilder()
                .setColor(config.colors.error)
                .setDescription('❌ Spotify nije konfigurisan!')
            ]
          });
        }

        await interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(config.colors.warning)
              .setDescription('⏳ Konvertujem Spotify playlistu...')
          ]
        });

        console.log(`[Playlist] Converting Spotify: ${url}`);
        const result = await SpotifyUtils.spotifyToYouTube(url);
        playlistName = result.name || 'Spotify Playlist';
        
        songs = result.tracks
          .filter(track => track.youtubeData?.url)
          .map(track => new Song({
            title: `${track.spotifyData?.artists?.[0]?.name || ''} - ${track.spotifyData?.name}`,
            url: track.youtubeData.url,
            duration: track.youtubeData?.durationSec || 0,
            thumbnail: track.spotifyData?.thumbnail || track.youtubeData?.thumbnail,
            author: track.spotifyData?.artists?.[0]?.name || 'Unknown',
            source: 'spotify',
            requestedBy: interaction.member
          }));
          
      } else {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(config.colors.error)
              .setDescription('❌ Nevalidan URL!')
          ]
        });
      }

      if (songs.length === 0) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(config.colors.error)
              .setDescription('❌ Playlist je prazna!')
          ]
        });
      }

      const queue = await musicManager.getOrCreateQueue(
        interaction.guild,
        voiceChannel,
        interaction.channel
      );

      const addedCount = await queue.addSongs(songs);

      const embed = new EmbedBuilder()
        .setColor(config.colors.success)
        .setTitle('📋 Playlist dodana u queue')
        .setDescription(`**${playlistName}**`)
        .addFields(
          { name: '📊 Pesama', value: `${addedCount}`, inline: true },
          { name: '📢 Dodao/la', value: `<@${interaction.member.id}>`, inline: true }
        )
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      console.error('[Playlist] Error:', error);
      
      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.error)
            .setDescription(`❌ Greška: ${error.message}`)
        ]
      });
    }
  }
};
