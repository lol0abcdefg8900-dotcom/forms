import React from 'react';
import { 
  Music, 
  Layout, 
  MessageSquare, 
  BarChart2, 
  FolderHeart, 
  Sparkles, 
  Download, 
  LogOut,
  Disc
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: { username: string; avatarUrl: string } | null;
  onLogout: () => void;
  onLoginClick: () => void;
}

export default function Sidebar({ activeTab, setActiveTab, user, onLogout, onLoginClick }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard Control', icon: Layout },
    { id: 'discord-sim', name: 'Discord Interface', icon: MessageSquare },
    { id: 'stats', name: 'Listening Stats', icon: BarChart2 },
    { id: 'playlists', name: 'My Playlists', icon: FolderHeart },
    { id: 'ai-dj', name: 'AI DJ Assistant', icon: Sparkles },
    { id: 'code-exporter', name: 'Export Bot Code', icon: Download },
  ];

  return (
    <div id="sidebar-container" className="w-80 h-full bg-[#0a0d14] border-r border-[#1e293b] flex flex-col justify-between text-gray-300">
      {/* Brand Header */}
      <div id="sidebar-header" className="p-6 border-b border-[#1e293b]">
        <div id="brand-logo" className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-500/20 text-white animate-spin-slow">
            <Disc size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg text-white tracking-tight leading-tight">MelodyBot</h1>
            <span className="text-xs text-indigo-400 font-mono tracking-widest uppercase">Music & Control</span>
          </div>
        </div>
      </div>

      {/* Navigation Menus */}
      <div id="sidebar-navigation" className="flex-1 py-6 px-4 overflow-y-auto space-y-1.5">
        <span className="px-3 text-[10px] font-mono tracking-wider text-gray-500 uppercase block mb-3">
          Control Center
        </span>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              id={`nav-item-${item.id}`}
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive 
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/10' 
                  : 'text-gray-400 hover:bg-[#131924] hover:text-white'
              }`}
            >
              <Icon size={18} className={isActive ? 'text-white' : 'text-gray-400 group-hover:text-white'} />
              <span>{item.name}</span>
              {item.id === 'ai-dj' && (
                <span className="ml-auto text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full font-mono font-semibold">
                  Gemini
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Profile User Card */}
      <div id="sidebar-profile-card" className="p-4 border-t border-[#1e293b] bg-[#0c101a]">
        {user ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <img 
                  id="user-avatar-image"
                  src={user.avatarUrl} 
                  alt={user.username} 
                  className="w-10 h-10 rounded-xl object-cover ring-2 ring-indigo-500/20"
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-[#0c101a] rounded-full"></span>
              </div>
              <div className="text-left">
                <h4 className="text-sm font-semibold text-white tracking-tight">{user.username}</h4>
                <p className="text-[10px] text-gray-400 font-mono">ID: user-123</p>
              </div>
            </div>
            <button 
              id="logout-button"
              onClick={onLogout}
              className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <div className="text-center py-2">
            <p className="text-xs text-gray-400 mb-3">Please connect your Discord account</p>
            <button
              id="discord-connect-btn"
              onClick={onLoginClick}
              className="w-full flex items-center justify-center gap-2 bg-[#5865F2] hover:bg-[#4752C4] text-white py-2 px-4 rounded-xl font-medium text-xs transition-colors shadow-lg shadow-blue-500/15"
            >
              <Disc size={14} className="animate-spin-slow" />
              Connect Discord
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
