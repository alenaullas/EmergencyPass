import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Siren,
  Menu,
  X,
  LogOut,
  Shield,
  Car,
  Bell,
  Building2,
  BadgeAlert,
  Sliders,
  History,
  FileCheck
} from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'driver':
        return <span className="bg-red-100 text-red-800 text-xs px-2 py-0.5 rounded-full font-semibold">Driver</span>;
      case 'roadUser':
        return <span className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 rounded-full font-semibold">Road User</span>;
      case 'hospital':
        return <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-0.5 rounded-full font-semibold">Hospital</span>;
      case 'police':
        return <span className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full font-semibold">Police</span>;
      case 'admin':
        return <span className="bg-purple-100 text-purple-800 text-xs px-2 py-0.5 rounded-full font-semibold">Admin</span>;
      default:
        return null;
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
      {/* Top Disclaimer Bar */}
      <div className="bg-amber-500 text-slate-950 px-4 py-1 text-center text-xs font-bold tracking-wide flex items-center justify-center gap-2">
        <BadgeAlert className="w-3.5 h-3.5 shrink-0 text-slate-950" />
        <span>DEMO PROTOTYPE ONLY &bull; Not a replacement for official 112/108/911 emergency services</span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-red-600 group-hover:bg-red-700 flex items-center justify-center text-white shadow-md transition">
                <Siren className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <span className="text-xl font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5">
                  EmergencyPass
                  <span className="text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300 px-1.5 py-0.5 rounded">
                    DEMO
                  </span>
                </span>
                <span className="block text-[10px] text-slate-500 font-medium">
                  Thiruvananthapuram Corridor
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex ml-8 space-x-1">
              <Link
                to="/"
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                  isActive('/') ? 'text-red-700 bg-red-50' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                Home
              </Link>

              {user?.role === 'driver' && (
                <>
                  <Link
                    to="/driver"
                    className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                      isActive('/driver') ? 'text-red-700 bg-red-50' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Driver Dashboard
                  </Link>
                  <Link
                    to="/driver/vehicles"
                    className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                      isActive('/driver/vehicles') ? 'text-red-700 bg-red-50' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    My Vehicles
                  </Link>
                  <Link
                    to="/driver/history"
                    className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                      isActive('/driver/history') ? 'text-red-700 bg-red-50' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Trip History
                  </Link>
                </>
              )}

              {user?.role === 'roadUser' && (
                <>
                  <Link
                    to="/road-user"
                    className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                      isActive('/road-user') ? 'text-amber-800 bg-amber-50' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Safe-Yield Alert
                  </Link>
                  <Link
                    to="/road-user/history"
                    className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                      isActive('/road-user/history') ? 'text-amber-800 bg-amber-50' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Alert History
                  </Link>
                </>
              )}

              {user?.role === 'hospital' && (
                <Link
                  to="/hospital"
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                    isActive('/hospital') ? 'text-emerald-700 bg-emerald-50' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Hospital Dashboard
                </Link>
              )}

              {user?.role === 'police' && (
                <Link
                  to="/police"
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                    isActive('/police') ? 'text-blue-700 bg-blue-50' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Police Dashboard
                </Link>
              )}

              {user?.role === 'admin' && (
                <>
                  <Link
                    to="/admin"
                    className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                      isActive('/admin') ? 'text-purple-700 bg-purple-50' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Admin Control
                  </Link>
                  <Link
                    to="/admin/demo"
                    className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                      isActive('/admin/demo') ? 'text-purple-700 bg-purple-50' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Demo Simulator
                  </Link>
                </>
              )}

              <Link
                to="/about"
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                  isActive('/about') ? 'text-slate-900 bg-slate-100' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                About
              </Link>
              <Link
                to="/safety"
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                  isActive('/safety') ? 'text-slate-900 bg-slate-100' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                Safety
              </Link>
            </nav>
          </div>

          {/* User profile / Login buttons */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-900 flex items-center justify-end gap-1.5">
                    {user.fullName}
                    {getRoleBadge(user.role)}
                  </div>
                  <div className="text-[11px] text-slate-500">{user.email}</div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-red-600 text-white hover:bg-red-700 transition shadow-sm"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-6 space-y-1 shadow-lg">
          {user && (
            <div className="py-2 mb-2 border-b border-slate-100">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                {user.fullName}
                {getRoleBadge(user.role)}
              </div>
              <div className="text-xs text-slate-500">{user.email}</div>
            </div>
          )}

          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-100"
          >
            Home
          </Link>

          {user?.role === 'driver' && (
            <>
              <Link
                to="/driver"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-red-700 hover:bg-red-50"
              >
                Driver Dashboard
              </Link>
              <Link
                to="/driver/vehicles"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-100"
              >
                My Vehicles
              </Link>
              <Link
                to="/driver/history"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-100"
              >
                Trip History
              </Link>
            </>
          )}

          {user?.role === 'roadUser' && (
            <>
              <Link
                to="/road-user"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-amber-800 hover:bg-amber-50"
              >
                Safe-Yield Alert
              </Link>
              <Link
                to="/road-user/history"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-100"
              >
                Alert History
              </Link>
            </>
          )}

          {user?.role === 'hospital' && (
            <Link
              to="/hospital"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-medium text-emerald-700 hover:bg-emerald-50"
            >
              Hospital Dashboard
            </Link>
          )}

          {user?.role === 'police' && (
            <Link
              to="/police"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-medium text-blue-700 hover:bg-blue-50"
            >
              Police Dashboard
            </Link>
          )}

          {user?.role === 'admin' && (
            <>
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-purple-700 hover:bg-purple-50"
              >
                Admin Control
              </Link>
              <Link
                to="/admin/demo"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-purple-700 hover:bg-purple-50"
              >
                Demo Simulator
              </Link>
            </>
          )}

          <Link
            to="/about"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-100"
          >
            About & Corridor
          </Link>
          <Link
            to="/safety"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-100"
          >
            Safety & Limitations
          </Link>
          <Link
            to="/privacy"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-100"
          >
            Privacy Policy
          </Link>

          <div className="pt-4 border-t border-slate-100">
            {user ? (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-red-600 font-semibold bg-red-50 hover:bg-red-100 transition"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-lg font-semibold text-slate-700 bg-slate-100"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-lg font-semibold bg-red-600 text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
