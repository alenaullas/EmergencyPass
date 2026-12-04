import React from 'react';
import { AlertTriangle, ShieldAlert, CheckCircle2, XCircle } from 'lucide-react';
import { ROAD_USER_ALERT_DISCLAIMER, POLICE_NOTICE_DISCLAIMER } from '@emergency-pass/shared';

export default function SafetyLimitations() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-10">
      <div className="border-b border-slate-200 pb-6">
        <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Crucial Legal & Practical Terms</span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
          Safety Protocols & System Limitations
        </h1>
        <p className="mt-2 text-slate-600 text-sm">
          Please carefully review the regulatory constraints and operational principles of this demonstration.
        </p>
      </div>

      <div className="space-y-6">
        {/* Core Disclaimers Card */}
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-7 h-7 text-amber-700 shrink-0" />
            <h2 className="text-lg font-bold text-amber-950">Statutory Notice & Disclaimers</h2>
          </div>
          <div className="space-y-3 text-sm text-amber-900">
            <div className="p-3 bg-white/80 rounded-xl border border-amber-200">
              <strong className="block text-slate-900 font-bold mb-1">Standard Road User Advisory:</strong>
              <p className="font-mono text-xs font-semibold text-red-700">"{ROAD_USER_ALERT_DISCLAIMER}"</p>
            </div>
            <div className="p-3 bg-white/80 rounded-xl border border-amber-200">
              <strong className="block text-slate-900 font-bold mb-1">Standard Law Enforcement Notice:</strong>
              <p className="font-mono text-xs font-semibold text-blue-800">"{POLICE_NOTICE_DISCLAIMER}"</p>
            </div>
          </div>
        </div>

        {/* What EmergencyPass Is vs Is Not */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              What EmergencyPass Is
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">&bull;</span>
                An informational corridor awareness prototype.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">&bull;</span>
                An opt-in coordination layer for polite and safe yielding.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">&bull;</span>
                A direct triage link to the receiving hospital to minimize reception handover delays.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">&bull;</span>
                An automated jurisdiction awareness signal for police stations along the path.
              </li>
            </ul>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2 text-rose-700">
              <XCircle className="w-5 h-5 text-rose-600" />
              What EmergencyPass Is NOT
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-rose-500 font-bold">&bull;</span>
                NOT an emergency dispatch service (Call 108 for ambulances or 112 for police).
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-500 font-bold">&bull;</span>
                Does NOT confer right of way or exemption from red lights or speed limits.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-500 font-bold">&bull;</span>
                Does NOT instruct road users to break laws, violate red signals, or mount footpaths.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-500 font-bold">&bull;</span>
                NOT a guarantee of clear roads or police escorts.
              </li>
            </ul>
          </div>
        </div>

        {/* Operational Safe Driving Guidelines */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3 text-sm text-slate-600 leading-relaxed">
          <h3 className="text-base font-bold text-slate-900">Safety Rules for Drivers & Commuters</h3>
          <p>
            <strong>For Private Drivers:</strong> Hazardous driving, running red lights, excessive speeding, or intimidation of other road users is strictly forbidden and illegal.
            The emergency pass acts solely to broadcast anticipated routing, not to grant immunity.
          </p>
          <p>
            <strong>For Surrounding Commuters:</strong> Only adjust lane positioning or yield when you can do so smoothly, without endangering motorcyclists, pedestrians, or adjacent vehicles.
            If yielding would cause hazard or violates a red signal, remain stationary until safe.
          </p>
        </div>
      </div>
    </div>
  );
}
