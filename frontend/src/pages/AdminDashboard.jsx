import { useStore } from '../store/useStore';
import { LogOut, Upload, Users, Home } from 'lucide-react';

export default function AdminDashboard() {
  const { logout } = useStore();

  return (
    <div className="min-h-screen bg-slate-900 border-t-4 border-indigo-500 pb-10">
      <nav className="bg-slate-800 border-b border-slate-700 p-4 sticky top-0 z-50">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
              <h1 className="font-bold text-xl text-indigo-400">Hostel Allotment Admin</h1>
          </div>
          <button onClick={logout} className="text-slate-400 hover:text-white flex items-center gap-1 transition">
             <LogOut size={18} /> Exit
          </button>
        </div>
      </nav>

      <main className="container mx-auto mt-8 px-4 space-y-8">
          <div className="flex justify-between items-center bg-slate-800 p-6 rounded-xl border border-slate-700 shadow max-w-4xl mx-auto">
              <div>
                  <h2 className="text-xl font-bold text-white mb-1">Upload Rank List</h2>
                  <p className="text-slate-400 text-sm">Upload a CSV containing rank, name, roll_number, email</p>
              </div>
              <button className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded font-bold shadow flex items-center gap-2">
                  <Upload size={18} /> Upload CSV
              </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow">
                  <div className="text-indigo-400 mb-2"><Users size={32} /></div>
                  <h3 className="text-2xl font-bold text-white">Queue Streams</h3>
                  <p className="text-slate-400 mb-4">Monitor parallel queue streams and manual overrides.</p>
                  <button className="w-full border border-slate-600 hover:bg-slate-700 text-white rounded py-2 transition">Manage Streams</button>
              </div>
              
              <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow">
                  <div className="text-emerald-400 mb-2"><Home size={32} /></div>
                  <h3 className="text-2xl font-bold text-white">Room Inventory</h3>
                  <p className="text-slate-400 mb-4">Setup rooms, capacities, and reserve accessible blocks.</p>
                  <button className="w-full border border-slate-600 hover:bg-slate-700 text-white rounded py-2 transition">Manage Rooms</button>
              </div>
          </div>
      </main>
    </div>
  );
}
