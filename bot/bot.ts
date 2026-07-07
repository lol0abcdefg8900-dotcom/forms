import { 
  Client, 
  GatewayIntentBits, 
  SlashCommandBuilder, 
  REST, 
  Routes, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  StringSelectMenuBuilder,
  ChatInputCommandInteraction,
  ButtonInteraction
} from 'discord.js';
import dotenv from 'dotenv';
import { QueueModel, PlaybackStateModel, HistoryModel, connectMongoDB } from './mongoose';

dotenv.config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// Initialize MongoDB in real production context
if (process.env.MONGO_URI) {
  connectMongoDB(process.env.MONGO_URI);
}

// ==========================================
// SLASH COMMANDS SETUP
// ==========================================

const commands = [
  new SlashCommandBuilder()
    .setName('play')
    .setDescription('เล่นเพลงหรือเพิ่มเพลงเข้าคิว')
    .addStringOption(option => 
      option.setName('song')
        .setDescription('ชื่อเพลงหรือลิงก์ Spotify/YouTube')
        .setRequired(true)),
  new SlashCommandBuilder()
    .setName('skip')
    .setDescription('ข้ามเพลงที่กำลังเล่นอยู่'),
  new SlashCommandBuilder()
    .setName('volume')
    .setDescription('ปรับระดับเสียงของบอท')
    .addIntegerOption(option => 
      option.setName('level')
        .setDescription('ระดับเสียง (0-100)')
        .setRequired(true)),
  new SlashCommandBuilder()
    .setName('setup-channel')
    .setDescription('สร้างห้องสั่งเพลงแบบปุ่มกดและแสดงหน้าปกเรียลไทม์')
].map(command => command.toJSON());

// Deploy commands script trigger option
if (process.argv.includes('--deploy')) {
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN!);
  console.log('Deploying application (/) commands...');
  rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID!, process.env.GUILD_ID!),
    { body: commands }
  ).then(() => {
    console.log('Successfully registered application commands!');
    process.exit(0);
  }).catch(console.error);
}

// ==========================================
// BOT LISTENERS
// ==========================================

client.once('ready', () => {
  console.log(`🤖 Bot logged in as ${client.user?.tag}! Music engine ready.`);
});

client.on('interactionCreate', async interaction => {
  if (interaction.isChatInputCommand()) {
    await handleSlashCommand(interaction);
  } else if (interaction.isButton()) {
    await handleButtonInteraction(interaction);
  }
});

// Slash command handler
async function handleSlashCommand(interaction: ChatInputCommandInteraction) {
  const { commandName, guildId } = interaction;
  if (!guildId) return;

  await interaction.deferReply();

  if (commandName === 'play') {
    const songName = interaction.options.getString('song')!;
    
    // 1. ค้นหาข้อมูลเพลง (ในระบบจริงจะใช้ play-dl หรือ spotify-url-info ดึงข้อมูล)
    const mockTrack = {
      title: songName,
      artist: 'Found Artist',
      album: 'Global Hits',
      durationMs: 180000,
      coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop'
    };

    // 2. บันทึกคิวลง MongoDB
    await QueueModel.create({
      guildId,
      track: mockTrack,
      requestedBy: {
        username: interaction.user.username,
        avatarUrl: interaction.user.displayAvatarURL(),
        id: interaction.user.id
      }
    });

    // 3. เริ่มเล่นเพลง (ในระบบจริงจะเรียก discord voice library @discordjs/voice)
    const queueSize = await QueueModel.countDocuments({ guildId });

    const embed = new EmbedBuilder()
      .setTitle('🎵 เพิ่มเพลงเข้าคิวแล้ว!')
      .setDescription(`เพลง: **${mockTrack.title}**\nผู้ขอ: ${interaction.user}`)
      .setThumbnail(mockTrack.coverUrl)
      .setColor('#1db954')
      .setFooter({ text: `มีทั้งหมด ${queueSize} เพลงในคิวขณะนี้` });

    await interaction.editReply({ embeds: [embed] });
    
    // อัปเดตหน้าห้องควบคุมเรียลไทม์
    await syncInteractiveControlPanel(guildId, mockTrack);
  } 
  
  else if (commandName === 'skip') {
    const nextQueueItem = await QueueModel.findOneAndDelete({ guildId }).sort({ addedAt: 1 });
    
    if (nextQueueItem) {
      await PlaybackStateModel.findOneAndUpdate(
        { guildId },
        { currentTrack: nextQueueItem.track, progressMs: 0, isPlaying: true },
        { upsert: true }
      );
      await interaction.editReply(`⏭️ ข้ามเพลงเรียบร้อย! เพลงถัดไปคือ **${nextQueueItem.track.title}**`);
      await syncInteractiveControlPanel(guildId, nextQueueItem.track);
    } else {
      await PlaybackStateModel.findOneAndUpdate(
        { guildId },
        { currentTrack: null, isPlaying: false, progressMs: 0 }
      );
      await interaction.editReply(`⏭️ คิวเพลงสิ้นสุดลงแล้ว!`);
      await syncInteractiveControlPanel(guildId, null);
    }
  } 
  
  else if (commandName === 'volume') {
    const vol = interaction.options.getInteger('level')!;
    await PlaybackStateModel.findOneAndUpdate(
      { guildId },
      { volume: vol },
      { upsert: true }
    );
    await interaction.editReply(`🔊 ปรับระดับเสียงเป็น **${vol}%** สำเร็จ!`);
  } 
  
  else if (commandName === 'setup-channel') {
    // สร้าง Interactive Room
    const embed = new EmbedBuilder()
      .setTitle('🔇 ไม่มีเพลงที่กำลังเล่น')
      .setDescription('พิมพ์ `/play <ชื่อเพลง>` หรือจิ้มปุ่มด่วนด้านล่างเพื่อควบคุมระดับเสียง ข้ามเพลง และสุ่มเล่นทันที!')
      .setColor('#2f3136')
      .setFooter({ text: 'ศูนย์ควบคุมเครื่องเล่นเพลงแบบเรียลไทม์' });

    const row = new ActionRowBuilder<ButtonBuilder>()
      .addComponents(
        new ButtonBuilder().setCustomId('btn-playpause').setLabel('⏯️ เล่น/หยุด').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('btn-skip').setLabel('⏭️ ข้ามเพลง').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('btn-shuffle').setLabel('🔀 สุ่มเพลง').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('btn-volup').setLabel('🔊 Vol +20%').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('btn-mute').setLabel('🔇 ปิดเสียง').setStyle(ButtonStyle.Danger)
      );

    await interaction.editReply({
      content: '🏡 บอทสร้างห้องเพลงควบคุมแบบอินเทอร์แอคทีฟเสร็จเรียบร้อย!',
      embeds: [embed],
      components: [row]
    });
  }
}

// Button click handler (Interactive)
async function handleButtonInteraction(interaction: ButtonInteraction) {
  const { customId, guildId } = interaction;
  if (!guildId) return;

  await interaction.deferReply({ ephemeral: true });

  const state = await PlaybackStateModel.findOne({ guildId });

  if (customId === 'btn-playpause') {
    const nextPlay = !state?.isPlaying;
    await PlaybackStateModel.findOneAndUpdate({ guildId }, { isPlaying: nextPlay }, { upsert: true });
    await interaction.editReply(nextPlay ? '▶️ เล่นเพลงต่อเรียบร้อย!' : '⏸️ หยุดชั่วคราวแล้ว!');
  } 
  
  else if (customId === 'btn-skip') {
    const nextQueueItem = await QueueModel.findOneAndDelete({ guildId }).sort({ addedAt: 1 });
    if (nextQueueItem) {
      await PlaybackStateModel.findOneAndUpdate({ guildId }, { currentTrack: nextQueueItem.track, progressMs: 0 }, { upsert: true });
      await interaction.editReply(`⏭️ ข้ามเพลงไปเล่น: **${nextQueueItem.track.title}**`);
      await syncInteractiveControlPanel(guildId, nextQueueItem.track);
    } else {
      await PlaybackStateModel.findOneAndUpdate({ guildId }, { currentTrack: null, isPlaying: false });
      await interaction.editReply(`⏭️ คิวสิ้นสุดแล้ว`);
      await syncInteractiveControlPanel(guildId, null);
    }
  } 
  
  else if (customId === 'btn-shuffle') {
    const nextShuffle = !state?.isShuffle;
    await PlaybackStateModel.findOneAndUpdate({ guildId }, { isShuffle: nextShuffle }, { upsert: true });
    await interaction.editReply(nextShuffle ? '🔀 เปิดโหมดสุ่มเพลงเรียบร้อย!' : '🔁 ปิดโหมดสุ่มเพลง!');
  } 
  
  else if (customId === 'btn-volup') {
    const targetVol = Math.min((state?.volume || 80) + 20, 100);
    await PlaybackStateModel.findOneAndUpdate({ guildId }, { volume: targetVol }, { upsert: true });
    await interaction.editReply(`🔊 ปรับเสียงเป็น **${targetVol}%** เรียบร้อย!`);
  } 
  
  else if (customId === 'btn-mute') {
    await PlaybackStateModel.findOneAndUpdate({ guildId }, { volume: 0 }, { upsert: true });
    await interaction.editReply(`🔇 ปิดเสียงเรียบร้อย!`);
  }
}

// Function to redraw the Discord Embed cover beautifully in real-time
async function syncInteractiveControlPanel(guildId: string, currentTrack: any) {
  // ฟังก์ชันดึงคิวเพลงปัจจุบันที่เหลือใน MongoDB
  const upcoming = await QueueModel.find({ guildId }).sort({ addedAt: 1 }).limit(3);
  const upcomingText = upcoming.length > 0 
    ? upcoming.map((q, idx) => `**${idx + 1}.** ${q.track.title}`).join('\n')
    : 'ไม่มีคิวถัดไป';

  // ในระบบจริง จะค้นหา Message ล่าสุดที่ส่งในห้องสตรีมเพื่อมาทำการ .edit()
  // เพื่อให้ปกเพลง และปุ่มแสดงผลเปลี่ยนแบบเรียลไทม์
  console.log(`[REAL-TIME MUSIC CONTROL COVER] Updated Cover for guild ${guildId}: ${currentTrack?.title || 'None'}`);
}

if (process.env.DISCORD_TOKEN) {
  client.login(process.env.DISCORD_TOKEN);
}
export { client };
