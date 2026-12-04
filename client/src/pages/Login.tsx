import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Siren,
  KeyRound,
  Mail,
  Car,
  Bell,
  Building2,
  ShieldAlert,
  Shield,
  Loader2
} from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('Please enter both email and password', 'warning');
      return;
    }

    setLoading(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.fullName}!`, 'success');

      if (from !== '/') {
        navigate(from, { replace: true });
      } else {
        // Navigate to role portal
        switch (user.role) {
          case 'driver':
            navigate('/driver');
            break;
          case 'roadUser':
            navigate('/road-user');
            break;
          case 'hospital':
            navigate('/hospital');
            break;
          case 'police':
            navigate('/police');
            break;
          case 'admin':
            navigate('/admin');
            break;
          default:
            navigate('/');
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Demo@1234');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center mx-auto mb-3 shadow-md">
            <Siren className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Log in to EmergencyPass</h1>
          <p className="mt-1 text-xs text-slate-500">Sign in to your authorized portal</p>
        </div>

        {/* 1-Click Demo Accounts Selector */}
        <div className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-200">
          <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Quick Demo Login (Password: Demo@1234)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleDemoFill('driver@demo.com')}
              className="px-2.5 py-2 text-xs font-semibold rounded-xl bg-white border border-red-200 text-red-700 hover:bg-red-50 transition flex items-center gap-1.5 shadow-sm"
            >
              <Car className="w-3.5 h-3.5" />
              Driver
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('road@demo.com')}
              className="px-2.5 py-2 text-xs font-semibold rounded-xl bg-white border border-amber-200 text-amber-800 hover:bg-amber-50 transition flex items-center gap-1.5 shadow-sm"
            >
              <Bell className="w-3.5 h-3.5" />
              Road User
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('hospital@demo.com')}
              className="px-2.5 py-2 text-xs font-semibold rounded-xl bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 transition flex items-center gap-1.5 shadow-sm"
            >
              <Building2 className="w-3.5 h-3.5" />
              Hospital 1
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('police@demo.com')}
              className="px-2.5 py-2 text-xs font-semibold rounded-xl bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 transition flex items-center gap-1.5 shadow-sm"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Police 1
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('admin@demo.com')}
              className="px-2.5 py-2 text-xs font-semibold rounded-xl bg-white border border-purple-200 text-purple-700 hover:bg-purple-50 transition flex items-center gap-1.5 shadow-sm col-span-2 sm:col-span-1"
            >
              <Shield className="w-3.5 h-3.5" />
              Admin
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@demo.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm text-slate-900 bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm text-slate-900 bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2 mt-6"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Sign In
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-500">
          Don't have an account?{' '}
          <Link to="/register" className="font-bold text-red-600 hover:underline">
            Register as Driver or Road User
          </Link>
        </div>
      </div>
    </div>
  );
}
