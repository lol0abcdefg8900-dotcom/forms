import mongoose, { Schema, Document } from 'mongoose';

// 1. Track Schema
export interface ITrack {
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  coverUrl: string;
  lyrics?: string;
  lyricsSync?: { timeMs: number; text: string }[];
}

// 2. Playback State Schema
export interface IPlaybackState extends Document {
  guildId: string;
  isPlaying: boolean;
  currentTrack: ITrack | null;
  progressMs: number;
  volume: number;
  isShuffle: boolean;
  loopMode: 'off' | 'queue' | 'track';
  activeChannelId: string | null;
}

const PlaybackStateSchema = new Schema<IPlaybackState>({
  guildId: { type: String, required: true, unique: true },
  isPlaying: { type: Boolean, default: false },
  currentTrack: {
    title: String,
    artist: String,
    album: String,
    durationMs: Number,
    coverUrl: String,
    lyrics: String,
    lyricsSync: [{ timeMs: Number, text: String }]
  },
  progressMs: { type: Number, default: 0 },
  volume: { type: Number, default: 80 },
  isShuffle: { type: Boolean, default: false },
  loopMode: { type: String, enum: ['off', 'queue', 'track'], default: 'off' },
  activeChannelId: { type: String, default: null }
});

// 3. Queue Schema
export interface IQueue extends Document {
  guildId: string;
  track: ITrack;
  requestedBy: {
    username: string;
    avatarUrl: string;
    id: string;
  };
  addedAt: Date;
}

const QueueSchema = new Schema<IQueue>({
  guildId: { type: String, required: true },
  track: {
    title: { type: String, required: true },
    artist: { type: String, required: true },
    album: String,
    durationMs: { type: Number, required: true },
    coverUrl: String,
    lyrics: String,
    lyricsSync: [{ timeMs: Number, text: String }]
  },
  requestedBy: {
    username: String,
    avatarUrl: String,
    id: String
  },
  addedAt: { type: Date, default: Date.now }
});

// 4. Playlist Schema
export interface IPlaylist extends Document {
  name: string;
  description: string;
  isPublic: boolean;
  createdBy: string; // userId
  tracks: ITrack[];
  subscribers: string[]; // userIds
}

const PlaylistSchema = new Schema<IPlaylist>({
  name: { type: String, required: true },
  description: String,
  isPublic: { type: Boolean, default: false },
  createdBy: { type: String, required: true },
  tracks: [{
    title: String,
    artist: String,
    album: String,
    durationMs: Number,
    coverUrl: String,
    lyrics: String,
    lyricsSync: [{ timeMs: Number, text: String }]
  }],
  subscribers: [{ type: String }]
});

// 5. History Schema
export interface IHistory extends Document {
  guildId: string;
  track: ITrack;
  playedAt: Date;
  user: {
    username: string;
    id: string;
  };
}

const HistorySchema = new Schema<IHistory>({
  guildId: { type: String, required: true },
  track: {
    title: String,
    artist: String,
    album: String,
    durationMs: Number,
    coverUrl: String
  },
  playedAt: { type: Date, default: Date.now },
  user: {
    username: String,
    id: String
  }
});

export const PlaybackStateModel = mongoose.model<IPlaybackState>('PlaybackState', PlaybackStateSchema);
export const QueueModel = mongoose.model<IQueue>('Queue', QueueSchema);
export const PlaylistModel = mongoose.model<IPlaylist>('Playlist', PlaylistSchema);
export const HistoryModel = mongoose.model<IHistory>('History', HistorySchema);

export async function connectMongoDB(uri: string) {
  try {
    await mongoose.connect(uri);
    console.log("🍃 MongoDB connected successfully!");
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
  }
}
