import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/ConfirmModal';
import { PoliceNotification, POLICE_NOTICE_DISCLAIMER, DEMO_ROUTE_POLYLINE } from '@emergency-pass/shared';
import { vehicleIcon, policeNotifiedIcon } from '../../utils/mapIcons';
import {
  ShieldAlert,
  ShieldCheck,
  Building2,
  Clock,
  Car,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Radio,
  FileCheck,
  Loader2
} from 'lucide-react';

export default function PoliceDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState<PoliceNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'incoming' | 'active' | 'history'>('incoming');

  // Confirmation modal state
  const [selectedNotif, setSelectedNotif] = useState<PoliceNotification | null>(null);
  const [modalType, setModalType] = useState<'acknowledge' | 'clear' | null>(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/police/notifications');
      const data = await res.json();
      if (res.ok) {
        setNotifications(data.notifications || []);
      }
    } catch {
      showToast('Failed to load police notifications', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 4000);
    return () => clearInterval(interval);
  }, []);

  // SSE Stream for real-time dispatch notices
  useEffect(() => {
    const eventSource = new EventSource('/api/stream/events');

    eventSource.addEventListener('POLICE_NOTIFIED', () => {
      showToast('POLICE DISPATCH: New emergency transit corridor in jurisdiction (within 3km)!', 'warning');
      fetchNotifications();
    });

    eventSource.addEventListener('TRIP_LOCATION_UPDATED', () => {
      fetchNotifications();
    });

    eventSource.addEventListener('POLICE_NOTIFICATION_EXPIRED', () => {
      fetchNotifications();
    });

    eventSource.addEventListener('NOTIFICATIONS_TERMINATED', () => {
      fetchNotifications();
    });

    return () => {
      eventSource.close();
    };
  }, []);

  const handleAcknowledge = async () => {
    if (!selectedNotif) return;
    try {
      const res = await fetch(`/api/police/notifications/${selectedNotif.id}/acknowledge`, {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to acknowledge');

      showToast('Corridor notice acknowledged by station dispatch.', 'success');
      fetchNotifications();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSelectedNotif(null);
      setModalType(null);
    }
  };

  const handleClear = async () => {
    if (!selectedNotif) return;
    try {
      const res = await fetch(`/api/police/notifications/${selectedNotif.id}/clear`, {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to clear');

      showToast('Corridor notice cleared from active monitoring.', 'info');
      fetchNotifications();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSelectedNotif(null);
      setModalType(null);
    }
  };

  // Filter notifications by tab
  const incomingNotifs = notifications.filter(n => n.status === 'notified');
  const activeNotifs = notifications.filter(n => n.status === 'acknowledged');
  const historyNotifs = notifications.filter(n => n.status === 'cleared' || n.status === 'expired');

  const displayedNotifs =
    activeTab === 'incoming' ? incomingNotifs :
    activeTab === 'active' ? activeNotifs : historyNotifs;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">Law Enforcement Awareness</span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
            Police Station Corridor Feed
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Sample Police Station 1 (DEMO) &bull; 3,000 m Jurisdictional Radius
          </p>
        </div>

        <div className="flex items-center gap-2 bg-blue-50 text-blue-800 border border-blue-200 px-3 py-1.5 rounded-2xl text-xs font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping"></span>
          <span>Station SSE Stream Live</span>
        </div>
      </div>

      {/* Mandatory Statutory Notice */}
      <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-2xl flex items-center gap-3.5 text-blue-950 shadow-sm">
        <ShieldAlert className="w-6 h-6 text-blue-700 shrink-0" />
        <div className="text-sm">
          <strong className="font-bold">MANDATORY NOTICE:</strong> "{POLICE_NOTICE_DISCLAIMER}"
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('incoming')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === 'incoming'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Incoming Notices ({incomingNotifs.length})
        </button>

        <button
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
            activeTab === 'active'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Acknowledged ({activeNotifs.length})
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
          History / Cleared ({historyNotifs.length})
        </button>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-600">Loading station notices...</p>
        </div>
      ) : displayedNotifs.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <ShieldCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-800">No {activeTab} corridor notices</h3>
          <p className="text-sm text-slate-500 mt-1">
            No emergency transit corridor currently falls within your station's 3,000-meter radius in this tab.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayedNotifs.map(notif => {
            const vehLat = notif.trip?.currentLatitude || DEMO_ROUTE_POLYLINE[0][0];
            const vehLng = notif.trip?.currentLongitude || DEMO_ROUTE_POLYLINE[0][1];
            const stationLat = 8.5200;
            const stationLng = 76.9380;

            return (
              <div
                key={notif.id}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  {/* Card Header */}
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2.5 py-1 rounded-lg">
                      {notif.id.substring(0, 14)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        notif.status === 'notified'
                          ? 'bg-blue-100 text-blue-800 border border-blue-200 animate-pulse'
                          : notif.status === 'acknowledged'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {notif.status === 'notified' ? (
                        <ShieldAlert className="w-3.5 h-3.5 text-blue-600" />
                      ) : notif.status === 'acknowledged' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                      )}
                      {notif.status.toUpperCase()}
                    </span>
                  </div>

                  {/* Telemetry Numbers */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Distance to Route</span>
                      <span className="text-xl font-black text-slate-900">
                        {notif.distanceToRouteMeters} m
                      </span>
                      <span className="text-[10px] text-blue-700 block font-semibold">&le; 3,000m corridor</span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Estimated ETA</span>
                      <span className="text-xl font-black text-slate-900">
                        {Math.round((notif.trip?.estimatedEtaSeconds || 600) / 60)} min
                      </span>
                      <span className="text-[10px] text-slate-400 block font-medium">Estimated (demo)</span>
                    </div>
                  </div>

                  {/* Vehicle Registration & Last Location Info */}
                  <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-2">
                      <Car className="w-4 h-4 text-slate-400" />
                      <strong>Vehicle Reg:</strong> {notif.vehicle?.licensePlate || 'KL-01-EM-1008 (DEMO)'}
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-400" />
                      <strong>Last Location:</strong> {notif.trip?.lastLocationUpdatedAt ? new Date(notif.trip.lastLocationUpdatedAt).toLocaleTimeString() : 'Recent'}
                    </div>
                  </div>

                  {/* Mini Corridor Map */}
                  <div className="h-44 w-full rounded-2xl overflow-hidden border border-slate-200">
                    <MapContainer
                      center={[vehLat, vehLng]}
                      zoom={14}
                      style={{ height: '100%', width: '100%' }}
                      scrollWheelZoom={false}
                    >
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      <Polyline positions={DEMO_ROUTE_POLYLINE} pathOptions={{ color: '#dc2626', weight: 4 }} />
                      <Marker position={[vehLat, vehLng]} icon={vehicleIcon} />
                      <Marker position={[stationLat, stationLng]} icon={policeNotifiedIcon} />
                    </MapContainer>
                  </div>
                </div>

                {/* Actions with confirmation */}
                <div className="pt-2 border-t border-slate-100 flex items-center gap-3">
                  {notif.status === 'notified' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNotif(notif);
                        setModalType('acknowledge');
                      }}
                      className="w-full py-2.5 rounded-xl font-bold text-xs bg-blue-600 hover:bg-blue-700 text-white transition shadow-sm flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Acknowledge Notice
                    </button>
                  ) : notif.status === 'acknowledged' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNotif(notif);
                        setModalType('clear');
                      }}
                      className="w-full py-2.5 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-900 text-white transition shadow-sm flex items-center justify-center gap-2"
                    >
                      <FileCheck className="w-4 h-4" />
                      Clear Notice
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modals */}
      <ConfirmModal
        isOpen={modalType === 'acknowledge'}
        variant="primary"
        title="Acknowledge Police Corridor Notice?"
        message={`Confirm that precinct officers are aware of the transit corridor for vehicle ${selectedNotif?.vehicle?.licensePlate || 'DEMO'}. (Remember: Demo notification, not a replacement for emergency services).`}
        confirmLabel="Acknowledge Dispatch"
        onConfirm={handleAcknowledge}
        onCancel={() => {
          setSelectedNotif(null);
          setModalType(null);
        }}
      />

      <ConfirmModal
        isOpen={modalType === 'clear'}
        variant="warning"
        title="Clear Corridor Notice?"
        message="Mark this corridor notice as cleared from the active station board."
        confirmLabel="Clear Notice"
        onConfirm={handleClear}
        onCancel={() => {
          setSelectedNotif(null);
          setModalType(null);
        }}
      />
    </div>
  );
}
