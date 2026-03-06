const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { musicManager } = require('../structures/MusicManager');
const { Song } = require('../structures/Song');
const { YouTubeUtils } = require('../utils/YouTubeUtils');
const { SpotifyUtils } = require('../utils/SpotifyUtils');
const { RadioUtils } = require('../utils/RadioUtils');
const config = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('play')
    .setDescription('Reprodukuje pesmu sa YouTube-a, Spotify-a ili Radio stream-a')
    .addStringOption(option =>
      option
        .setName('query')
        .setDescription('YouTube URL, Spotify URL, Radio URL, ili ime pesme za pretragu')
        .setRequired(true)
    ),

  async execute(interaction) {
    await interaction.deferReply();

    const query = interaction.options.getString('query');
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
            .setDescription('❌ Nemam dozvole da se povežem ili pričam u tom kanalu!')
        ]
      });
    }

    try {
      const queue = await musicManager.getOrCreateQueue(
        interaction.guild,
        voiceChannel,
        interaction.channel
      );

      let song;

      // Detektuj tip source-a
      if (YouTubeUtils.isYouTubeUrl(query)) {
        console.log(`[Play] YouTube URL: ${query}`);
        song = await handleYouTube(query, interaction.member);
      } 
      else if (SpotifyUtils.isSpotifyUrl(query)) {
        console.log(`[Play] Spotify URL: ${query}`);
        song = await handleSpotify(query, interaction.member);
      }
      else if (await RadioUtils.isValidStreamUrl(query)) {
        console.log(`[Play] Radio URL: ${query}`);
        song = await handleRadio(query, interaction.member);
      }
      else {
        console.log(`[Play] Searching: ${query}`);
        song = await handleSearch(query, interaction.member);
      }

      if (!song || !song.url) {
        throw new Error('Nije moguće dobiti URL pesme!');
      }
      
      console.log(`[Play] Song ready: ${song.title} | ${song.url}`);

      const result = await queue.addSong(song);

      const embed = new EmbedBuilder()
        .setColor(config.colors.music)
        .setTitle(`${song.sourceIcon} Dodano u queue`)
        .setDescription(`**[${song.title.substring(0, 100)}](${song.url})**`)
        .addFields(
          { name: 'Dužina', value: song.formattedDuration, inline: true },
          { name: 'Pozicija', value: `#${result.position}`, inline: true },
          { name: 'Tražio/la', value: `<@${interaction.member.id}>`, inline: true }
        )
        .setThumbnail(song.thumbnail)
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      console.error('[Play] Error:', error);
      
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

async function handleYouTube(url, member) {
  const validation = YouTubeUtils.validateUrl(url);
  
  if (validation.type === 'playlist') {
    throw new Error('Playlist-e koristite komandom `/playlist`.');
  }
  
  const videoInfo = await YouTubeUtils.getVideoInfo(url);
  
  return new Song({
    title: videoInfo.title,
    url: videoInfo.url,
    duration: videoInfo.durationSec,
    thumbnail: videoInfo.thumbnail,
    author: videoInfo.author,
    source: 'youtube',
    requestedBy: member
  });
}

async function handleSpotify(url, member) {
  const type = SpotifyUtils.getSpotifyType(url);
  
  if (type === 'playlist' || type === 'album') {
    throw new Error('Spotify playlist-e i albume koristite komandom `/playlist`.');
  }
  
  const result = await SpotifyUtils.spotifyToYouTube(url);
  
  const youtubeUrl = result.youtubeData?.url;
  if (!youtubeUrl) {
    throw new Error('Nije moguće pronaći YouTube ekvivalent.');
  }
  
  return new Song({
    title: `${result.spotifyData?.artists?.[0]?.name || ''} - ${result.spotifyData?.name}`,
    url: youtubeUrl,
    duration: result.youtubeData?.durationSec || 0,
    thumbnail: result.spotifyData?.thumbnail || result.youtubeData?.thumbnail,
    author: result.spotifyData?.artists?.[0]?.name || 'Unknown',
    source: 'spotify',
    requestedBy: member,
    spotifyData: result.spotifyData
  });
}

async function handleRadio(url, member) {
  const streamUrl = await RadioUtils.processRadioUrl(url);
  const info = await RadioUtils.getStreamInfo(streamUrl);
  
  return new Song({
    title: info.name || 'Radio Stream',
    url: streamUrl,
    duration: 0,
    thumbnail: null,
    author: info.genre || 'Radio Station',
    source: 'radio',
    requestedBy: member
  });
}

async function handleSearch(query, member) {
  const results = await YouTubeUtils.search(query, 1);
  
  if (results.length === 0) {
    throw new Error('Nisam pronašao nijedan rezultat.');
  }
  
  const video = results[0];
  
  return new Song({
    title: video.title,
    url: video.url,
    duration: video.durationSec,
    thumbnail: video.thumbnail,
    author: video.author,
    source: 'youtube',
    requestedBy: member
  });
}
