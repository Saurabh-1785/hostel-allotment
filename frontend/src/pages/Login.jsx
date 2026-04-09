import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { fetchApi } from '../services/api';
import { useStore } from '../store/useStore';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { setAuth } = useStore();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const data = await fetchApi('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      setAuth(data.user, data.token);
      if (data.user.role === 'admin') navigate('/admin');
      else navigate('/student');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-900 border-t-4 border-emerald-500">
      <div className="w-full max-w-md p-8 bg-slate-800 rounded-xl shadow-2xl border border-slate-700">
        <h2 className="text-3xl font-bold text-center text-white mb-8">Hostel Allotment Login</h2>
        {error && <div className="mb-4 p-3 bg-red-900/50 border border-red-500 text-red-200 rounded">{error}</div>}
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300">Email Address</label>
            <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required
              className="mt-1 block w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300">Password</label>
            <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} required
              className="mt-1 block w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <button type="submit" className="w-full py-2 px-4 shadow bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-md transition-colors">
            Sign In
          </button>
        </form>
        <p className="mt-4 text-center text-slate-400 text-sm">
          Not registered yet? <Link to="/register" className="text-emerald-400 hover:underline">Complete Registration</Link>
        </p>
      </div>
    </div>
  );
}
