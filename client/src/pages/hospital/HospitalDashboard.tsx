import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/ConfirmModal';
import {
  Building2,
  Siren,
  Clock,
  CheckCircle2,
  XCircle,
  Car,
  User,
  Phone,
  Radio,
  ArrowRight,
  ShieldCheck,
  Loader2
} from 'lucide-react';

export default function HospitalDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [trips, setTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'incoming' | 'active' | 'history'>('incoming');

  // Confirmation modal state
  const [selectedTrip, setSelectedTrip] = useState<any | null>(null);
  const [modalType, setModalType] = useState<'acknowledge' | 'arrive' | null>(null);

  const fetchTrips = async () => {
    try {
      const res = await fetch('/api/hospital/trips');
      const data = await res.json();
      if (res.ok) {
        setTrips(data.trips || []);
      }
    } catch {
      showToast('Failed to load hospital emergencies', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
    const interval = setInterval(fetchTrips, 4000);
    return () => clearInterval(interval);
  }, []);

  // SSE stream for real-time triage updates
  useEffect(() => {
    const eventSource = new EventSource('/api/stream/events');

    eventSource.addEventListener('HOSPITAL_TRIP_REQUESTED', (e: any) => {
      showToast('INCOMING EMERGENCY: New patient transit notified!', 'warning');
      fetchTrips();
    });

    eventSource.addEventListener('TRIP_LOCATION_UPDATED', () => {
      fetchTrips();
    });

    eventSource.addEventListener('HOSPITAL_TRIP_CANCELLED', () => {
      showToast('Emergency transit was cancelled by driver.', 'info');
      fetchTrips();
    });

    return () => {
      eventSource.close();
    };
  }, []);

  const handleAcknowledge = async () => {
    if (!selectedTrip) return;
    try {
      const res = await fetch(`/api/hospital/trips/${selectedTrip.id}/acknowledge`, {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to acknowledge');

      showToast(`Emergency ${selectedTrip.id.substring(0, 8)} acknowledged! Triage alerted.`, 'success');
      fetchTrips();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSelectedTrip(null);
      setModalType(null);
    }
  };

  const handleArrive = async () => {
    if (!selectedTrip) return;
    try {
      const res = await fetch(`/api/hospital/trips/${selectedTrip.id}/arrive`, {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to mark arrival');

      showToast('Patient marked arrived at emergency room! Transit completed.', 'success');
      fetchTrips();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSelectedTrip(null);
      setModalType(null);
    }
  };

  // Filter trips by tab
  const incomingTrips = trips.filter(t => t.status === 'active' && t.hospitalStatus === 'requested');
  const activeTrips = trips.filter(t => t.status === 'active' && t.hospitalStatus === 'acknowledged');
  const historyTrips = trips.filter(t => t.status !== 'active');

  const displayedTrips =
    activeTab === 'incoming' ? incomingTrips :
    activeTab === 'active' ? activeTrips : historyTrips;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Hospital Triage</span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
            Emergency Receiving Center
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Live corridor ETA & inbound triage telemetry &bull; Linked Hospital: Sample Hospital 1 (DEMO)
          </p>
        </div>

        {/* Live SSE Pulse Indicator */}
        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-2xl text-xs font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-ping"></span>
          <span>Live Triage Stream Active</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('incoming')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === 'incoming'
              ? 'border-red-600 text-red-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Siren className="w-4 h-4" />
          Incoming ({incomingTrips.length})
        </button>

        <button
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === 'active'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          Active Inbound ({activeTrips.length})
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === 'history'
              ? 'border-slate-800 text-slate-900'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Clock className="w-4 h-4" />
          History ({historyTrips.length})
        </button>
      </div>

      {/* Trip Cards */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-600">Loading incoming triage feed...</p>
        </div>
      ) : displayedTrips.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-800">
            No {activeTab} Emergencies
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            {activeTab === 'incoming'
              ? 'All emergency patient transit requests have been acknowledged.'
              : 'No transit entries found in this queue.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayedTrips.map(trip => (
            <div
              key={trip.id}
              className={`bg-white rounded-3xl border p-6 shadow-sm flex flex-col justify-between space-y-5 ${
                trip.hospitalStatus === 'requested'
                  ? 'border-red-300 ring-2 ring-red-500/20'
                  : 'border-slate-200'
              }`}
            >
              <div className="space-y-4">
                {/* Header Badge */}
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2.5 py-1 rounded-lg">
                    {trip.id.substring(0, 14)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                      trip.hospitalStatus === 'requested'
                        ? 'bg-red-100 text-red-800 border border-red-200 animate-pulse'
                        : trip.hospitalStatus === 'acknowledged'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {trip.hospitalStatus === 'requested' ? (
                      <Siren className="w-3.5 h-3.5 text-red-600" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                    {trip.hospitalStatus.toUpperCase()}
                  </span>
                </div>

                {/* Telemetry Metrics */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Estimated ETA</span>
                    <span className="text-2xl font-black text-slate-900">
                      {Math.round(trip.estimatedEtaSeconds / 60)} min
                    </span>
                    <span className="text-[10px] text-slate-400 block font-medium">Estimated (demo)</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Last Location Update</span>
                    <span className="text-sm font-black text-slate-800 mt-1 block">
                      {new Date(trip.lastLocationUpdatedAt).toLocaleTimeString()}
                    </span>
                    <span className="text-[10px] text-slate-400 block font-medium">Fresh telemetry</span>
                  </div>
                </div>

                {/* Vehicle & Driver Info */}
                <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2">
                    <Car className="w-4 h-4 text-slate-400" />
                    <strong>Vehicle:</strong> {trip.vehicle?.licensePlate} ({trip.vehicle?.model}, {trip.vehicle?.color})
                  </div>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-400" />
                    <strong>Driver:</strong> {trip.driver?.name} ({trip.driver?.phone || 'No phone'})
                  </div>
                </div>
              </div>

              {/* Action Buttons with confirmation */}
              {trip.status === 'active' && (
                <div className="pt-2 border-t border-slate-100 flex items-center gap-3">
                  {trip.hospitalStatus === 'requested' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTrip(trip);
                        setModalType('acknowledge');
                      }}
                      className="w-full py-3 rounded-2xl font-bold text-xs bg-red-600 hover:bg-red-700 text-white transition shadow-sm flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Acknowledge Emergency
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTrip(trip);
                        setModalType('arrive');
                      }}
                      className="w-full py-3 rounded-2xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Patient Arrived
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Modals */}
      <ConfirmModal
        isOpen={modalType === 'acknowledge'}
        variant="primary"
        title="Acknowledge Inbound Emergency?"
        message={`Confirm triage readiness for vehicle ${selectedTrip?.vehicle?.licensePlate}. The driver and corridor will be informed that hospital staff are prepared.`}
        confirmLabel="Acknowledge Request"
        onConfirm={handleAcknowledge}
        onCancel={() => {
          setSelectedTrip(null);
          setModalType(null);
        }}
      />

      <ConfirmModal
        isOpen={modalType === 'arrive'}
        variant="primary"
        title="Confirm Patient Arrival at Emergency Room?"
        message={`Mark vehicle ${selectedTrip?.vehicle?.licensePlate} arrived. This completes the emergency transit corridor.`}
        confirmLabel="Mark Arrived"
        onConfirm={handleArrive}
        onCancel={() => {
          setSelectedTrip(null);
          setModalType(null);
        }}
      />
    </div>
  );
}
