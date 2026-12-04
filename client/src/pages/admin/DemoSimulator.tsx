import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/ConfirmModal';
import {
  Sliders,
  Play,
  WifiOff,
  Clock,
  Building2,
  ShieldAlert,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Loader2
} from 'lucide-react';

export default function DemoSimulator() {
  const { showToast } = useToast();
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);

  const triggerAction = async (endpoint: string, actionName: string, body?: any) => {
    setLoadingAction(actionName);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');

      showToast(`Simulation Triggered: ${data.message}`, 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResetDatabase = async () => {
    setShowResetModal(false);
    await triggerAction('/api/admin/demo/reset', 'reset', { confirm: true });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <div>
        <span className="text-xs font-bold text-purple-700 uppercase tracking-wider">Chaos & Scenario Testing</span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
          Demo Simulation Laboratory
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Trigger live edge-case scenarios, simulate network/sensor drops, and reset state for demonstrations.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Scenario 1: Start Automated Trip */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
              <Play className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">1. Start Simulated Emergency Trip</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Launches an autonomous simulated trip with the verified demo vehicle (KL-01-EM-1008) targeting Hospital 1,
              triggering road user alerts and police notices.
            </p>
          </div>
          <button
            onClick={() => triggerAction('/api/admin/demo/start-trip', 'start-trip')}
            disabled={loadingAction === 'start-trip'}
            className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2"
          >
            {loadingAction === 'start-trip' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Activate Simulated Trip
          </button>
        </div>

        {/* Scenario 2: GPS Signal Failure */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <WifiOff className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">2. Simulate GPS Hardware Failure</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Simulates a hardware satellite drop out in transit. Broadcasts the failure event to all active corridor dashboards and logs to audit.
            </p>
          </div>
          <button
            onClick={() => triggerAction('/api/admin/demo/gps-failure', 'gps-failure')}
            disabled={loadingAction === 'gps-failure'}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2"
          >
            {loadingAction === 'gps-failure' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Inject GPS Signal Loss
          </button>
        </div>

        {/* Scenario 3: Stale Location */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">3. Simulate Stale Location (&gt;30s)</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Artificially adjusts the active vehicle's telemetry timestamp to 45 seconds ago, verifying the stale banner and road-user pause logic.
            </p>
          </div>
          <button
            onClick={() => triggerAction('/api/admin/demo/stale-location', 'stale-location')}
            disabled={loadingAction === 'stale-location'}
            className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2"
          >
            {loadingAction === 'stale-location' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Trigger Stale Telemetry
          </button>
        </div>

        {/* Scenario 4: Hospital Notification Failure */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">4. Hospital Gateway Timeout</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Simulates webhook gateway timeout communicating with hospital reception servers, testing fallback retry logic and logging audit records.
            </p>
          </div>
          <button
            onClick={() => triggerAction('/api/admin/demo/failed-hospital-notification', 'hosp-fail')}
            disabled={loadingAction === 'hosp-fail'}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2"
          >
            {loadingAction === 'hosp-fail' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Simulate Hospital Timeout
          </button>
        </div>

        {/* Scenario 5: Police Dispatch Failure */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">5. Police Dispatch Failure</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Simulates a station dispatch notification delivery failure, recording audit logs and alerting corridor operators.
            </p>
          </div>
          <button
            onClick={() => triggerAction('/api/admin/demo/failed-police-notification', 'police-fail')}
            disabled={loadingAction === 'police-fail'}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2"
          >
            {loadingAction === 'police-fail' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Simulate Police Timeout
          </button>
        </div>

        {/* Scenario 6: Reset Database with Confirmation */}
        <div className="bg-white p-6 rounded-3xl border border-red-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center">
              <RotateCcw className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">6. Clean Reset to Initial Seed</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Completely purges all active/past trips, notifications, alerts, and unverified vehicles, restoring clean demo seed data.
            </p>
          </div>
          <button
            onClick={() => setShowResetModal(true)}
            className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Demo Database...
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={showResetModal}
        variant="danger"
        title="Reset Entire Database to Seed State?"
        message="This will delete all current trips, custom registered vehicles, incident reports, and alerts. Only standard demo accounts and vehicles will remain."
        confirmLabel="Yes, Reset Database"
        onConfirm={handleResetDatabase}
        onCancel={() => setShowResetModal(false)}
      />
    </div>
  );
}
