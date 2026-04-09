import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { fetchApi } from '../services/api';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState(null);
  const [successCode, setSuccessCode] = useState(null);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const data = await fetchApi('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, phone })
      });
      setSuccessCode(data.debug_code);
    } catch (err) {
      setError(err.message);
    }
  };

  if (successCode) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900 border-t-4 border-emerald-500">
        <div className="w-full max-w-md p-8 bg-slate-800 rounded-xl shadow-2xl border border-slate-700 text-center">
            <h2 className="text-2xl font-bold text-emerald-400 mb-4">Registration Complete!</h2>
            <p className="text-slate-300 mb-6">Your single-use secret code for teammate invitations is:</p>
            <div className="bg-slate-900 p-4 rounded border border-slate-600 text-2xl tracking-widest font-mono text-emerald-300 mb-6 font-bold select-all">
                {successCode}
            </div>
            <p className="text-sm text-slate-400 mb-8">Save this code. You will need it to invite a roommate or be invited by one.</p>
            <Link to="/login" className="w-full inline-block py-2 px-4 shadow bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-md transition-colors">
                Proceed to Login
            </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-900 border-t-4 border-emerald-500">
      <div className="w-full max-w-md p-8 bg-slate-800 rounded-xl shadow-2xl border border-slate-700">
        <h2 className="text-3xl font-bold text-center text-white mb-8">Claim Rank List Profile</h2>
        {error && <div className="mb-4 p-3 bg-red-900/50 border border-red-500 text-red-200 rounded">{error}</div>}
        <form onSubmit={handleRegister} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300">College Email</label>
            <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required
              className="mt-1 block w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            <p className="text-xs text-slate-400 mt-1">Must match the pre-uploaded rank list.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300">Set Password</label>
            <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} required minLength={6}
              className="mt-1 block w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300">Phone (SMS fallback)</label>
            <input type="tel" value={phone} onChange={(e)=>setPhone(e.target.value)} 
              className="mt-1 block w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <button type="submit" className="w-full py-2 px-4 shadow bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-md transition-colors">
            Register & Get Code
          </button>
        </form>
        <p className="mt-4 text-center text-slate-400 text-sm">
          Already registered? <Link to="/login" className="text-emerald-400 hover:underline">Return to Login</Link>
        </p>
      </div>
    </div>
  );
}
