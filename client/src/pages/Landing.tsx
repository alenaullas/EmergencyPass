import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Siren,
  ShieldAlert,
  Car,
  Bell,
  Building2,
  BadgeAlert,
  MapPin,
  Clock,
  Radio,
  ArrowRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-b from-red-50/60 via-slate-50 to-white pt-12 pb-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-100 border border-red-200 text-red-800 text-xs font-bold uppercase tracking-wider">
              <Siren className="w-4 h-4 text-red-600 animate-pulse" />
              Emergency Safe-Yield Corridor Prototype
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-tight">
              Rapid Emergency Transit <br />
              <span className="text-red-600">Awareness & Safe-Yield</span>
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed">
              When a private citizen carries a critical patient, every second matters.
              EmergencyPass notifies opted-in road users to safely yield, provides the destination hospital with live tracking,
              and alerts nearby police stations within 3,000 meters for traffic awareness.
            </p>

            {/* Crucial Prototype Alert Callout */}
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-300 text-left flex items-start gap-3.5 shadow-sm">
              <BadgeAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-900">
                <strong className="font-bold">DEMO PROTOTYPE DISCLAIMER:</strong> This is a simulation web app for Thiruvananthapuram.
                It is <span className="underline font-semibold">not a replacement for emergency services</span> (108 Ambulance / 112 Police).
                All road-user alerts advise: <em>"Stay alert and give way only when safe and lawful."</em>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              {user ? (
                <Link
                  to={
                    user.role === 'driver' ? '/driver' :
                    user.role === 'roadUser' ? '/road-user' :
                    user.role === 'hospital' ? '/hospital' :
                    user.role === 'police' ? '/police' : '/admin'
                  }
                  className="px-6 py-3.5 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 shadow-md transition flex items-center gap-2"
                >
                  Go to {user.role.toUpperCase()} Portal
                  <ArrowRight className="w-5 h-5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="px-6 py-3.5 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 shadow-md transition flex items-center gap-2"
                  >
                    Launch Demo Accounts
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                  <Link
                    to="/register"
                    className="px-6 py-3.5 rounded-xl font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 transition"
                  >
                    Register as Driver / Road User
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4 Interactive Stakeholder Portals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Four Connected Stakeholders
          </h2>
          <p className="mt-2 text-slate-600 text-sm">
            See how the system coordinates in real-time across four critical parties.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Driver Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center mb-4">
                <Car className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">1. Emergency Driver</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Registers verified vehicle. Picks destination hospital and starts a geolocated emergency transit along the Thiruvananthapuram corridor.
              </p>
            </div>
            <Link
              to="/driver"
              className="mt-6 text-sm font-semibold text-red-600 hover:text-red-700 flex items-center gap-1.5"
            >
              Open Driver Portal &rarr;
            </Link>
          </div>

          {/* Road User Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                <Bell className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">2. Opted-In Road Users</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Commuters ahead of the vehicle within 300 meters receive safe-yield alerts with direction and distance, updating live via SSE.
              </p>
            </div>
            <Link
              to="/road-user"
              className="mt-6 text-sm font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1.5"
            >
              Open Road User Portal &rarr;
            </Link>
          </div>

          {/* Destination Hospital Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">3. Destination Hospital</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Emergency triage receives incoming patient ETA, vehicle registration, and real-time corridor map. Acknowledges arrival with one click.
              </p>
            </div>
            <Link
              to="/hospital"
              className="mt-6 text-sm font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5"
            >
              Open Hospital Portal &rarr;
            </Link>
          </div>

          {/* Police Station Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mb-4">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">4. Nearby Police (3km)</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Police stations located within 3,000m of the corridor receive an awareness dispatch notice to assist traffic flow if feasible.
              </p>
            </div>
            <Link
              to="/police"
              className="mt-6 text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1.5"
            >
              Open Police Portal &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* Demo Technical Architecture */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 shadow-xl border border-slate-800">
          <div className="max-w-3xl">
            <span className="text-red-400 font-mono text-xs uppercase tracking-wider font-bold">
              Engineering Architecture
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight">
              Instant Geofenced Notifications via Server-Sent Events
            </h2>
            <p className="mt-3 text-slate-300 text-sm leading-relaxed">
              Built on React, Express, better-sqlite3 with WAL mode transactions, and native Server-Sent Events.
              Every location update evaluates 25+ waypoints using spherical haversine trigonometry to isolate vehicles and nearby subscribers.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-8">
              <div className="p-4 bg-slate-800 rounded-xl border border-slate-700">
                <div className="text-2xl font-black text-red-400">&lt; 300 m</div>
                <div className="text-xs text-slate-300 font-medium mt-1">Road User Alert Horizon</div>
              </div>
              <div className="p-4 bg-slate-800 rounded-xl border border-slate-700">
                <div className="text-2xl font-black text-blue-400">3,000 m</div>
                <div className="text-xs text-slate-300 font-medium mt-1">Police Station Corridor Radius</div>
              </div>
              <div className="p-4 bg-slate-800 rounded-xl border border-slate-700">
                <div className="text-2xl font-black text-emerald-400">&lt; 30 s</div>
                <div className="text-xs text-slate-300 font-medium mt-1">Freshness Stale Boundary</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
