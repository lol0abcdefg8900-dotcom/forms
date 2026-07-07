export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  coverUrl: string;
  lyrics?: string;
  lyricsSync?: LyricsLine[];
}

export interface LyricsLine {
  timeMs: number;
  text: string;
}

export interface QueueItem {
  id: string;
  track: Track;
  requestedBy: {
    username: string;
    avatarUrl: string;
    id: string;
  };
  addedAt: number;
}

export interface PlaybackState {
  isPlaying: boolean;
  currentTrack: Track | null;
  progressMs: number;
  volume: number;
  isShuffle: boolean;
  loopMode: 'off' | 'queue' | 'track';
  activeChannelId: string | null;
  activeVoiceMembers: { username: string; avatarUrl: string }[];
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  isPublic: boolean;
  createdBy: string; // username
  tracks: Track[];
  subscribersCount: number;
  isSubscribed?: boolean;
}

export interface HistoryItem {
  id: string;
  track: Track;
  playedAt: number;
  listenedDurationMs: number;
  user: {
    username: string;
    avatarUrl: string;
  };
}

export interface UserStats {
  username: string;
  avatarUrl: string;
  totalSongsListened: number;
  totalListeningTimeMin: number;
  topGenres: { name: string; count: number }[];
  topArtists: { name: string; count: number; coverUrl: string }[];
  listeningHistoryDays: { date: string; minutes: number }[];
}

export interface DiscordMessage {
  id: string;
  username: string;
  avatarUrl: string;
  content: string;
  timestamp: string;
  isBot?: boolean;
  embed?: {
    title: string;
    description: string;
    color: string;
    thumbnail?: string;
    fields?: { name: string; value: string; inline?: boolean }[];
    footer?: string;
    image?: string;
  };
  components?: {
    type: 'buttons' | 'select';
    items: { label: string; value: string; style: 'primary' | 'secondary' | 'danger' | 'success'; icon?: string }[];
  }[];
}
