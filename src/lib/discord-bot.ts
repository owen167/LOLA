import { Client, GatewayIntentBits, Partials, ChannelType } from 'discord.js';
import { db, withRetry } from '../db/index.ts';
import { systemSettings, users } from '../db/schema.ts';
import { processLolaInteraction } from './lola-engine.ts';

let discordClient: Client | null = null;
let isConnecting = false;

export async function stopDiscordBot() {
  if (discordClient) {
    console.log('[DISCORD] Logging out from Discord...');
    try {
      discordClient.destroy();
    } catch (e) {
      console.error('[DISCORD] Error destroying client:', e);
    }
    discordClient = null;
  }
}

export async function getActiveDiscordClient(): Promise<Client | null> {
  return discordClient;
}

export async function startDiscordBot() {
  if (isConnecting) return;
  isConnecting = true;

  try {
    // 1. Get current settings
    const settingsList = await withRetry(() => db.select().from(systemSettings).limit(1));
    const settings = settingsList[0];

    if (!settings) {
      console.warn('[DISCORD] No system settings found. Cannot start Discord Bot.');
      isConnecting = false;
      return;
    }

    if (settings.discordStatus !== 'online') {
      console.log('[DISCORD] Bot status is set to offline. Skipping login.');
      await stopDiscordBot();
      isConnecting = false;
      return;
    }

    const token = settings.discordBotToken?.trim();
    if (!token) {
      console.warn('[DISCORD] No Discord bot token found in database settings. Bot will remain offline.');
      await stopDiscordBot();
      isConnecting = false;
      return;
    }

    console.log('[DISCORD] Initializing Discord.js Client...');
    await stopDiscordBot();

    discordClient = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.DirectMessages,
      ],
      partials: [Partials.Channel, Partials.Message],
    });

    discordClient.on('ready', () => {
      console.log(`[DISCORD] Authenticated successfully! Lola Bot is ONLINE as ${discordClient?.user?.tag}`);
    });

    discordClient.on('messageCreate', async (message) => {
      try {
        // Ignore other bot messages to ensure no response loop
        if (message.author.bot) return;

        const currentSettingsList = await withRetry(() => db.select().from(systemSettings).limit(1));
        const liveSettings = currentSettingsList[0] || settings;
        const prefix = liveSettings.discordPrefix || 'lola!';

        const isDM = message.channel.type === ChannelType.DM;
        
        // Prevent replies to anyone over DM except the specific owner ID
        if (isDM && message.author.id !== '1107689789404237914') {
          return;
        }

        const botId = discordClient?.user?.id;
        const isMentioned = botId ? message.mentions.has(botId) : false;
        
        let prefixMatch = false;
        let queryText = message.content;

        if (message.content.toLowerCase().startsWith(prefix.toLowerCase())) {
          prefixMatch = true;
          queryText = message.content.slice(prefix.length).trim();
        }

        const shouldReply = isDM || isMentioned || prefixMatch;
        if (!shouldReply) return;

        // Strip mention from text
        if (isMentioned && botId) {
          queryText = queryText.replace(new RegExp(`<@!?${botId}>`, 'g'), '').trim();
        }

        if (!queryText) {
          await message.channel.send(`🌸 Hello! I am Lola! Type \`${prefix}help\` or ask/tell me anything! ✨`);
          return;
        }

        // Show typing indicator on Discord
        try {
          await message.channel.sendTyping();
        } catch (e) {
          // Ignore typing permissions error
        }

        // Find the fallback user (Owner/creator in postgres)
        const creatorUserList = await withRetry(() => db.select().from(users).limit(1));
        const fallbackUser = creatorUserList[0] || {
          id: 1,
          email: 'mn0022435@gmail.com',
          role: 'creator',
          name: 'Creator'
        };

        // Process through Lola core
        const lolaResponse = await processLolaInteraction(
          fallbackUser.id,
          fallbackUser.email,
          fallbackUser.role,
          message.author.username || fallbackUser.name,
          queryText,
          { discordUserId: message.author.id, userMention: `<@${message.author.id}>` }
        );

        // Reply to the user on Discord
        await message.reply(lolaResponse.content);
        console.log(`[DISCORD] Replied to message from ${message.author.username} in discord message ID ${message.id}`);
      } catch (err: any) {
        console.error('[DISCORD] Error processing messageCreate event:', err);
      }
    });

    console.log('[DISCORD] Logging in to Discord Gateway...');
    await discordClient.login(token);

  } catch (error: any) {
    console.error('[DISCORD] FAILED to connect Discord bot client:', error.message || error);
    discordClient = null;
  } finally {
    isConnecting = false;
  }
}

export async function sendDiscordChannelMessage(channelId: string, content: string): Promise<{ success: boolean; error?: string }> {
  try {
    if (!discordClient) {
      // Lazy-trigger connection if we have a token
      const settingsList = await withRetry(() => db.select().from(systemSettings).limit(1));
      const settings = settingsList[0];
      if (settings && settings.discordBotToken?.trim() && settings.discordStatus === 'online') {
        console.log('[DISCORD] Bot was offline during direct message send request. Attempting lazy boot...');
        await startDiscordBot();
      }
    }

    if (!discordClient) {
      return { success: false, error: 'Discord Client is offline. Please make sure Bot Status is toggle to ACTIVE and Token is saved successfully.' };
    }

    const channel = await discordClient.channels.fetch(channelId);
    if (!channel) {
      return { success: false, error: 'Couldnot find channel. Ensure the bot is in the server and has access to read/write in that channel.' };
    }

    if (channel.isTextBased()) {
      await (channel as any).send(content);
      return { success: true };
    } else {
      return { success: false, error: 'The requested channel is not a text channel.' };
    }
  } catch (error: any) {
    console.error('[DISCORD] Direct send message failed:', error);
    return { success: false, error: error.message || 'Discord server error or permissions denied' };
  }
}
