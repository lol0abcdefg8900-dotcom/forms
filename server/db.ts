import fs from 'fs';
import path from 'path';
import { PlaybackState, QueueItem, Playlist, HistoryItem, UserStats, Track, DiscordMessage } from '../src/types';
import { TRACK_LIBRARY } from './data';

const DB_FILE = path.join(process.cwd(), 'data', 'db.json');

// Ensure database directory exists
if (!fs.existsSync(path.dirname(DB_FILE))) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
}

interface DatabaseSchema {
  playbackState: PlaybackState;
  queue: QueueItem[];
  playlists: Playlist[];
  history: HistoryItem[];
  userStats: Record<string, UserStats>;
  discordMessages: Record<string, DiscordMessage[]>;
  activeChannel: string | null;
  botSettings: {
    prefix: string;
    musicChannelId: string | null;
    dmNotificationsEnabled: boolean;
    spotifyEnabled: boolean;
  };
}

const DEFAULT_USER = {
  username: 'DiscordUser',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=60',
  id: 'user-123'
};

const INITIAL_DB: DatabaseSchema = {
  playbackState: {
    isPlaying: false,
    currentTrack: null,
    progressMs: 0,
    volume: 80,
    isShuffle: false,
    loopMode: 'off',
    activeChannelId: null,
    activeVoiceMembers: []
  },
  queue: [],
  playlists: [
    {
      id: 'pl-classic-rock',
      name: '🤘 Rock Legends',
      description: 'The greatest rock anthems of all time. Curated by the community.',
      isPublic: true,
      createdBy: 'DJ Bot Admin',
      tracks: [TRACK_LIBRARY[0], TRACK_LIBRARY[3]],
      subscribersCount: 24,
      isSubscribed: false
    },
    {
      id: 'pl-chill-hits',
      name: '🍃 Acoustic Chill Vibes',
      description: 'My personal relaxing acoustics for studying and working.',
      isPublic: false,
      createdBy: 'DiscordUser',
      tracks: [TRACK_LIBRARY[1], TRACK_LIBRARY[2]],
      subscribersCount: 0,
      isSubscribed: false
    }
  ],
  history: [
    {
      id: 'hist-1',
      track: TRACK_LIBRARY[0],
      playedAt: Date.now() - 3600000 * 2,
      listenedDurationMs: 200000,
      user: DEFAULT_USER
    },
    {
      id: 'hist-2',
      track: TRACK_LIBRARY[2],
      playedAt: Date.now() - 3600000 * 5,
      listenedDurationMs: 260000,
      user: DEFAULT_USER
    },
    {
      id: 'hist-3',
      track: TRACK_LIBRARY[3],
      playedAt: Date.now() - 3600000 * 24,
      listenedDurationMs: 141000,
      user: { username: 'MelodySeeker', avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=60' }
    }
  ],
  userStats: {
    'user-123': {
      username: 'DiscordUser',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=60',
      totalSongsListened: 48,
      totalListeningTimeMin: 184,
      topGenres: [
        { name: 'Pop', count: 18 },
        { name: 'Synthwave', count: 12 },
        { name: 'T-Pop', count: 10 },
        { name: 'Indie', count: 8 }
      ],
      topArtists: [
        { name: 'The Weeknd', count: 14, coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=100&auto=format&fit=crop&q=60' },
        { name: '4EVE', count: 10, coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=100&auto=format&fit=crop&q=60' },
        { name: 'Taylor Swift', count: 8, coverUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=100&auto=format&fit=crop&q=60' }
      ],
      listeningHistoryDays: [
        { date: 'Jul 01', minutes: 25 },
        { date: 'Jul 02', minutes: 40 },
        { date: 'Jul 03', minutes: 15 },
        { date: 'Jul 04', minutes: 30 },
        { date: 'Jul 05', minutes: 55 },
        { date: 'Jul 06', minutes: 45 },
        { date: 'Jul 07', minutes: 60 }
      ]
    }
  },
  discordMessages: {
    'music-chat': [
      {
        id: 'msg-init-1',
        username: 'MutedGuitar',
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=60',
        content: 'Hey music bot! Show us what you got',
        timestamp: 'Today at 2:14 PM'
      },
      {
        id: 'msg-init-2',
        username: 'MusicBot',
        avatarUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=60',
        content: 'Beep boop! Ready to spin some tracks. Type `/play <song>` or click buttons on the music channel embed to control playback!',
        timestamp: 'Today at 2:15 PM',
        isBot: true
      }
    ]
  },
  activeChannel: 'music-chat',
  botSettings: {
    prefix: '/',
    musicChannelId: null,
    dmNotificationsEnabled: true,
    spotifyEnabled: true
  }
};

export class JsonDatabase {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(fileContent);
      }
    } catch (e) {
      console.error('Error loading DB file, resetting database', e);
    }
    this.save(INITIAL_DB);
    return INITIAL_DB;
  }

  public save(data: DatabaseSchema = this.data): void {
    this.data = data;
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error writing DB file', e);
    }
  }

  public getPlaybackState(): PlaybackState {
    return this.data.playbackState;
  }

  public setPlaybackState(state: Partial<PlaybackState>): PlaybackState {
    this.data.playbackState = { ...this.data.playbackState, ...state };
    this.save();
    return this.data.playbackState;
  }

  public getQueue(): QueueItem[] {
    return this.data.queue;
  }

  public addToQueue(track: Track, user = DEFAULT_USER): QueueItem {
    const queueItem: QueueItem = {
      id: `q-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      track,
      requestedBy: user,
      addedAt: Date.now()
    };
    this.data.queue.push(queueItem);
    this.save();
    return queueItem;
  }

  public removeFromQueue(id: string): QueueItem[] {
    this.data.queue = this.data.queue.filter(item => item.id !== id);
    this.save();
    return this.data.queue;
  }

  public clearQueue(): void {
    this.data.queue = [];
    this.save();
  }

  public reorderQueue(startIndex: number, endIndex: number): QueueItem[] {
    const result = Array.from(this.data.queue);
    const [removed] = result.splice(startIndex, 1);
    result.splice(endIndex, 0, removed);
    this.data.queue = result;
    this.save();
    return this.data.queue;
  }

  public getPlaylists(): Playlist[] {
    return this.data.playlists;
  }

  public createPlaylist(name: string, description: string, isPublic: boolean, tracks: Track[] = [], user = 'DiscordUser'): Playlist {
    const playlist: Playlist = {
      id: `pl-${Date.now()}`,
      name,
      description,
      isPublic,
      createdBy: user,
      tracks,
      subscribersCount: 0,
      isSubscribed: false
    };
    this.data.playlists.push(playlist);
    this.save();
    return playlist;
  }

  public updatePlaylist(id: string, updates: Partial<Playlist>): Playlist | null {
    const plIndex = this.data.playlists.findIndex(p => p.id === id);
    if (plIndex === -1) return null;
    this.data.playlists[plIndex] = { ...this.data.playlists[plIndex], ...updates };
    this.save();
    return this.data.playlists[plIndex];
  }

  public deletePlaylist(id: string): boolean {
    const originalLength = this.data.playlists.length;
    this.data.playlists = this.data.playlists.filter(p => p.id !== id);
    this.save();
    return this.data.playlists.length < originalLength;
  }

  public toggleSubscribePlaylist(id: string): Playlist | null {
    const plIndex = this.data.playlists.findIndex(p => p.id === id);
    if (plIndex === -1) return null;
    const pl = this.data.playlists[plIndex];
    pl.isSubscribed = !pl.isSubscribed;
    pl.subscribersCount += pl.isSubscribed ? 1 : -1;
    this.save();
    return pl;
  }

  public addTrackToPlaylist(playlistId: string, track: Track): Playlist | null {
    const plIndex = this.data.playlists.findIndex(p => p.id === playlistId);
    if (plIndex === -1) return null;
    
    // Check if duplicate
    const exists = this.data.playlists[plIndex].tracks.some(t => t.id === track.id);
    if (!exists) {
      this.data.playlists[plIndex].tracks.push(track);
      this.save();
    }
    return this.data.playlists[plIndex];
  }

  public getHistory(): HistoryItem[] {
    return this.data.history;
  }

  public addToHistory(track: Track, user = DEFAULT_USER, durationMs = track.durationMs): HistoryItem {
    const historyItem: HistoryItem = {
      id: `hist-${Date.now()}`,
      track,
      playedAt: Date.now(),
      listenedDurationMs: durationMs,
      user
    };
    this.data.history.unshift(historyItem); // Add to front of list
    
    // Maintain max 50 items
    if (this.data.history.length > 50) {
      this.data.history.pop();
    }

    // Update user stats as well
    this.updateUserListeningStats(user.id, track);

    this.save();
    return historyItem;
  }

  private updateUserListeningStats(userId: string, track: Track): void {
    if (!this.data.userStats[userId]) {
      this.data.userStats[userId] = {
        username: 'DiscordUser',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=60',
        totalSongsListened: 0,
        totalListeningTimeMin: 0,
        topGenres: [{ name: 'Pop', count: 1 }],
        topArtists: [],
        listeningHistoryDays: [
          { date: 'Today', minutes: 0 }
        ]
      };
    }

    const stats = this.data.userStats[userId];
    stats.totalSongsListened += 1;
    stats.totalListeningTimeMin += Math.round(track.durationMs / 60000);

    // Update Top Artists
    const artistIndex = stats.topArtists.findIndex(a => a.name === track.artist);
    if (artistIndex !== -1) {
      stats.topArtists[artistIndex].count += 1;
    } else {
      stats.topArtists.push({
        name: track.artist,
        count: 1,
        coverUrl: track.coverUrl
      });
    }
    stats.topArtists.sort((a, b) => b.count - a.count);
    if (stats.topArtists.length > 5) stats.topArtists.pop();

    // Update listening history (Today)
    const todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    const dayIndex = stats.listeningHistoryDays.findIndex(d => d.date === todayStr || d.date === 'Today');
    if (dayIndex !== -1) {
      stats.listeningHistoryDays[dayIndex].minutes += Math.round(track.durationMs / 60000);
      stats.listeningHistoryDays[dayIndex].date = todayStr; // Update label
    } else {
      stats.listeningHistoryDays.push({
        date: todayStr,
        minutes: Math.round(track.durationMs / 60000)
      });
    }
  }

  public getUserStats(userId: string): UserStats {
    return this.data.userStats[userId] || {
      username: 'Guest',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=60',
      totalSongsListened: 0,
      totalListeningTimeMin: 0,
      topGenres: [],
      topArtists: [],
      listeningHistoryDays: []
    };
  }

  public getDiscordMessages(channel: string): DiscordMessage[] {
    return this.data.discordMessages[channel] || [];
  }

  public addDiscordMessage(channel: string, username: string, avatarUrl: string, content: string, isBot = false, embed?: any, components?: any): DiscordMessage {
    if (!this.data.discordMessages[channel]) {
      this.data.discordMessages[channel] = [];
    }
    const message: DiscordMessage = {
      id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      username,
      avatarUrl,
      content,
      timestamp: 'Just now',
      isBot,
      embed,
      components
    };
    this.data.discordMessages[channel].push(message);

    // Maintain max 40 messages
    if (this.data.discordMessages[channel].length > 40) {
      this.data.discordMessages[channel].shift();
    }

    this.save();
    return message;
  }

  public getBotSettings() {
    return this.data.botSettings;
  }

  public updateBotSettings(settings: Partial<DatabaseSchema['botSettings']>) {
    this.data.botSettings = { ...this.data.botSettings, ...settings };
    this.save();
    return this.data.botSettings;
  }
}

export const db = new JsonDatabase();
export { DEFAULT_USER };
