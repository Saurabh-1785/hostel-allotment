import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useStore } from '../store/useStore';
import { fetchApi } from '../services/api';
import { LogOut, Clock, Map, User, Key, CheckCircle } from 'lucide-react';

export default function StudentDashboard() {
  const { user, token, logout } = useStore();
  const [socket, setSocket] = useState(null);
  const [activeWindow, setActiveWindow] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (!token || !user) return;

    // Connect to websocket
    const newSocket = io('http://localhost:4000', {
        auth: { token }
    });

    newSocket.on('connect', () => {
        newSocket.emit('join_stream', { stream_id: user.stream_id });
    });

    newSocket.on('your_turn_now', (data) => {
        setActiveWindow(true);
        setExpiresAt(data.sessionExpires);
    });

    setSocket(newSocket);

    return () => newSocket.close();
  }, [token, user]);

  useEffect(() => {
      if (!expiresAt) return;
      const interval = setInterval(() => {
          const remain = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
          setTimeLeft(remain);
          if (remain === 0) setActiveWindow(false);
      }, 1000);
      return () => clearInterval(interval);
  }, [expiresAt]);

  const formatTime = (secs) => {
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (user.status === 'allotted' || user.status === 'auto_allotted') {
      return (
          <div className="min-h-screen bg-slate-900 flex items-center justify-center">
              <div className="bg-slate-800 border border-emerald-500/30 p-8 rounded-xl flex flex-col items-center">
                <CheckCircle className="w-16 h-16 text-emerald-400 mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Room Allotted Successfully</h1>
                <p className="text-slate-400">You have secured your hostel room.</p>
                <button onClick={logout} className="mt-8 px-4 py-2 border border-slate-600 rounded text-slate-300 hover:bg-slate-700">Logout</button>
              </div>
          </div>
      );
  }

  return (
    <div className="min-h-screen bg-slate-900 pb-10">
      {/* Navbar */}
      <nav className="bg-slate-800 border-b border-slate-700 p-4 sticky top-0 z-50">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
              <Map className="text-emerald-400" />
              <h1 className="font-bold text-xl text-white">Hostel Allotment Live</h1>
          </div>
          <div className="flex items-center gap-6">
              <div className="text-slate-300 flex items-center gap-2">
                  <User size={18} /> Rank: <span className="font-mono text-emerald-400 font-bold">{user.rank}</span>
              </div>
              <button onClick={logout} className="text-slate-400 hover:text-white flex items-center gap-1 transition">
                 <LogOut size={18} /> Exit
              </button>
          </div>
        </div>
      </nav>

      <main className="container mx-auto mt-8 px-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column: Status / Timer */}
              <div className="col-span-1 space-y-6">
                 {/* State Card */}
                 <div className={`p-6 rounded-xl border ${activeWindow ? 'bg-emerald-900/40 border-emerald-500' : 'bg-slate-800 border-slate-700 shadow-xl'}`}>
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <Clock className={activeWindow ? 'text-emerald-400' : 'text-slate-400'} /> 
                        {activeWindow ? 'Your Selection Window is ACTIVE' : 'Waiting for Your Turn'}
                    </h2>
                    
                    {activeWindow ? (
                        <div className="text-center py-6">
                            <div className="text-5xl font-mono font-bold text-emerald-400 tracking-wider">
                                {formatTime(timeLeft)}
                            </div>
                            <p className="text-emerald-200 mt-2 text-sm">Select a room before time expires!</p>
                        </div>
                    ) : (
                        <div className="py-4">
                            <p className="text-slate-300 mb-2">You are currently in <strong>Stream {user.stream_id}</strong>.</p>
                            <p className="text-slate-400 text-sm">You will receive an alert when your turn arrives. Please wait and keep this page open.</p>
                        </div>
                    )}
                 </div>

                 {/* Preferences Card */}
                 {!activeWindow && (
                    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-xl">
                        <h3 className="font-semibold text-white mb-2 flex items-center gap-2">
                            <CheckCircle size={18} className="text-slate-400"/> Pre-Submitted Preferences
                        </h3>
                        <p className="text-sm text-slate-400 mb-4">If you miss your timer window, the system will auto-allocate a room based on these fallback preferences.</p>
                        <div className="bg-slate-900 p-4 rounded text-center text-slate-500 text-sm">
                            (Preferences setup functionality here)
                        </div>
                    </div>
                 )}
              </div>

              {/* Right Column: Interactive Map */}
              <div className="col-span-1 lg:col-span-2">
                 <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-xl h-full min-h-[500px]">
                     <h3 className="font-bold text-xl text-white mb-6">Live Room Map</h3>
                     
                     <div className="flex items-center justify-center h-64 border-2 border-dashed border-slate-700 rounded-lg">
                        {activeWindow ? (
                            <p className="text-emerald-400 animate-pulse text-lg">Click on a room tile to lock it...</p>
                        ) : (
                            <p className="text-slate-500">Map is Read-Only until your turn arrives.</p>
                        )}
                        {/* Map Grid Component goes here */}
                     </div>
                 </div>
              </div>
          </div>
      </main>
    </div>
  );
}
