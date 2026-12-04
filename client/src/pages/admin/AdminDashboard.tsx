import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/ConfirmModal';
import {
  Shield,
  FileCheck,
  AlertTriangle,
  History,
  CheckCircle2,
  XCircle,
  Car,
  Clock,
  User,
  Loader2
} from 'lucide-react';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'vehicles' | 'incidents' | 'audit'>('vehicles');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Rejection modal
  const [rejectingVehicle, setRejectingVehicle] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Incident review modal
  const [reviewingIncident, setReviewingIncident] = useState<any | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewStatus, setReviewStatus] = useState<'reviewed' | 'dismissed'>('reviewed');

  const fetchData = async () => {
    try {
      const [vRes, iRes, aRes] = await Promise.all([
        fetch('/api/admin/vehicles'),
        fetch('/api/admin/incidents'),
        fetch('/api/admin/audit-log')
      ]);

      const vData = await vRes.json();
      const iData = await iRes.json();
      const aData = await aRes.json();

      setVehicles(vData.vehicles || []);
      setIncidents(iData.incidents || []);
      setAuditLogs(aData.auditLogs || []);
    } catch {
      showToast('Failed to load admin data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApproveVehicle = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/vehicles/${id}/approve`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      showToast('Vehicle approved and verified for emergency transit!', 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Approval failed', 'error');
    }
  };

  const handleRejectVehicle = async () => {
    if (!rejectingVehicle || !rejectionReason) return;
    try {
      const res = await fetch(`/api/admin/vehicles/${rejectingVehicle.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectionReason })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      showToast('Vehicle rejected with reason recorded.', 'info');
      setRejectingVehicle(null);
      setRejectionReason('');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Rejection failed', 'error');
    }
  };

  const handleReviewIncident = async () => {
    if (!reviewingIncident || !reviewNotes) return;
    try {
      const res = await fetch(`/api/admin/incidents/${reviewingIncident.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: reviewStatus, reviewNotes })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      showToast(`Incident marked as ${reviewStatus}!`, 'success');
      setReviewingIncident(null);
      setReviewNotes('');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Incident review failed', 'error');
    }
  };

  const pendingVehicles = vehicles.filter(v => v.status === 'pending');

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <span className="text-xs font-bold text-purple-700 uppercase tracking-wider">Administration</span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Admin Oversight & Compliance</h1>
        <p className="text-xs text-slate-500 mt-1">
          Vehicle verifications, algorithmic incident flagging review, and immutable audit logs.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('vehicles')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === 'vehicles' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Car className="w-4 h-4" />
          Vehicle Queue ({pendingVehicles.length} pending)
        </button>

        <button
          onClick={() => setActiveTab('incidents')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === 'incidents' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Incident Reviews ({incidents.length})
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === 'audit' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <History className="w-4 h-4" />
          Audit Trail ({auditLogs.length})
        </button>
      </div>

      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-600">Loading admin queues...</p>
        </div>
      ) : activeTab === 'vehicles' ? (
        /* VEHICLES QUEUE */
        <div className="space-y-4">
          <h2 className="text-base font-bold text-slate-900">Vehicle Verification Queue</h2>
          {vehicles.length === 0 ? (
            <p className="text-sm text-slate-500 p-8 text-center bg-white rounded-3xl border">No registered vehicles found.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {vehicles.map(v => (
                <div key={v.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2 py-1 rounded">
                        {v.license_plate}
                      </span>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        v.status === 'verified' ? 'bg-emerald-100 text-emerald-800' :
                        v.status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {v.status.toUpperCase()}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-slate-900">{v.model} ({v.color})</h4>
                      <p className="text-xs text-slate-500">Driver: {v.driverName} ({v.driverEmail})</p>
                    </div>

                    {v.rejection_reason && (
                      <p className="text-xs text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200">
                        Reason: {v.rejection_reason}
                      </p>
                    )}
                  </div>

                  {v.status === 'pending' && (
                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
                      <button
                        onClick={() => handleApproveVehicle(v.id)}
                        className="py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition"
                      >
                        Approve & Verify
                      </button>
                      <button
                        onClick={() => {
                          setRejectingVehicle(v);
                          setRejectionReason('Documents incomplete or vehicle unfit');
                        }}
                        className="py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition"
                      >
                        Reject...
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === 'incidents' ? (
        /* INCIDENTS REVIEW */
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900">
            <strong>COMPLIANCE PRINCIPLE:</strong> Auto-flags occur when 3 or more activations or cancellations occur in 24 hours.
            A flag is an investigative indicator, <span className="font-semibold underline">not definitive proof of abuse</span>. Review each with context.
          </div>

          {incidents.length === 0 ? (
            <p className="text-sm text-slate-500 p-8 text-center bg-white rounded-3xl border">No flagged incidents recorded.</p>
          ) : (
            <div className="space-y-3">
              {incidents.map(inc => (
                <div key={inc.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700">{inc.id}</span>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        inc.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                        inc.status === 'reviewed' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {inc.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">{inc.reason}</p>
                    <p className="text-xs text-slate-500">
                      User: {inc.userName} ({inc.userEmail}) &bull; Date: {new Date(inc.created_at).toLocaleString()}
                    </p>
                    {inc.review_notes && (
                      <p className="text-xs text-slate-700 bg-slate-50 p-2 rounded-lg border mt-2">
                        <strong>Review Note:</strong> {inc.review_notes} (by {inc.reviewerName || 'Admin'})
                      </p>
                    )}
                  </div>

                  {inc.status === 'pending' && (
                    <button
                      onClick={() => {
                        setReviewingIncident(inc);
                        setReviewNotes('Reviewed trip logs. Legitimate patient transfer requirements verified.');
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition shrink-0"
                    >
                      Review Incident
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* AUDIT LOG */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 text-left">Action</th>
                  <th className="px-6 py-4 text-left">Actor Role</th>
                  <th className="px-6 py-4 text-left">Target</th>
                  <th className="px-6 py-4 text-left">Metadata</th>
                  <th className="px-6 py-4 text-left">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50 transition text-xs">
                    <td className="px-6 py-3.5 font-bold font-mono text-slate-900">{log.action}</td>
                    <td className="px-6 py-3.5 capitalize font-medium text-slate-700">{log.actor_role}</td>
                    <td className="px-6 py-3.5 font-mono text-slate-600">{log.target_type}:{log.target_id.substring(0, 10)}</td>
                    <td className="px-6 py-3.5 text-slate-500 font-mono max-w-xs truncate">{log.metadata || '—'}</td>
                    <td className="px-6 py-3.5 text-slate-500">{new Date(log.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reject Vehicle Modal */}
      {rejectingVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Reject Vehicle Verification</h3>
            <p className="text-xs text-slate-600">Provide an explicit rejection rationale for {rejectingVehicle.license_plate}:</p>
            <textarea
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-red-500 focus:outline-none"
              rows={3}
            />
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setRejectingVehicle(null)}
                className="px-4 py-2 rounded-lg border text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectVehicle}
                className="px-4 py-2 rounded-lg bg-rose-600 text-sm font-bold text-white hover:bg-rose-700"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Incident Review Modal */}
      {reviewingIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Review Auto-Flagged Incident</h3>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase block">Review Disposition</label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setReviewStatus('reviewed')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                    reviewStatus === 'reviewed' ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  Mark Reviewed
                </button>
                <button
                  type="button"
                  onClick={() => setReviewStatus('dismissed')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                    reviewStatus === 'dismissed' ? 'bg-slate-200 border-slate-400 text-slate-900' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  Dismiss Flag
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 uppercase block mb-1">Supervisor Review Notes *</label>
              <textarea
                value={reviewNotes}
                onChange={e => setReviewNotes(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-purple-500 focus:outline-none"
                rows={3}
                placeholder="Document verification findings..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setReviewingIncident(null)}
                className="px-4 py-2 rounded-lg border text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleReviewIncident}
                className="px-4 py-2 rounded-lg bg-purple-600 text-sm font-bold text-white hover:bg-purple-700"
              >
                Save Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
