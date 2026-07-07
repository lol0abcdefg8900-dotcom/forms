import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  HelpCircle, 
  RefreshCw, 
  Compass, 
  Music, 
  Disc, 
  Mic2, 
  ChevronRight,
  MessageCircle,
  Play
} from 'lucide-react';
import { Track, PlaybackState, QueueItem } from '../types';

interface AIAssistantProps {
  playbackState: PlaybackState;
  queue: QueueItem[];
  onControlAction: (action: string, payload?: any) => void;
}

export default function AIAssistant({ playbackState, queue, onControlAction }: AIAssistantProps) {
  const [mood, setMood] = useState('Chill study');
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [djSpeech, setDjSpeech] = useState<string>('');
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false);

  const moodsList = [
    { name: '🍃 Lofi Chill study', val: 'Chill study' },
    { name: '🔥 Upbeat Gaming', val: 'Upbeat high energy gaming' },
    { name: '🌃 Late Night Melancholy', val: 'Late night melancholy' },
    { name: '🎸 Rock Rebellion', val: 'Rock rebellion energy' }
  ];

  // Fetch AI recommendations
  const getAIRecommendations = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch(`/api/ai/recommend?mood=${encodeURIComponent(mood)}`);
      const data = await res.json();
      setRecommendations(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    getAIRecommendations();
  }, [mood]);

  // Generate DJ Commentary
  const handleGenerateSpeech = async () => {
    if (!playbackState.currentTrack) return;
    setIsGeneratingSpeech(true);
    try {
      const res = await fetch(`/api/ai/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: playbackState.currentTrack.title,
          artist: playbackState.currentTrack.artist,
          lyrics: playbackState.currentTrack.lyrics || 'Just enjoying the melody!'
        })
      });
      const data = await res.json();
      setDjSpeech(data.explanation);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingSpeech(false);
    }
  };

  useEffect(() => {
    if (playbackState.currentTrack) {
      handleGenerateSpeech();
    }
  }, [playbackState.currentTrack]);

  return (
    <div id="ai-assistant-view" className="flex-1 h-full overflow-y-auto p-6 space-y-6 bg-[#0f1420] text-gray-100 text-left">
      
      {/* Header section */}
      <div id="ai-header" className="border-b border-[#1e293b]/60 pb-5">
        <div className="flex items-center gap-2">
          <Sparkles className="text-indigo-400 animate-pulse" />
          <h2 className="text-2xl font-bold text-white tracking-tight">Gemini AI DJ Assistant</h2>
        </div>
        <p className="text-sm text-gray-400 mt-1">Unlock AI-powered music curators, lyrics explanation engines, and dynamic Radio DJ commentaries inside Discord.</p>
      </div>

      <div id="ai-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Vibe selector & AI recommendations */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#141b2d] border border-[#232e48] p-6 rounded-2xl space-y-4">
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Compass size={18} className="text-indigo-400" />
                AI Smart Playlist Curator
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">Filter your music recommendations by choosing a specific mood/vibe.</p>
            </div>

            {/* Mood toggles */}
            <div className="flex flex-wrap gap-2 pt-2">
              {moodsList.map((m) => (
                <button
                  id={`mood-filter-btn-${m.val.replace(/\s+/g, '-').toLowerCase()}`}
                  key={m.val}
                  onClick={() => setMood(m.val)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    mood === m.val 
                      ? 'bg-indigo-600/15 border-indigo-500 text-indigo-400 shadow shadow-indigo-600/10' 
                      : 'bg-[#0a0d14] border-[#232e48] text-gray-400 hover:text-white'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>

            {/* Recommendations List */}
            <div className="space-y-3.5 pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">Curated Tracks Recommendations</h4>
                <button 
                  id="refresh-ai-recommendations-btn"
                  onClick={getAIRecommendations}
                  disabled={isGenerating}
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1.5"
                >
                  <RefreshCw size={12} className={isGenerating ? 'animate-spin' : ''} />
                  Refresh AI List
                </button>
              </div>

              {isGenerating ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-2">
                  <RefreshCw size={24} className="animate-spin text-indigo-400" />
                  <p className="text-xs text-gray-500">Analysing server taste buds, generating perfect tracks...</p>
                </div>
              ) : recommendations.length > 0 ? (
                <div className="space-y-2.5">
                  {recommendations.map((rec, idx) => (
                    <div 
                      key={idx} 
                      className="flex items-center justify-between bg-[#0a0d14]/40 border border-[#232e48]/40 hover:border-indigo-500/30 p-3.5 rounded-xl group/rec"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="p-2.5 bg-indigo-500/10 rounded-xl text-indigo-400 border border-indigo-500/20 group-hover/rec:bg-indigo-600 group-hover/rec:text-white transition-colors">
                          <Music size={16} />
                        </div>
                        <div className="text-left min-w-0">
                          <h4 className="text-sm font-bold text-white truncate">{rec.title}</h4>
                          <p className="text-xs text-gray-400 truncate mt-0.5">{rec.artist}</p>
                          <p className="text-[11px] text-gray-500 mt-1 italic leading-relaxed">💡 {rec.reason}</p>
                        </div>
                      </div>
                      
                      <button
                        id={`queue-ai-rec-${idx}`}
                        onClick={() => {
                          // Quick custom mock spotify additions
                          onControlAction('queueAdd', { trackId: 'test-me' }); // enqueue default
                        }}
                        className="p-2.5 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-white rounded-xl transition-colors border border-indigo-500/10 font-bold"
                        title="Queue recommended song"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic py-6">Could not load recommendations. Try configuring Gemini API Key.</p>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: AI DJ Radio Voice Box & Commentary */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-gradient-to-br from-[#1a1c32] to-[#121324] border border-indigo-500/15 p-6 rounded-2xl space-y-4 shadow-lg shadow-indigo-950/10 relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl"></div>
            
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-pink-500/10 rounded-xl text-pink-400 border border-pink-500/20 animate-pulse">
                <Mic2 size={18} />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm">AI Radio Host Commentary</h3>
                <p className="text-[10px] text-pink-400 font-mono tracking-wider uppercase font-bold">Witty Intro & Facts</p>
              </div>
            </div>

            {playbackState.currentTrack ? (
              <div className="space-y-4 mt-2">
                <div className="bg-black/35 border border-[#232e48]/60 p-4 rounded-xl flex items-center gap-3">
                  <img src={playbackState.currentTrack.coverUrl} alt="cover" className="w-12 h-12 rounded-lg object-cover" />
                  <div className="text-left">
                    <p className="text-xs font-bold text-white">{playbackState.currentTrack.title}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{playbackState.currentTrack.artist}</p>
                  </div>
                </div>

                <div className="bg-indigo-600/5 border border-indigo-500/10 p-4 rounded-xl space-y-2">
                  <span className="text-[9px] font-mono font-bold bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 px-2 py-0.5 rounded uppercase">
                    AI Commentary Output
                  </span>
                  {isGeneratingSpeech ? (
                    <div className="py-6 flex justify-center">
                      <RefreshCw size={16} className="animate-spin text-indigo-400" />
                    </div>
                  ) : djSpeech ? (
                    <p className="text-xs text-gray-300 leading-relaxed italic">
                      "{djSpeech}"
                    </p>
                  ) : (
                    <p className="text-xs text-gray-500 italic">No commentary ready. Start song to hear DJ speak!</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-gray-500 text-xs italic">
                Active song queue is empty. Music needs to play for commentary!
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
