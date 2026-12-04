import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Siren } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white font-bold">
                <Siren className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold text-white tracking-tight">EmergencyPass</span>
              <span className="text-xs bg-slate-800 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded font-mono">
                DEMO PROTOTYPE
              </span>
            </div>
            <p className="text-sm text-slate-400 max-w-md">
              A prototype demonstration web application illustrating a safe-yield corridor in Thiruvananthapuram.
              Enables patient-carrying private vehicles to alert opted-in road users, broadcast live status to destination hospitals,
              and notify nearby police stations within 3,000 meters.
            </p>
            <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700 text-xs text-amber-300 leading-relaxed">
              <strong>CRITICAL NOTICE:</strong> This application is a technological demonstration. It is not an official government service,
              is not connected to police 112 dispatch or 108 ambulance dispatch, and does not grant traffic exemptions.
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-3">Portals</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/driver" className="hover:text-white transition">Driver Portal</Link></li>
              <li><Link to="/road-user" className="hover:text-white transition">Road User Portal</Link></li>
              <li><Link to="/hospital" className="hover:text-white transition">Hospital Dashboard</Link></li>
              <li><Link to="/police" className="hover:text-white transition">Police Dashboard</Link></li>
              <li><Link to="/admin" className="hover:text-white transition">Admin & Demo Simulator</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-3">Policies & Info</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-white transition">About Project</Link></li>
              <li><Link to="/safety" className="hover:text-white transition">Safety & Limitations</Link></li>
              <li><Link to="/privacy" className="hover:text-white transition">Privacy & Geolocation</Link></li>
              <li>
                <div className="flex items-center gap-1.5 text-xs text-slate-400 pt-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Opt-in location only</span>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 mt-8 border-t border-slate-800 text-center text-xs text-slate-400">
          EmergencyPass Demonstration Prototype &bull; Center: Thiruvananthapuram (8.5241, 76.9366) &bull; Sample Data DEMO
        </div>
      </div>
    </footer>
  );
}
