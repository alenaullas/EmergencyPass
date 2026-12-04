import React from 'react';
import { Shield, Info, MapPin, Hospital, Siren, CheckCircle } from 'lucide-react';
import { DEMO_CENTER, POLICE_NOTIFICATION_RADIUS_METERS, ROAD_USER_NOTIFICATION_RADIUS_METERS } from '@emergency-pass/shared';

export default function About() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-10">
      <div className="border-b border-slate-200 pb-6">
        <span className="text-xs font-bold text-red-600 uppercase tracking-wider">Concept & Background</span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
          About EmergencyPass Prototype
        </h1>
        <p className="mt-2 text-slate-600 text-sm">
          A demonstrator for civilian emergency transit coordination in urban arterial corridors.
        </p>
      </div>

      <div className="space-y-6 text-slate-700 text-sm leading-relaxed">
        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Info className="w-5 h-5 text-blue-600" />
            The Urban Emergency Dilemma
          </h2>
          <p>
            In many developing cities, ambulances may face dispatch latency or individuals carrying acute cardiac, trauma, or maternity emergencies may elect to transport patients directly in private vehicles.
            Without sirens, dedicated emergency liveries, or police escorts, these vehicles get stranded in regular traffic jams.
          </p>
          <p>
            EmergencyPass investigates a software-coordinated, opt-in mutual awareness mesh that does not require installing specialized hardware on civilian vehicles.
          </p>
        </section>

        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-red-600" />
            Corridor Focus: Thiruvananthapuram
          </h2>
          <p>
            The prototype models a specific corridor in <strong>Thiruvananthapuram, Kerala</strong> (centering around lat: {DEMO_CENTER.latitude}, lon: {DEMO_CENTER.longitude}),
            running from the southern approaches (Karamana / Pappanamcode) northward through Thampanoor to the medical care center at Sample Hospital 1.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-semibold text-slate-900 block mb-1">Road User Yield Radius</span>
              <span className="text-2xl font-black text-amber-600">{ROAD_USER_NOTIFICATION_RADIUS_METERS} meters</span>
              <p className="text-xs text-slate-500 mt-1">Alerts opted-in commuters directly ahead of the transit vehicle.</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-semibold text-slate-900 block mb-1">Police Station Notification Horizon</span>
              <span className="text-2xl font-black text-blue-600">{POLICE_NOTIFICATION_RADIUS_METERS} meters</span>
              <p className="text-xs text-slate-500 mt-1">Alerts police stations whose jurisdiction borders the travel route.</p>
            </div>
          </div>
        </section>

        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-600" />
            Safety and Verification Principles
          </h2>
          <ul className="space-y-2 list-disc list-inside text-slate-600">
            <li>Vehicles must be verified by administrators prior to trip activation.</li>
            <li>Single active trip constraint enforced with immediate database transactions.</li>
            <li>Road user alerts strictly condition yielding on safety: "Stay alert and give way only when safe and lawful."</li>
            <li>Every police notice prominently clarifies: "Demo notification. Not a replacement for emergency services."</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
