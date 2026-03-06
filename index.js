/**
 * Discord Music Bot
 * Podržava: YouTube, Spotify, Radio streamove
 * 
 * @author Music Bot Team
 * @version 1.0.0
 */

require('dotenv').config();
const { Client, GatewayIntentBits, Collection, Events, EmbedBuilder } = require('discord.js');
const http = require('http');
const fs = require('fs');
const path = require('path');
const config = require('./config');
const { YouTubeUtils } = require('./utils/YouTubeUtils');
const { SpotifyUtils } = require('./utils/SpotifyUtils');
const { musicManager } = require('./structures/MusicManager');

// ═══════════════════════════════════════════════════════════
// HTTP Server za Railway health check
// Railway zahteva da aplikacija sluša na PORT-u
// ═══════════════════════════════════════════════════════════
const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  // Health check endpoint
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      service: 'Discord Music Bot',
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    }));
    return;
  }
  
  // 404 za ostale rute
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[HTTP] Health server sluša na portu ${PORT}`);
});

// Kreiraj Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// Collection za komande
client.commands = new Collection();

// Učitaj komande
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);
  
  if ('data' in command && 'execute' in command) {
    client.commands.set(command.data.name, command);
    console.log(`[Commands] Loaded: ${command.data.name}`);
  } else {
    console.log(`[Warning] The command at ${filePath} is missing "data" or "execute" property.`);
  }
}

// Event: Bot je spreman
client.once(Events.ClientReady, async (c) => {
  console.log('═'.repeat(50));
  console.log(`🎵 Music Bot je spreman!`);
  console.log(`📌 Ulogovan kao: ${c.user.tag}`);
  console.log(`🆔 Client ID: ${c.user.id}`);
  console.log(`📊 Serveri: ${c.guilds.cache.size}`);
  console.log('═'.repeat(50));

  // Inicijalizuj YouTube
  try {
    await YouTubeUtils.init();
    console.log('[Init] YouTube podrška omogućena');
  } catch (error) {
    console.error('[Init] YouTube greška:', error.message);
  }

  // Inicijalizuj Spotify
  try {
    const spotifyEnabled = await SpotifyUtils.init();
    if (spotifyEnabled) {
      console.log('[Init] Spotify podrška omogućena');
    } else {
      console.log('[Init] Spotify podrška onemogućena (nije konfigurisano)');
    }
  } catch (error) {
    console.error('[Init] Spotify greška:', error.message);
  }

  // Postavi status
  c.user.setPresence({
    activities: [{ name: '🎵 Muziku | /help', type: 2 }],
    status: 'online'
  });
});

// Event: Interaction Create (slash komande)
client.on(Events.InteractionCreate, async (interaction) => {
  // Slash komande
  if (interaction.isChatInputCommand()) {
    const command = interaction.client.commands.get(interaction.commandName);

    if (!command) {
      console.error(`No command matching ${interaction.commandName} was found.`);
      return;
    }

    try {
      await command.execute(interaction);
    } catch (error) {
      console.error(`[Command Error] ${interaction.commandName}:`, error);
      
      const errorEmbed = new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`❌ Došlo je do greške prilikom izvršavanja komande!`);
      
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
      } else {
        await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
      }
    }
  }

  // Button interactions (za nowplaying komandu)
  if (interaction.isButton()) {
    const queue = musicManager.getQueue(interaction.guild);
    
    if (!queue) {
      return interaction.reply({
        content: '❌ Nema aktivnog queue-a!',
        ephemeral: true
      });
    }

    // Proveri da li je korisnik u istom voice kanalu
    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel || voiceChannel.id !== queue.voiceChannel.id) {
      return interaction.reply({
        content: '❌ Morate biti u istom voice kanalu kao bot!',
        ephemeral: true
      });
    }

    try {
      switch (interaction.customId) {
        case 'np_pause':
          if (queue.isPaused) {
            queue.resume();
            await interaction.reply({ content: '▶️ Nastavljeno!', ephemeral: true });
          } else {
            queue.pause();
            await interaction.reply({ content: '⏸️ Pauzirano!', ephemeral: true });
          }
          break;
          
        case 'np_skip':
          queue.skip();
          await interaction.reply({ content: '⏭️ Preskočeno!', ephemeral: true });
          break;
          
        case 'np_stop':
          queue.stop();
          musicManager.deleteQueue(interaction.guild);
          await interaction.reply({ content: '⏹️ Zaustavljeno!', ephemeral: true });
          break;
      }
    } catch (error) {
      await interaction.reply({
        content: `❌ Greška: ${error.message}`,
        ephemeral: true
      });
    }
  }
});

// Event: Voice State Update (korisnik napušta kanal)
client.on(Events.VoiceStateUpdate, (oldState, newState) => {
  // Proveri da li je bot ostao sam u kanalu
  const queue = musicManager.getQueue(oldState.guild);
  
  if (!queue) return;

  // Ako je neko napustio kanal gde je bot
  if (oldState.channelId === queue.voiceChannel.id && newState.channelId !== queue.voiceChannel.id) {
    const channel = oldState.channel;
    
    // Proveri da li je bot sam
    const membersInChannel = channel.members.filter(m => !m.user.bot);
    
    if (membersInChannel.size === 0) {
      // Bot je sam - sačekaj malo pa napusti
      setTimeout(() => {
        const currentQueue = musicManager.getQueue(oldState.guild);
        if (currentQueue) {
          const currentMembers = currentQueue.voiceChannel.members.filter(m => !m.user.bot);
          if (currentMembers.size === 0) {
            console.log(`[Voice] Bot je sam u kanalu - napuštam ${oldState.guild.name}`);
            currentQueue.destroy();
            musicManager.deleteQueue(oldState.guild);
            
            // Pošalji poruku
            if (currentQueue.textChannel) {
              currentQueue.textChannel.send({
                embeds: [
                  new EmbedBuilder()
                    .setColor(config.colors.warning)
                    .setDescription('👋 Napustio sam voice kanal jer je prazan!')
                ]
              }).catch(() => {});
            }
          }
        }
      }, 30000); // 30 sekundi timeout
    }
  }
});

// Event: Guild Delete (bot je izbačen sa servera)
client.on(Events.GuildDelete, (guild) => {
  const queue = musicManager.getQueue(guild);
  if (queue) {
    queue.destroy();
    musicManager.deleteQueue(guild);
  }
  console.log(`[Guild] Uklonjen sa servera: ${guild.name}`);
});

// Event: Error
client.on('error', (error) => {
  console.error('[Discord Client Error]:', error);
});

// Event: Warning
client.on('warn', (warning) => {
  console.warn('[Discord Client Warning]:', warning);
});

// Login
if (!config.token) {
  console.error('[Error] DISCORD_TOKEN nije postavljen u .env fajlu!');
  process.exit(1);
}

client.login(config.token)
  .then(() => {
    console.log('[Login] Uspješno ulogovan!');
  })
  .catch((error) => {
    console.error('[Login Error]:', error);
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n[Shutdown] Gašenje bota...');
  
  // Uništi sve queue-ove
  for (const [guildId, queue] of musicManager.queues) {
    queue.destroy();
  }
  
  client.destroy();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n[Shutdown] Gašenje bota...');
  
  for (const [guildId, queue] of musicManager.queues) {
    queue.destroy();
  }
  
  client.destroy();
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('[Uncaught Exception]:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Unhandled Rejection]:', reason);
});
