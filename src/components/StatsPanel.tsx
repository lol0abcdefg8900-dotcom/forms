import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  CartesianGrid 
} from 'recharts';
import { 
  Clock, 
  Headphones, 
  Disc, 
  History, 
  Play, 
  TrendingUp,
  User,
  Heart
} from 'lucide-react';
import { HistoryItem, UserStats, Track } from '../types';

interface StatsPanelProps {
  stats: UserStats;
  history: HistoryItem[];
  onControlAction: (action: string, payload?: any) => void;
}

export default function StatsPanel({ stats, history, onControlAction }: StatsPanelProps) {
  const [historyList, setHistoryList] = useState<HistoryItem[]>(history);

  // Poll history changes
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch('/api/history');
        const data = await res.json();
        setHistoryList(data);
      } catch (e) {
        console.error(e);
      }
    };
    fetchHistory();
    const interval = setInterval(fetchHistory, 3000);
    return () => clearInterval(interval);
  }, []);

  // FormatPlayedAt timestamp helper
  const formatPlayedAt = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) + ' - ' + date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div id="stats-view-container" className="flex-1 h-full overflow-y-auto p-6 space-y-6 bg-[#0f1420] text-gray-100">
      
      {/* View Header */}
      <div id="stats-header" className="text-left border-b border-[#1e293b]/60 pb-5">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <History className="text-indigo-400" />
          Individual Listener Profile & History
        </h2>
        <p className="text-sm text-gray-400 mt-1">Review your listening statistics, historical logs, and enjoy 1-click replay of previously spun songs.</p>
      </div>

      {/* Stats Summary Cards */}
      <div id="stats-cards-grid" className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-[#141b2d] border border-[#232e48] p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl">
            <Headphones size={22} />
          </div>
          <div className="text-left">
            <p className="text-[10px] text-gray-400 font-mono font-bold uppercase">Total Listened</p>
            <h3 className="text-2xl font-bold text-white mt-1">{stats.totalSongsListened} Tracks</h3>
          </div>
        </div>

        <div className="bg-[#141b2d] border border-[#232e48] p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-violet-500/10 text-violet-400 border border-violet-500/20 rounded-xl">
            <Clock size={22} />
          </div>
          <div className="text-left">
            <p className="text-[10px] text-gray-400 font-mono font-bold uppercase">Time Listened</p>
            <h3 className="text-2xl font-bold text-white mt-1">{stats.totalListeningTimeMin} mins</h3>
          </div>
        </div>

        <div className="bg-[#141b2d] border border-[#232e48] p-5 rounded-2xl flex items-center gap-4 col-span-1 md:col-span-2">
          <div className="p-3 bg-pink-500/10 text-pink-400 border border-pink-500/20 rounded-xl">
            <Heart size={22} className="animate-pulse" />
          </div>
          <div className="text-left">
            <p className="text-[10px] text-gray-400 font-mono font-bold uppercase">Top Genre</p>
            <h3 className="text-lg font-bold text-white mt-1">Pop & Synthwave</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Capturing 62% of your listening history</p>
          </div>
        </div>

      </div>

      {/* Charts Grid */}
      <div id="stats-charts-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Weekly Minutes Played (Line Chart) */}
        <div className="bg-[#141b2d] border border-[#232e48] p-6 rounded-2xl lg:col-span-8 flex flex-col justify-between">
          <div className="text-left mb-6">
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <TrendingUp size={18} className="text-emerald-400" />
              Weekly Listening Trends
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">Total minutes spent listening per day over the past week.</p>
          </div>
          
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.listeningHistoryDays}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', borderRadius: '12px' }}
                  labelClassName="text-white text-xs font-bold font-mono"
                  itemStyle={{ color: '#818cf8', fontSize: '12px' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="minutes" 
                  stroke="#6366f1" 
                  strokeWidth={3} 
                  dot={{ r: 4, strokeWidth: 1 }}
                  activeDot={{ r: 6 }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top 3 Artists (Visual Progression list) */}
        <div className="bg-[#141b2d] border border-[#232e48] p-6 rounded-2xl lg:col-span-4 space-y-4 text-left">
          <div>
            <h3 className="font-bold text-white text-base flex items-center gap-1.5">
              <Disc size={18} className="text-indigo-400" />
              My Top Artists
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">Your most requested and played artists list.</p>
          </div>

          <div className="space-y-4 mt-4">
            {stats.topArtists.map((artist, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img src={artist.coverUrl} alt={artist.name} className="w-8 h-8 rounded-lg object-cover ring-1 ring-white/10" />
                    <span className="text-xs font-bold text-white">{artist.name}</span>
                  </div>
                  <span className="text-xs font-mono text-indigo-400 font-bold">{artist.count} spins</span>
                </div>
                <div className="w-full bg-[#0a0d14] h-2 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-pink-500 rounded-full"
                    style={{ width: `${(artist.count / stats.topArtists[0].count) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* History logs card */}
      <div id="listening-history-logs" className="bg-[#141b2d] border border-[#232e48] p-6 rounded-2xl text-left">
        <div className="flex items-center justify-between border-b border-[#1e293b]/60 pb-3 mb-4">
          <div>
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <History size={18} className="text-gray-400" />
              Listening History Logs
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">Trace your auditory steps. Click Replay to queue back immediately.</p>
          </div>
          <span className="text-xs text-gray-400 font-mono">Showing last {historyList.length} spins</span>
        </div>

        <div className="divide-y divide-[#1e293b]/40 max-h-80 overflow-y-auto pr-1 space-y-1.5">
          {historyList.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-2.5 first:pt-0 group">
              <div className="flex items-center gap-4">
                <img src={item.track.coverUrl} alt={item.track.title} className="w-10 h-10 rounded-xl object-cover ring-1 ring-white/10" />
                <div>
                  <h4 className="text-sm font-semibold text-white tracking-tight">{item.track.title}</h4>
                  <p className="text-xs text-gray-400">{item.track.artist}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right hidden sm:block">
                  <p className="text-xs text-gray-400 font-mono">{formatPlayedAt(item.playedAt)}</p>
                  <p className="text-[10px] text-gray-500 font-mono mt-0.5">Requested by @{item.user.username}</p>
                </div>
                <button
                  id={`replay-history-${item.id}`}
                  onClick={() => onControlAction('queueAdd', { trackId: item.track.id })}
                  className="p-2 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-white border border-indigo-500/20 rounded-xl transition-all"
                  title="Replay Song"
                >
                  <Play size={13} fill="currentColor" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
