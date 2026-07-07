import React, { useState, useEffect } from 'react';
import { Disc, MessageSquare, AlertCircle, RefreshCw, LogIn, Sparkles } from 'lucide-react';
import { PlaybackState, QueueItem, UserStats, Playlist, Track, HistoryItem } from './types';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import DiscordSim from './components/DiscordSim';
import StatsPanel from './components/StatsPanel';
import PlaylistManager from './components/PlaylistManager';
import AIAssistant from './components/AIAssistant';
import CodeExporter from './components/CodeExporter';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [playbackState, setPlaybackState] = useState<PlaybackState>({
    isPlaying: false,
    currentTrack: null,
    progressMs: 0,
    volume: 80,
    isShuffle: false,
    loopMode: 'off',
    activeChannelId: null,
    activeVoiceMembers: []
  });
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [user, setUser] = useState<{ username: string; avatarUrl: string } | null>({
    username: 'DiscordUser',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=60'
  });
  const [stats, setStats] = useState<UserStats | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loginUsername, setLoginUsername] = useState('');

  // 1. Establish Real-time Event Stream (SSE) with our Express full-stack backend
  useEffect(() => {
    let eventSource: EventSource | null = null;

    const connectSSE = () => {
      eventSource = new EventSource('/api/player/events');

      eventSource.onmessage = (event) => {
        try {
          const { type, data } = JSON.parse(event.data);
          
          if (type === 'INIT' || type === 'STATE_UPDATED' || type === 'PLAYER_STOPPED' || type === 'TRACK_CHANGED') {
            if (data.state) setPlaybackState(data.state);
            if (data.queue) setQueue(data.queue);
            setIsLoading(false);
          } else if (type === 'TICK') {
            setPlaybackState(prev => ({ ...prev, progressMs: data.progressMs }));
          }
        } catch (e) {
          console.error("Error parsing SSE payload", e);
        }
      };

      eventSource.onerror = (e) => {
        console.error("SSE connection lost. Reconnecting...");
        eventSource?.close();
        setTimeout(connectSSE, 3000);
      };
    };

    connectSSE();

    return () => {
      eventSource?.close();
    };
  }, []);

  // 2. Fetch initial static metrics (playlists, history, stats)
  const fetchMetadata = async () => {
    try {
      const statsRes = await fetch('/api/stats');
      const statsData = await statsRes.json();
      setStats(statsData);

      const histRes = await fetch('/api/history');
      const histData = await histRes.json();
      setHistory(histData);

      const plRes = await fetch('/api/playlists');
      const plData = await plRes.json();
      setPlaylists(plData);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchMetadata();
  }, [playbackState.currentTrack]);

  // 3. API playback controller triggers
  const handleControlAction = async (action: string, payload: any = {}) => {
    let endpoint = `/api/player/${action}`;
    let method = 'POST';

    // Route actions appropriately
    if (action === 'queueAdd') {
      endpoint = '/api/player/queue/add';
    } else if (action === 'queueRemove') {
      endpoint = '/api/player/queue/remove';
    } else if (action === 'queueReorder') {
      endpoint = '/api/player/queue/reorder';
    }

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      
      // Update state immediately for snap-responsive controls
      if (action === 'queueAdd' || action === 'queueRemove' || action === 'queueReorder') {
        if (data.queue) setQueue(data.queue);
        if (data.state) setPlaybackState(data.state);
      } else {
        setPlaybackState(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 4. Track Spotify Search API proxy
  const handleSearchTracks = async (query: string): Promise<Track[]> => {
    try {
      const res = await fetch(`/api/spotify/search?query=${encodeURIComponent(query)}`);
      return await res.json();
    } catch (e) {
      console.error(e);
      return [];
    }
  };

  // 5. Discord Auth Login Simulated Callback
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername || 'DiscordUser',
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=60'
        })
      });
      const data = await res.json();
      setUser(data);
      fetchMetadata();
    } catch (e) {
      console.error(e);
    }
  };

  if (!user) {
    return (
      <div id="auth-gate-container" className="min-h-screen bg-[#07090e] flex flex-col justify-center items-center p-6 text-gray-100 font-sans selection:bg-indigo-500 selection:text-white">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-600/5 rounded-full blur-3xl"></div>

        <div id="auth-box" className="w-full max-w-md bg-[#0a0d14] border border-[#1e293b] p-8 rounded-3xl shadow-2xl relative overflow-hidden text-center space-y-6">
          <div className="p-4 bg-indigo-600 rounded-2xl w-16 h-16 mx-auto shadow-lg shadow-indigo-500/10 flex items-center justify-center animate-spin-slow">
            <Disc size={32} className="text-white" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Login with Discord</h1>
            <p className="text-sm text-gray-400">Connect your account to access the server music dashboard.</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4 text-left">
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-gray-400 uppercase">Your Discord Username</label>
              <input
                id="login-username-input"
                type="text"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="Enter username (e.g. MelodySeeker)"
                className="w-full bg-[#07090e] border border-[#1e293b] focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm text-white px-4 py-3 rounded-xl outline-none placeholder:text-gray-500"
              />
            </div>

            <button
              id="login-submit-btn"
              type="submit"
              className="w-full bg-[#5865F2] hover:bg-[#4752C4] text-white py-3 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 cursor-pointer"
            >
              <LogIn size={16} /> Connect with Discord
            </button>
          </form>

          <div className="border-t border-[#1e293b]/60 pt-4 flex items-center justify-center gap-2 text-[10px] text-gray-500 font-mono">
            <Sparkles size={12} className="text-indigo-400" />
            <span>Secure integration sandbox enabled</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="main-app-container" className="h-screen w-screen bg-[#07090e] flex overflow-hidden font-sans text-gray-300">
      
      {/* 1. SIDEBAR NAVIGATION CONTROLS */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        user={user}
        onLogout={() => setUser(null)}
        onLoginClick={() => setUser(null)}
      />

      {/* 2. CHOSEN TAB VIEW RENDER */}
      <div id="main-content-pane" className="flex-1 h-full flex flex-col overflow-hidden">
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4 bg-[#0f1420]">
            <RefreshCw size={36} className="animate-spin text-indigo-400" />
            <p className="text-xs text-gray-400 font-mono uppercase tracking-widest">establishing real-time audio sync socket...</p>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <Dashboard 
                playbackState={playbackState} 
                queue={queue} 
                onControlAction={handleControlAction}
                onSearch={handleSearchTracks}
              />
            )}
            
            {activeTab === 'discord-sim' && (
              <DiscordSim 
                playbackState={playbackState} 
                queue={queue} 
                onControlAction={handleControlAction}
              />
            )}

            {activeTab === 'stats' && stats && (
              <StatsPanel 
                stats={stats} 
                history={history}
                onControlAction={handleControlAction}
              />
            )}

            {activeTab === 'playlists' && (
              <PlaylistManager 
                playlists={playlists}
                onControlAction={handleControlAction}
                onRefreshState={fetchMetadata}
              />
            )}

            {activeTab === 'ai-dj' && (
              <AIAssistant 
                playbackState={playbackState} 
                queue={queue} 
                onControlAction={handleControlAction}
              />
            )}

            {activeTab === 'code-exporter' && (
              <CodeExporter />
            )}
          </>
        )}
      </div>

    </div>
  );
}
