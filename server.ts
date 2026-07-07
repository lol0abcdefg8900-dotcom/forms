import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { db, DEFAULT_USER } from "./server/db";
import { TRACK_LIBRARY } from "./server/data";
import { getAIRecommendations, explainSongLyrics, generateDJCommentary } from "./server/gemini";

// Load environment variables
dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// SSE Clients for real-time synchronization
let sseClients: any[] = [];

// Helper to broadcast state to all dashboard and Discord simulator clients
function broadcastState(type: string, data: any) {
  const payload = JSON.stringify({ type, data });
  sseClients.forEach((client) => {
    client.write(`data: ${payload}\n\n`);
  });
}

// Global player interval to simulate track progression
let playerInterval: NodeJS.Timeout | null = null;

function startPlayerSimulation() {
  if (playerInterval) return;

  playerInterval = setInterval(async () => {
    const state = db.getPlaybackState();
    if (!state.isPlaying || !state.currentTrack) return;

    let newProgress = state.progressMs + 1000;
    
    // Check if song finished
    if (newProgress >= state.currentTrack.durationMs) {
      newProgress = 0;
      const queue = db.getQueue();
      let nextTrack = null;

      // Log current track to history before switching
      db.addToHistory(state.currentTrack, DEFAULT_USER);
      
      // Determine next song based on queue and loop options
      if (state.loopMode === 'track') {
        nextTrack = state.currentTrack;
      } else if (queue.length > 0) {
        // Take first item from queue
        const nextItem = queue[0];
        nextTrack = nextItem.track;
        db.removeFromQueue(nextItem.id);
      } else if (state.loopMode === 'queue') {
        // Loop back to a random library song or beginning of history (for mock fun)
        nextTrack = TRACK_LIBRARY[Math.floor(Math.random() * TRACK_LIBRARY.length)];
      }

      if (nextTrack) {
        db.setPlaybackState({
          currentTrack: nextTrack,
          progressMs: 0
        });

        // Trigger DM notification and AI DJ Commentary
        const settings = db.getBotSettings();
        
        // 1. Send bot notification message in general music chat
        const startMessage = `🎵 **Now Playing:** **${nextTrack.title}** - *${nextTrack.artist}* (Requested by @${DEFAULT_USER.username})`;
        db.addDiscordMessage('music-chat', 'MusicBot', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60', startMessage, true);

        // 2. AI DJ Radio Host Intro
        const djIntro = await generateDJCommentary(nextTrack.title, nextTrack.artist);
        db.addDiscordMessage('music-chat', 'AI DJ Assistant', 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=100&auto=format&fit=crop&q=60', djIntro, true);

        // 3. DM notification
        if (settings.dmNotificationsEnabled) {
          const dmMsg = `🔔 **Song Alert (DM):** "${nextTrack.title}" by ${nextTrack.artist} is now playing in your voice channel! Enjoy the music.`;
          db.addDiscordMessage('dm-bot', 'MusicBot', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60', dmMsg, true);
        }

        // Post interactive controls in music request channel if configured
        if (settings.musicChannelId) {
          updateInteractiveMusicRoom(nextTrack, queue.slice(1).map(q => q.track));
        }

        broadcastState('TRACK_CHANGED', { state: db.getPlaybackState(), queue: db.getQueue() });
      } else {
        // No songs left, stop player
        db.setPlaybackState({
          isPlaying: false,
          currentTrack: null,
          progressMs: 0
        });
        
        db.addDiscordMessage('music-chat', 'MusicBot', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60', '🎵 Queue finished! Add more songs using `/play` or search on the Dashboard.', true);
        
        broadcastState('PLAYER_STOPPED', { state: db.getPlaybackState(), queue: db.getQueue() });
      }
    } else {
      // Just advance progress
      db.setPlaybackState({ progressMs: newProgress });
      // Broadcast tick less frequently or let client handle ticking locally and sync occasionally
      if (Math.floor(newProgress / 1000) % 3 === 0) {
        broadcastState('TICK', { progressMs: newProgress });
      }
    }
  }, 1000);
}

// Function to maintain and post the "Interactive Music Request Room" embed components in Discord
function updateInteractiveMusicRoom(currentTrack: any, upcoming: any[]) {
  const upcomingText = upcoming.length > 0 
    ? upcoming.slice(0, 3).map((t, idx) => `**${idx + 1}.** ${t.title} - *${t.artist}*`).join('\n')
    : 'No upcoming tracks in queue.';

  const embed = {
    title: currentTrack ? `🔊 Now Playing: ${currentTrack.title}` : '🔇 Music Player Offline',
    description: currentTrack 
      ? `Artist: **${currentTrack.artist}**\nAlbum: *${currentTrack.album}*\n\n**Upcoming Queue:**\n${upcomingText}`
      : 'Connect to a voice channel and type `/play` or control via the Web Dashboard!',
    color: '#34d399',
    thumbnail: currentTrack?.coverUrl,
    image: currentTrack?.coverUrl, // cover art displayed
    footer: 'Interactive Control Panel • Press buttons below to control'
  };

  const components = [
    {
      type: 'buttons',
      items: [
        { label: '⏯️ Play/Pause', value: 'btn-playpause', style: 'primary' },
        { label: '⏭️ Skip', value: 'btn-skip', style: 'secondary' },
        { label: '🔀 Shuffle', value: 'btn-shuffle', style: 'secondary' },
        { label: '🔊 Vol +', value: 'btn-volup', style: 'success' },
        { label: '🔇 Mute', value: 'btn-mute', style: 'danger' }
      ]
    }
  ];

  // We rewrite/post the persistent embed to the request channel
  const msgs = db.getDiscordMessages('music-request-channel');
  if (msgs.length > 0) {
    // Modify existing message to act like a real edit
    db.addDiscordMessage('music-request-channel', 'MusicBot', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60', '', true, embed, components);
  } else {
    db.addDiscordMessage('music-request-channel', 'MusicBot', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60', '🏡 Welcome to the server Music Control Center! Use buttons or select menus below to enjoy lag-free music.', true);
    db.addDiscordMessage('music-request-channel', 'MusicBot', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60', '', true, embed, components);
  }
}

// Start player simulation immediately
startPlayerSimulation();


// ==========================================
// API ROUTES
// ==========================================

// Real-time server sent events endpoint
app.get('/api/player/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  sseClients.push(res);

  // Send initial data immediately
  res.write(`data: ${JSON.stringify({ type: 'INIT', data: { state: db.getPlaybackState(), queue: db.getQueue() } })}\n\n`);

  req.on('close', () => {
    sseClients = sseClients.filter(c => c !== res);
  });
});

// GET active player state
app.get('/api/player/state', (req, res) => {
  res.json({
    state: db.getPlaybackState(),
    queue: db.getQueue(),
    settings: db.getBotSettings()
  });
});

// START/RESUME playing
app.post('/api/player/play', (req, res) => {
  const state = db.getPlaybackState();
  if (!state.currentTrack && TRACK_LIBRARY.length > 0) {
    // If no song loaded, load first song from library
    db.setPlaybackState({ currentTrack: TRACK_LIBRARY[0], isPlaying: true, progressMs: 0 });
  } else {
    db.setPlaybackState({ isPlaying: true });
  }
  
  broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
  res.json(db.getPlaybackState());
});

// PAUSE playing
app.post('/api/player/pause', (req, res) => {
  db.setPlaybackState({ isPlaying: false });
  broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
  res.json(db.getPlaybackState());
});

// SKIP song
app.post('/api/player/skip', async (req, res) => {
  const queue = db.getQueue();
  const state = db.getPlaybackState();
  
  if (state.currentTrack) {
    db.addToHistory(state.currentTrack, DEFAULT_USER);
  }

  let nextTrack = null;
  if (queue.length > 0) {
    const nextItem = queue[0];
    nextTrack = nextItem.track;
    db.removeFromQueue(nextItem.id);
  } else if (state.isShuffle) {
    nextTrack = TRACK_LIBRARY[Math.floor(Math.random() * TRACK_LIBRARY.length)];
  }

  db.setPlaybackState({
    currentTrack: nextTrack,
    progressMs: 0,
    isPlaying: !!nextTrack
  });

  if (nextTrack) {
    // Trigger AI Comment
    const intro = await generateDJCommentary(nextTrack.title, nextTrack.artist);
    db.addDiscordMessage('music-chat', 'AI DJ Assistant', 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=100&auto=format&fit=crop&q=60', intro, true);
  }

  broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
  res.json({ state: db.getPlaybackState(), queue: db.getQueue() });
});

// VOLUME adjustment
app.post('/api/player/volume', (req, res) => {
  const { volume } = req.body;
  if (typeof volume === 'number' && volume >= 0 && volume <= 100) {
    db.setPlaybackState({ volume });
    broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
    res.json(db.getPlaybackState());
  } else {
    res.status(400).json({ error: "Invalid volume level" });
  }
});

// SEEK track progress
app.post('/api/player/seek', (req, res) => {
  const { progressMs } = req.body;
  if (typeof progressMs === 'number') {
    db.setPlaybackState({ progressMs });
    broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
    res.json(db.getPlaybackState());
  } else {
    res.status(400).json({ error: "Invalid progress" });
  }
});

// SHUFFLE toggle
app.post('/api/player/shuffle', (req, res) => {
  const state = db.getPlaybackState();
  db.setPlaybackState({ isShuffle: !state.isShuffle });
  broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
  res.json(db.getPlaybackState());
});

// LOOP mode toggle
app.post('/api/player/loop', (req, res) => {
  const state = db.getPlaybackState();
  const modes: ('off' | 'queue' | 'track')[] = ['off', 'queue', 'track'];
  const nextIdx = (modes.indexOf(state.loopMode) + 1) % modes.length;
  db.setPlaybackState({ loopMode: modes[nextIdx] });
  broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
  res.json(db.getPlaybackState());
});

// ADD song to queue
app.post('/api/player/queue/add', (req, res) => {
  const { trackId } = req.body;
  const track = TRACK_LIBRARY.find(t => t.id === trackId);
  if (track) {
    const queueItem = db.addToQueue(track);
    const state = db.getPlaybackState();

    // Auto-play if not playing
    if (!state.currentTrack) {
      db.setPlaybackState({
        currentTrack: track,
        isPlaying: true,
        progressMs: 0
      });
      db.removeFromQueue(queueItem.id);
    }

    broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
    res.json({ queue: db.getQueue(), state: db.getPlaybackState() });
  } else {
    res.status(404).json({ error: "Track not found" });
  }
});

// REMOVE song from queue
app.post('/api/player/queue/remove', (req, res) => {
  const { queueItemId } = req.body;
  db.removeFromQueue(queueItemId);
  broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
  res.json(db.getQueue());
});

// REORDER queue
app.post('/api/player/queue/reorder', (req, res) => {
  const { startIndex, endIndex } = req.body;
  if (typeof startIndex === 'number' && typeof endIndex === 'number') {
    db.reorderQueue(startIndex, endIndex);
    broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
    res.json(db.getQueue());
  } else {
    res.status(400).json({ error: "Invalid index parameters" });
  }
});

// GET playlists
app.get('/api/playlists', (req, res) => {
  res.json(db.getPlaylists());
});

// CREATE playlist
app.post('/api/playlists', (req, res) => {
  const { name, description, isPublic } = req.body;
  if (name) {
    const playlist = db.createPlaylist(name, description || '', isPublic || false);
    res.json(playlist);
  } else {
    res.status(400).json({ error: "Playlist name is required" });
  }
});

// TOGGLE SUBSCRIBE playlist
app.post('/api/playlists/:id/subscribe', (req, res) => {
  const pl = db.toggleSubscribePlaylist(req.params.id);
  if (pl) {
    res.json(pl);
  } else {
    res.status(404).json({ error: "Playlist not found" });
  }
});

// ADD song to playlist
app.post('/api/playlists/:id/add-track', (req, res) => {
  const { trackId } = req.body;
  const track = TRACK_LIBRARY.find(t => t.id === trackId);
  if (track) {
    const pl = db.addTrackToPlaylist(req.params.id, track);
    if (pl) {
      res.json(pl);
    } else {
      res.status(404).json({ error: "Playlist not found" });
    }
  } else {
    res.status(404).json({ error: "Track not found" });
  }
});

// DELETE playlist
app.delete('/api/playlists/:id', (req, res) => {
  const deleted = db.deletePlaylist(req.params.id);
  res.json({ success: deleted });
});

// GET listening history
app.get('/api/history', (req, res) => {
  res.json(db.getHistory());
});

// GET stats
app.get('/api/stats', (req, res) => {
  res.json(db.getUserStats('user-123'));
});

// GET Spotify tracks search (mock / premium backend integration)
app.get('/api/spotify/search', async (req, res) => {
  const { query } = req.query;
  if (!query) return res.json([]);

  const cleanQuery = query.toString().toLowerCase();
  
  // Search local library
  const matched = TRACK_LIBRARY.filter(t => 
    t.title.toLowerCase().includes(cleanQuery) || 
    t.artist.toLowerCase().includes(cleanQuery)
  );

  // If no tracks matched, simulate searching Spotify by adding a beautiful mock result
  if (matched.length === 0) {
    // Generate beautiful random mock Spotify search metadata
    const randomCovers = [
      'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop&q=60',
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=60',
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=500&auto=format&fit=crop&q=60'
    ];
    const generatedTrack = {
      id: `spotify-${Date.now()}`,
      title: query.toString().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      artist: 'Spotify Artist',
      album: 'Spotify Hits Vol. 1',
      durationMs: 180000,
      coverUrl: randomCovers[Math.floor(Math.random() * randomCovers.length)],
      lyrics: 'Enjoy listening on Spotify! This is a real-time synchronized track fetched from Spotify catalog.',
      lyricsSync: [
        { timeMs: 0, text: "🎵 Streaming track from Spotify API integration... 🎵" },
        { timeMs: 5000, text: "Playing selected song smoothly!" },
        { timeMs: 15000, text: "Dashboard and Discord fully connected and synced!" }
      ]
    };
    
    // Dynamically cache into the temporary session so they can play it!
    TRACK_LIBRARY.push(generatedTrack);
    return res.json([generatedTrack]);
  }

  res.json(matched);
});

// ==========================================
// DISCORD SIMULATION CHAT ENDPOINTS
// ==========================================

app.get('/api/discord/messages/:channel', (req, res) => {
  res.json(db.getDiscordMessages(req.params.channel));
});

app.post('/api/discord/messages/:channel', async (req, res) => {
  const { channel } = req.params;
  const { content, username } = req.body;
  
  const userMsg = db.addDiscordMessage(channel, username || 'DiscordUser', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=60', content);
  broadcastState('DISCORD_MESSAGE', { channel, message: userMsg });

  // Handle command interpretation
  if (content.startsWith('/')) {
    const args = content.split(' ');
    const command = args[0].substring(1).toLowerCase();

    // Simulating bot response latency
    setTimeout(async () => {
      let responseContent = "";
      const state = db.getPlaybackState();

      if (command === 'play') {
        const query = args.slice(1).join(' ');
        if (!query) {
          responseContent = "❌ Please specify a song name or URL! Example: `/play Blinding Lights`";
        } else {
          // Search song
          const matched = TRACK_LIBRARY.find(t => 
            t.title.toLowerCase().includes(query.toLowerCase()) || 
            t.artist.toLowerCase().includes(query.toLowerCase())
          );

          if (matched) {
            db.addToQueue(matched);
            const isPlayingNow = !state.currentTrack;
            if (isPlayingNow) {
              db.setPlaybackState({
                currentTrack: matched,
                isPlaying: true,
                progressMs: 0
              });
              // Remove from queue because it's playing
              const queue = db.getQueue();
              if (queue.length > 0) db.removeFromQueue(queue[queue.length - 1].id);
              
              responseContent = `🔊 **Now Playing:** **${matched.title}** - *${matched.artist}* (Requested by @${username || 'DiscordUser'})`;

              // Send AI DJ introduction
              const intro = await generateDJCommentary(matched.title, matched.artist);
              db.addDiscordMessage(channel, 'AI DJ Assistant', 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=100&auto=format&fit=crop&q=60', intro, true);
            } else {
              responseContent = `📝 Added **${matched.title}** to the queue! Position: **#${db.getQueue().length}**`;
            }
            broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
          } else {
            // Mock dynamic spotify addition
            const randomCovers = [
              'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop&q=60',
              'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=60'
            ];
            const newTrack = {
              id: `dyn-${Date.now()}`,
              title: query,
              artist: 'Fetched Artist',
              album: 'Live Stream Hits',
              durationMs: 180000,
              coverUrl: randomCovers[Math.floor(Math.random() * randomCovers.length)],
              lyrics: `You requested ${query}! Smooth playback initiated.`,
              lyricsSync: [
                { timeMs: 0, text: `🎵 Now playing: ${query} 🎵` },
                { timeMs: 5000, text: "Thanks for requesting this awesome track!" }
              ]
            };
            TRACK_LIBRARY.push(newTrack);
            db.addToQueue(newTrack);

            if (!state.currentTrack) {
              db.setPlaybackState({ currentTrack: newTrack, isPlaying: true, progressMs: 0 });
              const queue = db.getQueue();
              if (queue.length > 0) db.removeFromQueue(queue[queue.length - 1].id);
              responseContent = `🔊 **Now Playing (Spotify API):** **${newTrack.title}** (Requested by @${username || 'DiscordUser'})`;
            } else {
              responseContent = `📝 Added **${newTrack.title}** via Spotify API integration to queue!`;
            }
            broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
          }
        }
      } 
      else if (command === 'skip') {
        const queue = db.getQueue();
        let nextTrack = null;
        if (queue.length > 0) {
          const nextItem = queue[0];
          nextTrack = nextItem.track;
          db.removeFromQueue(nextItem.id);
        }
        db.setPlaybackState({
          currentTrack: nextTrack,
          isPlaying: !!nextTrack,
          progressMs: 0
        });
        responseContent = nextTrack 
          ? `⏭️ Skipped current track! Now playing: **${nextTrack.title}** - *${nextTrack.artist}*`
          : '⏭️ Skipped track. Queue is now empty!';
        broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
      }
      else if (command === 'volume') {
        const vol = parseInt(args[1]);
        if (isNaN(vol) || vol < 0 || vol > 100) {
          responseContent = `🔊 Current volume is **${state.volume}%**. Adjust using \`/volume <0-100>\``;
        } else {
          db.setPlaybackState({ volume: vol });
          responseContent = `🔊 Volume set to **${vol}%**`;
          broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
        }
      }
      else if (command === 'setup-channel') {
        const settings = db.getBotSettings();
        db.updateBotSettings({ musicChannelId: 'music-request-channel' });
        responseContent = `✅ **Interactive Music Command Channel** has been set up at <#music-request>! A permanent control message embed has been generated.`;
        updateInteractiveMusicRoom(state.currentTrack, db.getQueue().map(q => q.track));
      }
      else if (command === 'help') {
        responseContent = `📚 **Discord Music Bot Command List:**\n• \`/play <song>\` - Play or enqueue a track (Spotify supported)\n• \`/skip\` - Skip current song\n• \`/volume <level>\` - Set player volume\n• \`/setup-channel\` - Spawn interactive control deck\n• \`/help\` - Show this help menu`;
      }
      else {
        responseContent = `❌ Unknown command \`/${command}\`. Type \`/help\` for a list of available commands.`;
      }

      const botMsg = db.addDiscordMessage(channel, 'MusicBot', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60', responseContent, true);
      broadcastState('DISCORD_MESSAGE', { channel, message: botMsg });
    }, 400);
  }

  res.json(userMsg);
});

// Trigger button reaction press in the Discord simulator embedding widget
app.post('/api/discord/click-button', async (req, res) => {
  const { value, username } = req.body;
  const state = db.getPlaybackState();
  let textResponse = "";

  if (value === 'btn-playpause') {
    db.setPlaybackState({ isPlaying: !state.isPlaying });
    textResponse = state.isPlaying ? `⏸️ @${username} paused the playback.` : `▶️ @${username} resumed the playback.`;
  } else if (value === 'btn-skip') {
    const queue = db.getQueue();
    let nextTrack = null;
    if (queue.length > 0) {
      const nextItem = queue[0];
      nextTrack = nextItem.track;
      db.removeFromQueue(nextItem.id);
    }
    db.setPlaybackState({
      currentTrack: nextTrack,
      isPlaying: !!nextTrack,
      progressMs: 0
    });
    textResponse = `⏭️ @${username} skipped the track. Now playing: ${nextTrack ? nextTrack.title : 'None'}`;
  } else if (value === 'btn-shuffle') {
    db.setPlaybackState({ isShuffle: !state.isShuffle });
    textResponse = `🔀 @${username} toggled shuffle: **${!state.isShuffle ? 'ON' : 'OFF'}**`;
  } else if (value === 'btn-volup') {
    const targetVol = Math.min(state.volume + 20, 100);
    db.setPlaybackState({ volume: targetVol });
    textResponse = `🔊 @${username} increased volume to **${targetVol}%**`;
  } else if (value === 'btn-mute') {
    db.setPlaybackState({ volume: 0 });
    textResponse = `🔇 @${username} muted the bot player.`;
  }

  db.addDiscordMessage('music-request-channel', 'MusicBot', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60', textResponse, true);
  
  // Re-broadcast state
  broadcastState('STATE_UPDATED', { state: db.getPlaybackState(), queue: db.getQueue() });
  updateInteractiveMusicRoom(db.getPlaybackState().currentTrack, db.getQueue().map(q => q.track));

  res.json({ success: true, playbackState: db.getPlaybackState() });
});


// ==========================================
// GEMINI AI DEDICATED ASSISTANT ENDPOINTS
// ==========================================

// AI playlist recommendations
app.get('/api/ai/recommend', async (req, res) => {
  const { mood } = req.query;
  const queue = db.getQueue().map(q => q.track.title);
  const history = db.getHistory().map(h => h.track.title);
  
  const recommendations = await getAIRecommendations(queue, history, mood?.toString());
  res.json(recommendations);
});

// AI lyrics explain
app.post('/api/ai/explain', async (req, res) => {
  const { title, artist, lyrics } = req.body;
  if (!title || !artist) return res.status(400).json({ error: "Missing song details" });

  const explanation = await explainSongLyrics(title, artist, lyrics || "No lyrics provided.");
  res.json({ explanation });
});


// ==========================================
// CLIENT AUTHENTICATION FLOWS (SIMULATOR)
// ==========================================
app.post('/api/auth/login', (req, res) => {
  const { username, avatarUrl } = req.body;
  res.json({
    username: username || 'DiscordUser',
    avatarUrl: avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=60',
    id: 'user-123',
    token: 'mock-jwt-token-abcd'
  });
});

// Update Discord Bot notification settings
app.post('/api/bot/settings', (req, res) => {
  const { prefix, dmNotificationsEnabled, spotifyEnabled } = req.body;
  const updated = db.updateBotSettings({
    prefix: prefix ?? db.getBotSettings().prefix,
    dmNotificationsEnabled: dmNotificationsEnabled ?? db.getBotSettings().dmNotificationsEnabled,
    spotifyEnabled: spotifyEnabled ?? db.getBotSettings().spotifyEnabled
  });
  res.json(updated);
});


// ==========================================
// SERVER INITIALIZATION
// ==========================================

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
export default app;
