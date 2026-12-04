import React, { useState, useEffect } from 'react';
import { RoadUserAlert } from '@emergency-pass/shared';
import { useToast } from '../../context/ToastContext';
import {
  Bell,
  Clock,
  Navigation,
  Compass,
  CheckCircle2,
  XCircle,
  Loader2
} from 'lucide-react';

export default function RoadUserHistory() {
  const [alerts, setAlerts] = useState<RoadUserAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    fetch('/api/alerts/history')
      .then(res => res.json())
      .then(data => setAlerts(data.alerts || []))
      .catch(() => showToast('Failed to load alert history', 'error'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Historical Logs</span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Road User Alert History</h1>
        <p className="text-sm text-slate-600 mt-1">Past safe-yield notices delivered to your profile.</p>
      </div>

      {loading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Loading alert logs...</p>
        </div>
      ) : alerts.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Past Alerts</h3>
          <p className="text-sm text-slate-500 mt-1">You have not received any safe-yield corridor alerts yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 text-left">Alert ID</th>
                  <th className="px-6 py-4 text-left">Distance & Direction</th>
                  <th className="px-6 py-4 text-left">Status</th>
                  <th className="px-6 py-4 text-left">Time Received</th>
                  <th className="px-6 py-4 text-left">Advisory Statement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.map(a => (
                  <tr key={a.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-slate-800">
                      {a.id.substring(0, 14)}...
                    </td>
                    <td className="px-6 py-4 text-slate-900 font-medium">
                      {a.distanceMeters} m &bull; {a.direction}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        a.status === 'sent' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {a.status === 'sent' ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        {a.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {new Date(a.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 italic max-w-xs truncate">
                      "{a.disclaimer}"
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
