/**
 * Deploy Slash Commands Script
 * 
 * Ovaj skript registruje sve slash komande na Discord API
 * Potrebno ga je pokrenuti jednom ili kada se dodaju nove komande
 * 
 * Usage: node scripts/deploy-commands.js
 */

require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

const config = require('../config');

// Sve komande za registraciju
const commands = [];
const commandsPath = path.join(__dirname, '..', 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);
  
  if ('data' in command) {
    commands.push(command.data.toJSON());
    console.log(`[Load] ${command.data.name}`);
  }
}

// REST modul za komunikaciju sa Discord API
const rest = new REST().setToken(config.token);

// Deploy komandi
(async () => {
  try {
    console.log('═'.repeat(50));
    console.log(`Started refreshing ${commands.length} application (/) commands.`);
    console.log('═'.repeat(50));

    // Deploy na sve guild-e (brže za development)
    // Za produkciju koristi Routes.applicationCommands za globalne komande
    
    if (process.env.GUILD_ID) {
      // Deploy na specifični guild
      const data = await rest.put(
        Routes.applicationGuildCommands(config.clientId, process.env.GUILD_ID),
        { body: commands }
      );
      console.log(`✅ Successfully reloaded ${data.length} guild commands.`);
    } else {
      // Deploy globalno (može potrajati do 1 sat da se propagira)
      const data = await rest.put(
        Routes.applicationCommands(config.clientId),
        { body: commands }
      );
      console.log(`✅ Successfully reloaded ${data.length} global commands.`);
      console.log('⚠️  Global commands may take up to 1 hour to propagate.');
    }

    console.log('═'.repeat(50));
    console.log('Commands deployed successfully!');
    console.log('═'.repeat(50));

  } catch (error) {
    console.error('❌ Error deploying commands:', error);
  }
})();
