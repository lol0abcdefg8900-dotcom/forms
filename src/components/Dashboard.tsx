import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  Shuffle, 
  Repeat, 
  Volume2, 
  Search, 
  Plus, 
  Trash2, 
  Sliders, 
  Radio, 
  Mic2,
  Sparkles,
  RefreshCw,
  HelpCircle
} from 'lucide-react';
import { Track, PlaybackState, QueueItem } from '../types';

interface DashboardProps {
  playbackState: PlaybackState;
  queue: QueueItem[];
  onControlAction: (action: string, payload?: any) => void;
  onSearch: (query: string) => Promise<Track[]>;
}

export default function Dashboard({ playbackState, queue, onControlAction, onSearch }: DashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [lyricsExplanation, setLyricsExplanation] = useState<string | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const lyricsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll lyrics active line
  useEffect(() => {
    const activeLine = document.querySelector('.lyrics-line-active');
    if (activeLine) {
      activeLine.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [playbackState.progressMs, playbackState.currentTrack]);

  // Execute Search
  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await onSearch(searchQuery);
      setSearchResults(results);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSearching(false);
    }
  };

  // Trigger Gemini explain lyrics
  const handleExplainLyrics = async () => {
    if (!playbackState.currentTrack) return;
    setIsExplaining(true);
    setLyricsExplanation(null);
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: playbackState.currentTrack.title,
          artist: playbackState.currentTrack.artist,
          lyrics: playbackState.currentTrack.lyrics
        })
      });
      const data = await res.json();
      setLyricsExplanation(data.explanation);
    } catch (e) {
      setLyricsExplanation("Could not load AI lyrics explanation. Try again later.");
    } finally {
      setIsExplaining(false);
    }
  };

  const currentTrack = playbackState.currentTrack;
  const progressPercent = currentTrack 
    ? (playbackState.progressMs / currentTrack.durationMs) * 100 
    : 0;

  // Format Milliseconds to MM:SS
  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  return (
    <div id="dashboard-view" className="flex-1 h-full overflow-y-auto p-6 space-y-6 bg-[#0f1420] text-gray-100">
      
      {/* Header Stat Board */}
      <div id="dashboard-header-stats" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#1e293b]/60 pb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            Dashboard Control <span className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-mono font-medium">Synced</span>
          </h2>
          <p className="text-sm text-gray-400 mt-1">Manage, reorder, play, and synchronize lyrics in real-time across your Discord server.</p>
        </div>
        
        {/* EQ status bar */}
        <div className="flex items-center gap-4 bg-[#141b2d] border border-[#232e48] px-4 py-2.5 rounded-xl">
          <div className="flex items-end gap-0.5 h-4 w-6">
            <span className={`w-1 bg-indigo-500 rounded-full ${playbackState.isPlaying ? 'animate-bounce-custom-1' : 'h-1'}`}></span>
            <span className={`w-1 bg-violet-500 rounded-full ${playbackState.isPlaying ? 'animate-bounce-custom-2' : 'h-2'}`}></span>
            <span className={`w-1 bg-purple-500 rounded-full ${playbackState.isPlaying ? 'animate-bounce-custom-3' : 'h-0.5'}`}></span>
            <span className={`w-1 bg-pink-500 rounded-full ${playbackState.isPlaying ? 'animate-bounce-custom-4' : 'h-1.5'}`}></span>
          </div>
          <div className="text-left">
            <p className="text-[10px] text-gray-400 font-mono leading-none">STREAM STATUS</p>
            <p className="text-xs font-semibold text-white mt-0.5">
              {playbackState.isPlaying ? 'Active Playing' : 'Paused / Idle'}
            </p>
          </div>
        </div>
      </div>

      <div id="dashboard-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: ACTIVE PLAYER & SEARCH (8/12 cols) */}
        <div id="dashboard-left" className="lg:col-span-7 space-y-6">
          
          {/* Main Visual Player Controls */}
          <div id="active-player-card" className="bg-gradient-to-br from-[#181f33] to-[#121827] border border-[#232e48] rounded-2xl p-6 shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl -z-10"></div>
            
            {currentTrack ? (
              <div id="player-active-view" className="space-y-6">
                <div className="flex items-center gap-5">
                  <div className="relative group/cover">
                    <img 
                      id="current-track-cover"
                      src={currentTrack.coverUrl} 
                      alt={currentTrack.title} 
                      className="w-24 h-24 rounded-xl object-cover shadow-lg shadow-black/40 ring-1 ring-[#3b4b72]"
                    />
                    <div className="absolute inset-0 bg-black/40 rounded-xl opacity-0 group-hover/cover:opacity-100 flex items-center justify-center transition-opacity">
                      <Mic2 size={24} className="text-indigo-400 animate-pulse" />
                    </div>
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <span className="text-[10px] bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-mono font-medium uppercase tracking-wider">
                      Now Spinning
                    </span>
                    <h3 className="text-xl font-bold text-white mt-2 truncate tracking-tight">{currentTrack.title}</h3>
                    <p className="text-sm text-gray-400 mt-1 font-medium truncate">{currentTrack.artist}</p>
                    <p className="text-xs text-gray-500 mt-1 font-mono italic">Album: {currentTrack.album}</p>
                  </div>
                </div>

                {/* Progress bar */}
                <div id="player-progress" className="space-y-1.5">
                  <div className="w-full h-1.5 bg-[#0a0d14] rounded-full overflow-hidden cursor-pointer relative"
                       onClick={(e) => {
                         const rect = e.currentTarget.getBoundingClientRect();
                         const clickX = e.clientX - rect.left;
                         const width = rect.width;
                         const clickPercent = clickX / width;
                         onControlAction('seek', { progressMs: Math.floor(clickPercent * currentTrack.durationMs) });
                       }}
                  >
                    <div 
                      id="progress-bar-fill"
                      className="h-full bg-gradient-to-r from-indigo-500 to-pink-500 rounded-full transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-xs text-gray-400 font-mono">
                    <span>{formatTime(playbackState.progressMs)}</span>
                    <span>{formatTime(currentTrack.durationMs)}</span>
                  </div>
                </div>

                {/* Controller Row */}
                <div id="player-buttons" className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {/* Shuffle */}
                    <button 
                      id="shuffle-toggle-btn"
                      onClick={() => onControlAction('shuffle')}
                      className={`p-2.5 rounded-xl transition-colors ${
                        playbackState.isShuffle 
                          ? 'bg-indigo-600/15 border border-indigo-500/30 text-indigo-400' 
                          : 'text-gray-400 hover:bg-[#202942]'
                      }`}
                      title="Shuffle Queue"
                    >
                      <Shuffle size={16} />
                    </button>
                    {/* Loop */}
                    <button 
                      id="loop-toggle-btn"
                      onClick={() => onControlAction('loop')}
                      className={`p-2.5 rounded-xl transition-colors flex items-center gap-1 ${
                        playbackState.loopMode !== 'off' 
                          ? 'bg-purple-600/15 border border-purple-500/30 text-purple-400' 
                          : 'text-gray-400 hover:bg-[#202942]'
                      }`}
                      title={`Loop Mode: ${playbackState.loopMode}`}
                    >
                      <Repeat size={16} />
                      {playbackState.loopMode !== 'off' && (
                        <span className="text-[9px] font-mono font-bold uppercase">{playbackState.loopMode}</span>
                      )}
                    </button>
                  </div>

                  {/* Play Pause Skip */}
                  <div className="flex items-center gap-3">
                    <button 
                      id="play-pause-toggle-btn"
                      onClick={() => onControlAction(playbackState.isPlaying ? 'pause' : 'play')}
                      className="p-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full transition-all shadow-lg shadow-indigo-600/20 hover:scale-105 active:scale-95"
                    >
                      {playbackState.isPlaying ? <Pause size={20} /> : <Play size={20} />}
                    </button>
                    <button 
                      id="skip-track-btn"
                      onClick={() => onControlAction('skip')}
                      className="p-3 bg-[#1e273f] hover:bg-[#283454] border border-[#2d3a5a] text-white rounded-full transition-all active:scale-95"
                      title="Skip Track"
                    >
                      <SkipForward size={16} />
                    </button>
                  </div>

                  {/* Volume Control */}
                  <div className="flex items-center gap-2.5">
                    <Volume2 size={16} className="text-gray-400" />
                    <input 
                      id="volume-slider-input"
                      type="range" 
                      min="0" 
                      max="100" 
                      value={playbackState.volume}
                      onChange={(e) => onControlAction('volume', { volume: parseInt(e.target.value) })}
                      className="w-20 accent-indigo-500 bg-[#0a0d14] h-1 rounded-lg cursor-pointer"
                    />
                    <span className="text-xs font-mono text-gray-400 w-8 text-right">{playbackState.volume}%</span>
                  </div>
                </div>
              </div>
            ) : (
              <div id="player-idle-view" className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                <div className="p-4 bg-[#1d263b] rounded-full border border-[#2d3a5a] text-gray-400 animate-pulse">
                  <Radio size={40} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-white">Player is Offline</h3>
                  <p className="text-sm text-gray-400 max-w-sm mt-1">The bot isn't currently playing in any voice channel. Add a song below to activate player!</p>
                </div>
                <button
                  id="start-demo-track-btn"
                  onClick={() => onControlAction('queueAdd', { trackId: 'blinding-lights' })}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs py-2 px-4 rounded-xl transition-all shadow-md shadow-indigo-600/10"
                >
                  ▶️ Spin Default Track
                </button>
              </div>
            )}
          </div>

          {/* Spotify Search Integration Card */}
          <div id="search-tracks-card" className="bg-[#141b2d] border border-[#232e48] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-left">
                <h3 className="font-bold text-white flex items-center gap-2">
                  <Search size={18} className="text-indigo-400" />
                  Spotify Real-time Search
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Lookup tracks dynamically from Spotify music catalog.</p>
              </div>
              <span className="text-[10px] bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-0.5 rounded-full font-mono font-medium">
                Connected
              </span>
            </div>

            <form onSubmit={handleSearchSubmit} className="flex gap-2.5">
              <div className="flex-1 relative">
                <input 
                  id="spotify-query-input"
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type song title, artist name, or paste Spotify URL..."
                  className="w-full bg-[#0a0d14] border border-[#232e48] focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm text-white pl-4 pr-10 py-2.5 rounded-xl outline-none placeholder:text-gray-500"
                />
                <button type="submit" className="absolute right-3 top-3 text-gray-400 hover:text-white">
                  <Search size={16} />
                </button>
              </div>
              <button 
                id="search-query-submit-btn"
                type="submit"
                disabled={isSearching}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-5 rounded-xl font-medium transition-colors cursor-pointer flex items-center gap-1.5"
              >
                {isSearching ? <RefreshCw size={14} className="animate-spin" /> : 'Search'}
              </button>
            </form>

            {/* Results */}
            {searchResults.length > 0 && (
              <div id="search-results-list" className="space-y-2 mt-4 max-h-60 overflow-y-auto divide-y divide-[#1e293b]/40">
                {searchResults.map((track) => (
                  <div key={track.id} className="flex items-center justify-between py-2.5 first:pt-0">
                    <div className="flex items-center gap-3">
                      <img src={track.coverUrl} alt={track.title} className="w-10 h-10 rounded-lg object-cover" />
                      <div className="text-left">
                        <p className="text-sm font-semibold text-white">{track.title}</p>
                        <p className="text-xs text-gray-400">{track.artist}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        id={`play-result-${track.id}`}
                        onClick={() => {
                          onControlAction('queueAdd', { trackId: track.id });
                          setSearchResults([]);
                          setSearchQuery('');
                        }}
                        className="p-1.5 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-white border border-indigo-500/20 rounded-lg transition-colors text-xs font-semibold"
                        title="Play Song Now"
                      >
                        Play
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: QUEUE & LYRICS (5/12 cols) */}
        <div id="dashboard-right" className="lg:col-span-5 space-y-6">
          
          {/* Real-time Synced Lyrics Card */}
          <div id="lyrics-sync-card" className="bg-[#141b2d] border border-[#232e48] rounded-2xl p-6 flex flex-col h-[320px]">
            <div className="flex items-center justify-between border-b border-[#1e293b]/60 pb-3 mb-4">
              <div className="flex items-center gap-2 text-left">
                <Mic2 size={16} className="text-pink-400 animate-pulse" />
                <h3 className="font-bold text-white text-sm">Synced Karaoke Lyrics</h3>
              </div>
              {currentTrack && (
                <button
                  id="explain-lyrics-assistant-btn"
                  onClick={handleExplainLyrics}
                  disabled={isExplaining}
                  className="flex items-center gap-1.5 text-[11px] bg-pink-500/10 text-pink-400 hover:bg-pink-500/20 border border-pink-500/20 px-2.5 py-1 rounded-lg transition-colors font-semibold"
                >
                  <Sparkles size={12} />
                  {isExplaining ? 'Analysing...' : 'Explain Meanings'}
                </button>
              )}
            </div>

            {/* Lyrics content box */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-center select-none scrollbar-thin">
              {currentTrack && currentTrack.lyricsSync ? (
                currentTrack.lyricsSync.map((line, idx) => {
                  // Determine if line is active
                  let isActive = false;
                  const nextLine = currentTrack.lyricsSync?.[idx + 1];
                  const currentProg = playbackState.progressMs;
                  
                  if (currentProg >= line.timeMs && (!nextLine || currentProg < nextLine.timeMs)) {
                    isActive = true;
                  }

                  return (
                    <p
                      key={idx}
                      className={`text-sm py-1 font-medium transition-all duration-300 rounded-lg px-2 ${
                        isActive 
                          ? 'lyrics-line-active text-white text-base scale-105 bg-indigo-600/10 border-l-2 border-indigo-500 font-semibold shadow-inner' 
                          : 'text-gray-500 scale-95'
                      }`}
                    >
                      {line.text}
                    </p>
                  );
                })
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500 text-xs italic">
                  lyrics offline. play a track to start lyrics translation tracker.
                </div>
              )}
            </div>
          </div>

          {/* AI lyrics explanation result (shown overlays) */}
          {lyricsExplanation && (
            <div id="lyrics-explain-overlay" className="bg-[#1c1c2e] border border-pink-500/20 p-4 rounded-xl text-left relative animate-fade-in">
              <button 
                id="close-lyrics-explain-btn"
                onClick={() => setLyricsExplanation(null)}
                className="absolute top-2.5 right-2.5 text-xs text-gray-400 hover:text-white bg-black/20 p-1.5 rounded-md"
              >
                ✕ Close
              </button>
              <h4 className="text-xs font-bold text-pink-400 uppercase tracking-wider flex items-center gap-1">
                <Sparkles size={12} /> Lyrics Translation & Meanings (AI DJ)
              </h4>
              <p className="text-xs text-gray-300 mt-2 leading-relaxed whitespace-pre-line">{lyricsExplanation}</p>
            </div>
          )}

          {/* Active Queue list */}
          <div id="active-queue-card" className="bg-[#141b2d] border border-[#232e48] rounded-2xl p-6 flex flex-col max-h-[300px]">
            <div className="flex items-center justify-between border-b border-[#1e293b]/60 pb-3 mb-4">
              <div className="text-left">
                <h3 className="font-bold text-white text-sm">Upcoming Music Queue</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Up next list. Drag to reorder queue list items.</p>
              </div>
              <span className="text-xs bg-[#1e273f] border border-[#232e48] px-2.5 py-1 rounded-lg text-gray-300 font-mono">
                {queue.length} Tracks
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {queue.length > 0 ? (
                queue.map((item, index) => (
                  <div 
                    key={item.id} 
                    className="flex items-center justify-between bg-[#1b233a]/60 border border-[#232e48]/40 px-3 py-2 rounded-xl text-left group hover:border-[#303f63]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono text-gray-500 font-bold">{index + 1}</span>
                      <img src={item.track.coverUrl} alt={item.track.title} className="w-8 h-8 rounded-lg object-cover" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{item.track.title}</p>
                        <p className="text-[10px] text-gray-400 truncate">{item.track.artist}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        id={`remove-queue-item-${item.id}`}
                        onClick={() => onControlAction('queueRemove', { queueItemId: item.id })}
                        className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        title="Remove from Queue"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-6">
                  <p className="text-xs text-gray-500 italic">No songs queued up next</p>
                  <p className="text-[10px] text-gray-600 mt-1">Search songs above and click add to queue!</p>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
