import React from 'react';
import { ShieldCheck, Lock, EyeOff, Radio } from 'lucide-react';

export default function Privacy() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-10">
      <div className="border-b border-slate-200 pb-6">
        <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Data Protection</span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
          Privacy & Geolocation Policy
        </h1>
        <p className="mt-2 text-slate-600 text-sm">
          How location data, road user participation, and transit histories are protected.
        </p>
      </div>

      <div className="space-y-6 text-slate-700 text-sm leading-relaxed">
        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Radio className="w-5 h-5 text-blue-600" />
            Opt-In by Default for Road Users
          </h2>
          <p>
            Commuter participation is entirely voluntary. No background location tracking occurs without explicit user consent.
            Road users can toggle their opt-in status on or off at any moment with immediate effect.
          </p>
        </section>

        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <EyeOff className="w-5 h-5 text-amber-600" />
            Ephemeral Location Handling & Stale Invalidation
          </h2>
          <p>
            Road-user coordinate updates are evaluated transiently in memory to calculate corridor proximity.
            Location updates older than 30 seconds are classified as stale and discarded from active dispatch algorithms.
          </p>
        </section>

        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Lock className="w-5 h-5 text-emerald-600" />
            Data Storage & Access Scoping
          </h2>
          <p>
            Passwords are encrypted using bcrypt salt hashing. Access is strictly compartmentalized:
            Police stations only ever view notifications targeted to their own precinct, hospitals only view their incoming emergency trips,
            and drivers only view their own transit vehicles.
          </p>
        </section>
      </div>
    </div>
  );
}
