import React, { useState, useEffect } from 'react';
import { Trip } from '@emergency-pass/shared';
import { useToast } from '../../context/ToastContext';
import {
  History,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  Calendar,
  Loader2
} from 'lucide-react';

export default function DriverHistory() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    fetch('/api/trips/history')
      .then(res => res.json())
      .then(data => setTrips(data.trips || []))
      .catch(() => showToast('Failed to load trip history', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Completed / Arrived
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Cancelled
          </span>
        );
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 animate-pulse">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            In Transit (Active)
          </span>
        );
      default:
        return <span className="text-xs font-bold text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <span className="text-xs font-bold text-red-600 uppercase tracking-wider">Log & Auditing</span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Driver Trip History</h1>
        <p className="text-sm text-slate-600 mt-1">Past emergency corridor activations and resolutions.</p>
      </div>

      {loading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <Loader2 className="w-6 h-6 animate-spin text-red-600 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Loading trip logs...</p>
        </div>
      ) : trips.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Trip History Found</h3>
          <p className="text-sm text-slate-500 mt-1">You have not activated any emergency corridor trips yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 text-left">Trip ID</th>
                  <th className="px-6 py-4 text-left">Destination Hospital</th>
                  <th className="px-6 py-4 text-left">Status</th>
                  <th className="px-6 py-4 text-left">Started At</th>
                  <th className="px-6 py-4 text-left">Ended At</th>
                  <th className="px-6 py-4 text-left">Details / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trips.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-slate-800">
                      {t.id.substring(0, 12)}...
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {t.hospitalId}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(t.status)}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {new Date(t.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {t.endedAt ? new Date(t.endedAt).toLocaleString() : '—'}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {t.cancelReason ? (
                        <span className="text-rose-700 font-medium">{t.cancelReason}</span>
                      ) : (
                        <span>Hospital: {t.hospitalStatus}</span>
                      )}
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
