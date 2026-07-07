import React, { useState, useEffect, useRef } from 'react';
import { 
  Hash, 
  MessageSquare, 
  Volume2, 
  Send, 
  User, 
  Settings, 
  Bot, 
  CheckCircle,
  HelpCircle,
  ShieldCheck,
  Disc,
  Play,
  Pause,
  Shuffle,
  VolumeX,
  Volume1,
  ChevronDown
} from 'lucide-react';
import { DiscordMessage, PlaybackState, QueueItem } from '../types';

interface DiscordSimProps {
  playbackState: PlaybackState;
  queue: QueueItem[];
  onControlAction: (action: string, payload?: any) => void;
}

export default function DiscordSim({ playbackState, queue, onControlAction }: DiscordSimProps) {
  const [activeChannel, setActiveChannel] = useState('music-chat');
  const [messages, setMessages] = useState<DiscordMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Fetch messages when active channel changes
  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/discord/messages/${activeChannel}`);
      const data = await res.json();
      setMessages(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 2500); // Poll messages
    return () => clearInterval(interval);
  }, [activeChannel]);

  // Scroll Chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Send Discord message or run commands
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const body = {
      content: inputText,
      username: 'DiscordUser'
    };

    setInputText('');

    try {
      // Optimistically append local message
      const res = await fetch(`/api/discord/messages/${activeChannel}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      setMessages(prev => [...prev, data]);
    } catch (e) {
      console.error(e);
    }
  };

  // Click reaction button in interactive covers
  const handleButtonClick = async (value: string) => {
    try {
      await fetch('/api/discord/click-button', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value, username: 'DiscordUser' })
      });
      fetchMessages();
    } catch (e) {
      console.error(e);
    }
  };

  // Members list in the mock Discord Voice / Server
  const voiceMembers = [
    { name: 'DiscordUser', status: 'Online', isVoiceConnected: true, avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop' },
    { name: 'MelodySeeker', status: 'Listening', isVoiceConnected: true, avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop' },
    { name: 'MutedGuitar', status: 'Gaming', isVoiceConnected: true, avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop' },
    { name: 'AI DJ Assistant', status: 'Witty Commentary', isBot: true, avatar: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=100&auto=format&fit=crop' }
  ];

  return (
    <div id="discord-sim-container" className="flex-1 h-full flex bg-[#36393f] text-[#dcddde] select-none">
      
      {/* 1. DISCORD CHANNELS SIDEBAR RAIL */}
      <div id="discord-channels-rail" className="w-60 bg-[#2f3136] flex flex-col justify-between border-r border-[#202225]">
        <div>
          {/* Guild Header */}
          <div id="discord-guild-header" className="h-12 border-b border-[#202225] flex items-center justify-between px-4 hover:bg-[#34373c] cursor-pointer">
            <span className="font-bold text-white text-sm truncate flex items-center gap-1.5">
              <ShieldCheck size={16} className="text-indigo-400" />
              Melody Fanatics HQ
            </span>
            <ChevronDown size={14} className="text-[#b9bbbe]" />
          </div>

          {/* Text Channels List */}
          <div id="discord-text-channels" className="py-3 px-2 space-y-0.5">
            <span className="text-[11px] font-bold text-[#8e9297] tracking-wider uppercase px-2">Text Channels</span>
            
            <button 
              id="channel-select-music-chat"
              onClick={() => setActiveChannel('music-chat')}
              className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-sm transition-colors text-left ${
                activeChannel === 'music-chat' ? 'bg-[#4f545c]/30 text-white font-medium' : 'hover:bg-[#4f545c]/16 text-[#8e9297] hover:text-[#dcddde]'
              }`}
            >
              <Hash size={16} />
              <span>💬-music-chat</span>
            </button>

            <button 
              id="channel-select-music-request"
              onClick={() => setActiveChannel('music-request-channel')}
              className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors text-left ${
                activeChannel === 'music-request-channel' ? 'bg-[#4f545c]/30 text-white font-medium' : 'hover:bg-[#4f545c]/16 text-[#8e9297] hover:text-[#dcddde]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <Hash size={16} className="text-emerald-400" />
                <span>🏡-music-request</span>
              </div>
              <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded font-mono">Panel</span>
            </button>
          </div>

          {/* Voice Channels List */}
          <div id="discord-voice-channels" className="py-2 px-2 space-y-0.5">
            <span className="text-[11px] font-bold text-[#8e9297] tracking-wider uppercase px-2">Voice Channels</span>
            <div className="flex items-center justify-between px-2 py-2 text-[#8e9297] hover:text-[#dcddde] text-sm cursor-pointer rounded-md hover:bg-[#4f545c]/16">
              <div className="flex items-center gap-2">
                <Volume2 size={16} className="text-indigo-400 animate-pulse" />
                <span className="font-medium text-white">🔈 Music Lounge</span>
              </div>
              <span className="text-[10px] bg-indigo-500/15 text-indigo-300 border border-indigo-500/20 px-1.5 rounded font-mono">3 Connected</span>
            </div>
          </div>

          {/* Direct Messages List */}
          <div id="discord-dms" className="py-2 px-2 space-y-0.5 border-t border-[#2a2c31]/60 mt-3">
            <span className="text-[11px] font-bold text-[#8e9297] tracking-wider uppercase px-2">Direct Messages</span>
            <button 
              id="channel-select-dms"
              onClick={() => setActiveChannel('dm-bot')}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors text-left ${
                activeChannel === 'dm-bot' ? 'bg-[#4f545c]/30 text-white font-medium' : 'hover:bg-[#4f545c]/16 text-[#8e9297] hover:text-[#dcddde]'
              }`}
            >
              <div className="relative">
                <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] text-white">
                  🤖
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-green-500 rounded-full border border-[#2f3136]"></span>
              </div>
              <span>MusicBot DM</span>
            </button>
          </div>
        </div>

        {/* User Card Area */}
        <div id="discord-sidebar-footer" className="h-14 bg-[#292b2f] flex items-center justify-between px-3 text-[#b9bbbe]">
          <div className="flex items-center gap-2.5">
            <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop" alt="avatar" className="w-8 h-8 rounded-full object-cover" />
            <div className="text-left">
              <p className="text-xs font-bold text-white leading-tight">DiscordUser</p>
              <p className="text-[10px] text-[#b9bbbe]">#1337</p>
            </div>
          </div>
          <div className="flex gap-2 text-[#b9bbbe]">
            <button className="hover:text-white p-1"><Volume2 size={15} /></button>
            <button className="hover:text-white p-1"><Settings size={15} /></button>
          </div>
        </div>
      </div>

      {/* 2. MAIN CHAT AREA */}
      <div id="discord-chat-column" className="flex-1 flex flex-col justify-between bg-[#36393f]">
        {/* Chat Title bar */}
        <div id="discord-chat-header" className="h-12 border-b border-[#202225] flex items-center justify-between px-4">
          <div className="flex items-center gap-2 text-left">
            <Hash size={20} className="text-[#8e9297]" />
            <span className="font-bold text-white text-sm">{activeChannel}</span>
            <span className="text-xs text-[#8e9297] border-l border-[#4f545c] pl-3">
              {activeChannel === 'music-request-channel' ? '🏡 Interactive room cover buttons set up' : '🎮 Command sandbox: try typing /play Stay'}
            </span>
          </div>
        </div>

        {/* Message scroll container */}
        <div id="discord-chat-messages" className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className="flex gap-4 text-left group hover:bg-[#32353b]/40 py-1 px-2 rounded-lg transition-colors">
              <img src={msg.avatarUrl} alt={msg.username} className="w-10 h-10 rounded-full object-cover mt-0.5 shadow" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`font-semibold text-sm ${msg.isBot ? 'text-indigo-400' : 'text-white'}`}>{msg.username}</span>
                  {msg.isBot && (
                    <span className="bg-[#5865F2] text-[9px] font-bold text-white px-1.5 py-0.5 rounded uppercase font-sans tracking-wider flex items-center gap-0.5">
                      <Bot size={10} /> Bot
                    </span>
                  )}
                  <span className="text-[10px] text-[#72767d]">{msg.timestamp}</span>
                </div>
                
                {msg.content && (
                  <p className="text-sm mt-1 text-[#dcddde] whitespace-pre-wrap selection:bg-indigo-500 selection:text-white">{msg.content}</p>
                )}

                {/* DISCORD MESSAGE EMBED (For Interactive Room cover buttons!) */}
                {msg.embed && (
                  <div className="mt-3 border-l-4 border-emerald-400 bg-[#2f3136] rounded-r-xl p-4 max-w-md shadow-lg flex flex-col space-y-3">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h4 className="font-bold text-white text-base tracking-tight">{msg.embed.title}</h4>
                        <p className="text-xs text-gray-400 mt-1.5 whitespace-pre-line leading-relaxed">{msg.embed.description}</p>
                      </div>
                      {msg.embed.thumbnail && (
                        <img src={msg.embed.thumbnail} alt="thumbnail" className="w-16 h-16 rounded-xl object-cover ring-1 ring-white/10" />
                      )}
                    </div>
                    {msg.embed.image && (
                      <img src={msg.embed.image} alt="embed_image" className="w-full max-h-48 rounded-xl object-cover shadow" />
                    )}
                    <span className="text-[10px] text-gray-500 border-t border-[#383a40]/60 pt-2 font-mono">
                      {msg.embed.footer}
                    </span>
                  </div>
                )}

                {/* DISCORD BUTTONS INTERACTION COMPONENTS */}
                {msg.components && msg.components.map((comp, idx) => (
                  <div key={idx} className="flex flex-wrap gap-2.5 mt-3">
                    {comp.items.map((btn, bIdx) => (
                      <button
                        key={bIdx}
                        onClick={() => handleButtonClick(btn.value)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow active:scale-95 ${
                          btn.style === 'primary' 
                            ? 'bg-[#5865F2] hover:bg-[#4752C4] text-white' 
                            : btn.style === 'success'
                            ? 'bg-green-600 hover:bg-green-500 text-white'
                            : btn.style === 'danger'
                            ? 'bg-red-600 hover:bg-red-500 text-white'
                            : 'bg-[#4f545c] hover:bg-[#686d73] text-white'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div ref={chatEndRef}></div>
        </div>

        {/* Chat input box */}
        <div id="discord-chat-footer" className="p-4 bg-[#36393f]">
          <form onSubmit={handleSendMessage} className="bg-[#40444b] rounded-xl flex items-center px-4 py-2.5 border border-transparent focus-within:border-indigo-500/20">
            <input 
              id="discord-chat-message-input"
              type="text" 
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`Send message to #${activeChannel} (or run music command: /play /skip /volume)...`}
              className="w-full bg-transparent border-none outline-none text-sm text-[#dcddde] placeholder-[#72767d]"
            />
            <button type="submit" className="text-[#8e9297] hover:text-[#dcddde] ml-2">
              <Send size={16} />
            </button>
          </form>
          <div className="flex gap-2.5 text-[10px] text-gray-500 mt-2 font-mono justify-start">
            <span className="text-indigo-400">🔥 Pro tip:</span>
            <span>Type <code className="bg-[#2a2b2f] text-gray-300 px-1 py-0.5 rounded">/play Stay</code> or <code className="bg-[#2a2b2f] text-gray-300 px-1 py-0.5 rounded">/setup-channel</code> to test commands!</span>
          </div>
        </div>
      </div>

      {/* 3. DISCORD SERVER MEMBERS LIST */}
      <div id="discord-members-column" className="w-60 bg-[#2f3136] hidden xl:flex flex-col border-l border-[#202225] py-4 px-3 overflow-y-auto text-left">
        <span className="text-[11px] font-bold text-[#8e9297] tracking-wider uppercase px-2 mb-3">Members Online — 4</span>
        <div className="space-y-2">
          {voiceMembers.map((member, idx) => (
            <div key={idx} className="flex items-center gap-3 px-2 py-1.5 rounded-md hover:bg-[#4f545c]/16 cursor-pointer">
              <div className="relative">
                <img src={member.avatar} alt={member.name} className="w-8 h-8 rounded-full object-cover" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-[#2f3136] rounded-full"></span>
              </div>
              <div>
                <p className={`text-xs font-semibold flex items-center gap-1 ${member.isBot ? 'text-indigo-400' : 'text-white'}`}>
                  {member.name}
                  {member.isBot && <span className="bg-[#5865F2] text-[8px] px-1 py-0.2 rounded">BOT</span>}
                </p>
                <p className="text-[10px] text-gray-400 font-mono italic">{member.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
