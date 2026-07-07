import React, { useState, useEffect } from 'react';
import { 
  FolderHeart, 
  Plus, 
  Trash2, 
  Users, 
  Lock, 
  Music, 
  Play, 
  Eye, 
  Compass, 
  BookOpen, 
  CheckCircle,
  FolderMinus,
  Sparkles
} from 'lucide-react';
import { Playlist, Track } from '../types';
import { TRACK_LIBRARY } from '../../server/data';

interface PlaylistManagerProps {
  playlists: Playlist[];
  onControlAction: (action: string, payload?: any) => void;
  onRefreshState: () => void;
}

export default function PlaylistManager({ playlists, onControlAction, onRefreshState }: PlaylistManagerProps) {
  const [playlistList, setPlaylistList] = useState<Playlist[]>(playlists);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [activePlaylist, setActivePlaylist] = useState<Playlist | null>(null);

  // Poll playlists
  const fetchPlaylists = async () => {
    try {
      const res = await fetch('/api/playlists');
      const data = await res.json();
      setPlaylistList(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchPlaylists();
  }, []);

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;

    try {
      const res = await fetch('/api/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newPlaylistName,
          description: newPlaylistDesc,
          isPublic
        })
      });
      if (res.ok) {
        setNewPlaylistName('');
        setNewPlaylistDesc('');
        setIsPublic(false);
        setShowCreateModal(false);
        fetchPlaylists();
        onRefreshState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubscribe = async (id: string) => {
    try {
      const res = await fetch(`/api/playlists/${id}/subscribe`, { method: 'POST' });
      if (res.ok) {
        fetchPlaylists();
        onRefreshState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/playlists/${id}`, { method: 'DELETE' });
      if (activePlaylist?.id === id) setActivePlaylist(null);
      fetchPlaylists();
      onRefreshState();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddTrack = async (playlistId: string, trackId: string) => {
    try {
      const res = await fetch(`/api/playlists/${playlistId}/add-track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackId })
      });
      if (res.ok) {
        const updatedPl = await res.json();
        if (activePlaylist?.id === playlistId) setActivePlaylist(updatedPl);
        fetchPlaylists();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div id="playlist-view-container" className="flex-1 h-full overflow-y-auto p-6 space-y-6 bg-[#0f1420] text-gray-100 flex flex-col md:flex-row gap-6">
      
      {/* LEFT: Playlists Hub */}
      <div className="flex-1 space-y-6 text-left">
        <div className="flex items-center justify-between border-b border-[#1e293b]/60 pb-5">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <FolderHeart className="text-indigo-400 animate-pulse" />
              Music Playlists Hub
            </h2>
            <p className="text-sm text-gray-400 mt-1">Manage personal private audio lists and follow public server playlists.</p>
          </div>
          <button
            id="open-create-playlist-modal-btn"
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs px-4 py-2.5 rounded-xl transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
          >
            <Plus size={14} /> Create Playlist
          </button>
        </div>

        {/* Modal form */}
        {showCreateModal && (
          <div className="bg-[#141b2d] border border-[#232e48] p-5 rounded-2xl space-y-4 animate-fade-in">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Plus size={14} className="text-indigo-400" /> Create Custom Playlist
            </h3>
            <form onSubmit={handleCreatePlaylist} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-mono font-bold text-gray-400 uppercase">Playlist Name</label>
                  <input
                    id="new-playlist-name-input"
                    type="text"
                    required
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder="e.g. Late Night Synthwave"
                    className="w-full bg-[#0a0d14] border border-[#232e48] focus:border-indigo-500 text-sm text-white px-3.5 py-2 rounded-xl outline-none"
                  />
                </div>
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-mono font-bold text-gray-400 uppercase font-medium">Privacy Settings</label>
                  <div className="flex gap-4 mt-1">
                    <button
                      id="playlist-privacy-private-btn"
                      type="button"
                      onClick={() => setIsPublic(false)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 border rounded-xl text-xs font-medium transition-colors ${
                        !isPublic ? 'bg-indigo-600/15 border-indigo-500 text-indigo-400' : 'bg-[#0a0d14] border-[#232e48] text-gray-400 hover:text-white'
                      }`}
                    >
                      <Lock size={12} /> Private
                    </button>
                    <button
                      id="playlist-privacy-public-btn"
                      type="button"
                      onClick={() => setIsPublic(true)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 border rounded-xl text-xs font-medium transition-colors ${
                        isPublic ? 'bg-emerald-600/15 border-emerald-500 text-emerald-400' : 'bg-[#0a0d14] border-[#232e48] text-gray-400 hover:text-white'
                      }`}
                    >
                      <Users size={12} /> Server Public
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-left">
                <label className="text-xs font-mono font-bold text-gray-400 uppercase">Description</label>
                <input
                  id="new-playlist-desc-input"
                  type="text"
                  value={newPlaylistDesc}
                  onChange={(e) => setNewPlaylistDesc(e.target.value)}
                  placeholder="Tell server members what this vibe is about..."
                  className="w-full bg-[#0a0d14] border border-[#232e48] focus:border-indigo-500 text-sm text-white px-3.5 py-2 rounded-xl outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  id="cancel-create-playlist-btn"
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="text-xs text-gray-400 hover:text-white px-4 py-2 border border-transparent hover:border-[#232e48] rounded-xl"
                >
                  Cancel
                </button>
                <button
                  id="submit-create-playlist-btn"
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs px-5 py-2 rounded-xl"
                >
                  Create Playlist
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Playlists grid */}
        <div id="playlists-grid" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {playlistList.map((playlist) => (
            <div
              key={playlist.id}
              className="bg-[#141b2d] border border-[#232e48] hover:border-[#384972] p-5 rounded-2xl flex flex-col justify-between space-y-4 group transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                    playlist.isPublic ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  }`}>
                    {playlist.isPublic ? 'Public Community' : 'Personal Private'}
                  </span>
                  
                  {playlist.isPublic && playlist.createdBy !== 'DiscordUser' && (
                    <button
                      id={`subscribe-playlist-${playlist.id}`}
                      onClick={() => handleSubscribe(playlist.id)}
                      className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-colors ${
                        playlist.isSubscribed 
                          ? 'bg-indigo-600/15 border-indigo-500/30 text-indigo-400' 
                          : 'bg-transparent border-[#232e48] text-gray-400 hover:text-white hover:border-gray-500'
                      }`}
                    >
                      {playlist.isSubscribed ? '★ Followed' : '☆ Follow'}
                    </button>
                  )}
                </div>

                <h3 className="font-bold text-white text-base truncate tracking-tight">{playlist.name}</h3>
                <p className="text-xs text-gray-400 line-clamp-2 h-8 leading-relaxed">{playlist.description}</p>
              </div>

              <div className="flex items-center justify-between border-t border-[#1e293b]/60 pt-3.5">
                <span className="text-xs text-gray-400 font-mono flex items-center gap-1.5 font-bold">
                  <Music size={12} className="text-indigo-400" />
                  {playlist.tracks.length} Tracks
                </span>
                
                <div className="flex items-center gap-1.5">
                  {playlist.createdBy === 'DiscordUser' && (
                    <button
                      id={`delete-playlist-${playlist.id}`}
                      onClick={() => handleDelete(playlist.id)}
                      className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      title="Delete Playlist"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                  <button
                    id={`view-playlist-tracks-${playlist.id}`}
                    onClick={() => setActivePlaylist(playlist)}
                    className="flex items-center gap-1 bg-[#1e273f] hover:bg-[#2c395b] border border-[#2d3a5a] text-white font-medium text-xs px-3.5 py-1.5 rounded-xl transition-all"
                  >
                    <Eye size={12} /> View Tracks
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT: Active Playlist Tracks viewer */}
      {activePlaylist && (
        <div id="playlist-viewer-panel" className="w-full md:w-80 bg-[#141b2d] border border-[#232e48] p-5 rounded-2xl flex flex-col h-[500px] text-left animate-fade-in shrink-0">
          <div className="border-b border-[#1e293b]/60 pb-3 mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-sm truncate">{activePlaylist.name}</h3>
              <p className="text-[10px] text-gray-400 font-mono mt-0.5">{activePlaylist.tracks.length} Songs stored</p>
            </div>
            <button
              id="close-playlist-viewer-btn"
              onClick={() => setActivePlaylist(null)}
              className="text-xs text-gray-400 hover:text-white bg-[#1b233a] p-1 rounded-md"
            >
              ✕ Close
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 divide-y divide-[#1e293b]/40">
            {activePlaylist.tracks.length > 0 ? (
              activePlaylist.tracks.map((track) => (
                <div key={track.id} className="flex items-center justify-between py-2 group/track">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img src={track.coverUrl} alt={track.title} className="w-8 h-8 rounded-lg object-cover" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate leading-tight">{track.title}</p>
                      <p className="text-[9px] text-gray-400 truncate mt-0.5">{track.artist}</p>
                    </div>
                  </div>
                  <button
                    id={`play-playlist-track-${track.id}`}
                    onClick={() => onControlAction('queueAdd', { trackId: track.id })}
                    className="p-1.5 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-white rounded-lg transition-all"
                    title="Queue up Song"
                  >
                    <Play size={10} fill="currentColor" />
                  </button>
                </div>
              ))
            ) : (
              <div className="py-12 text-center text-gray-500 text-xs italic">
                No songs inside. Go to dashboard search, find any track and select add track here!
              </div>
            )}
          </div>

          {/* Quick catalog adder */}
          <div className="border-t border-[#1e293b]/60 pt-4 mt-4 space-y-2">
            <p className="text-[10px] font-mono text-gray-400 uppercase tracking-wider font-bold">Quick add library tracks:</p>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {TRACK_LIBRARY.slice(0, 3).map(track => (
                <button
                  key={track.id}
                  onClick={() => handleAddTrack(activePlaylist.id, track.id)}
                  className="shrink-0 text-[10px] bg-[#1e273f] hover:bg-[#2a3759] border border-[#2d3a5a] text-gray-300 px-2 py-1 rounded-lg"
                >
                  + {track.title.substring(0, 8)}...
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
