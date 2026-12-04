import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { RoadUserAlert, ROAD_USER_ALERT_DISCLAIMER, DEMO_CENTER, DEMO_ROUTE_POLYLINE } from '@emergency-pass/shared';
import { vehicleIcon, roadUserAlertIcon } from '../../utils/mapIcons';
import {
  Bell,
  BellOff,
  ShieldCheck,
  AlertTriangle,
  Compass,
  Navigation,
  Clock,
  ShieldAlert,
  Loader2,
  CheckCircle2
} from 'lucide-react';

export default function RoadUserDashboard() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [isOptedIn, setIsOptedIn] = useState<boolean>(user?.isOptedIn ?? true);
  const [activeAlert, setActiveAlert] = useState<RoadUserAlert | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggleLoading, setToggleLoading] = useState(false);

  // Fetch active alert
  const fetchActiveAlert = async () => {
    try {
      const res = await fetch('/api/alerts/active');
      const data = await res.json();
      if (res.ok) {
        setActiveAlert(data.alert || null);
      }
    } catch {
      // Polling or network failure
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveAlert();
    // Poll every 4 seconds as fallback to SSE
    const interval = setInterval(fetchActiveAlert, 4000);
    return () => clearInterval(interval);
  }, []);

  // SSE stream for real-time alerts
  useEffect(() => {
    const eventSource = new EventSource('/api/stream/events');

    eventSource.addEventListener('ROAD_USER_ALERT', (e: any) => {
      try {
        const data = JSON.parse(e.data);
        setActiveAlert(data);
        showToast('SAFE-YIELD ALERT: Emergency vehicle approaching!', 'warning');
      } catch {}
    });

    eventSource.addEventListener('ROAD_USER_ALERT_EXPIRED', () => {
      setActiveAlert(null);
      showToast('Corridor clearance complete. Resume normal transit.', 'info');
    });

    eventSource.addEventListener('NOTIFICATIONS_TERMINATED', () => {
      setActiveAlert(null);
    });

    return () => {
      eventSource.close();
    };
  }, []);

  const handleToggleOptIn = async () => {
    setToggleLoading(true);
    const newStatus = !isOptedIn;
    try {
      const res = await fetch('/api/alerts/opt-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isOptedIn: newStatus })
      });
      const data = await res.json();
      if (res.ok) {
        setIsOptedIn(newStatus);
        showToast(data.message, 'success');
        refreshUser();
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to update opt-in state', 'error');
    } finally {
      setToggleLoading(false);
    }
  };

  const vehicleLat = activeAlert?.trip?.currentLatitude || DEMO_ROUTE_POLYLINE[5][0];
  const vehicleLng = activeAlert?.trip?.currentLongitude || DEMO_ROUTE_POLYLINE[5][1];
  const roadUserLat = 8.4910;
  const roadUserLng = 76.9590;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Header & Opt-In Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Commuter Portal</span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
            Safe-Yield Road User Portal
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Thiruvananthapuram Emergency Corridor Awareness Mesh
          </p>
        </div>

        {/* Opt-in switch */}
        <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2">
            {isOptedIn ? (
              <Bell className="w-4 h-4 text-emerald-600" />
            ) : (
              <BellOff className="w-4 h-4 text-slate-400" />
            )}
            <span className="text-xs font-bold text-slate-800">
              {isOptedIn ? 'Opted In to Alerts' : 'Alerts Disabled'}
            </span>
          </div>
          <button
            type="button"
            disabled={toggleLoading}
            onClick={handleToggleOptIn}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-sm ${
              isOptedIn
                ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            {toggleLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            {isOptedIn ? 'Opt Out' : 'Opt In Now'}
          </button>
        </div>
      </div>

      {/* Main Alert Card / Clear State */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <Loader2 className="w-8 h-8 animate-spin text-amber-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-600">Connecting to live corridor stream...</p>
        </div>
      ) : activeAlert ? (
        /* LIVE ALERT ACTIVE */
        <div className="space-y-6">
          <div className="bg-amber-500 text-slate-950 p-6 rounded-3xl border-2 border-amber-600 shadow-xl space-y-4 animate-in fade-in">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950 text-white text-xs font-black uppercase tracking-wider animate-pulse">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                ACTIVE SAFE-YIELD ADVISORY
              </span>
              <span className="text-xs font-bold bg-amber-400/80 px-2.5 py-1 rounded-lg text-slate-900 font-mono">
                HORIZON &le; 300m
              </span>
            </div>

            {/* Crucial Safe-Yield Text Banner */}
            <div className="p-4 bg-white/95 rounded-2xl border border-amber-600/40 text-center shadow-inner">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800 block mb-1">
                Mandatory Driving Instruction
              </span>
              <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                "{ROAD_USER_ALERT_DISCLAIMER}"
              </p>
            </div>

            {/* Telemetry Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white/90 p-3 rounded-2xl border border-amber-400">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Distance</span>
                <span className="text-xl font-black text-slate-900">
                  {activeAlert.distanceMeters} m
                </span>
                <span className="text-[10px] text-slate-500 block">Approaching</span>
              </div>

              <div className="bg-white/90 p-3 rounded-2xl border border-amber-400">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Direction</span>
                <span className="text-xl font-black text-slate-900">
                  {activeAlert.direction}
                </span>
                <span className="text-[10px] text-slate-500 block">Compass Heading</span>
              </div>

              <div className="bg-white/90 p-3 rounded-2xl border border-amber-400">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Trip ETA</span>
                <span className="text-xl font-black text-slate-900">
                  {Math.round((activeAlert.trip?.estimatedEtaSeconds || 600) / 60)} min
                </span>
                <span className="text-[10px] text-slate-500 block">Estimated (demo)</span>
              </div>

              <div className="bg-white/90 p-3 rounded-2xl border border-amber-400">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Alert Expiry</span>
                <span className="text-base font-black text-slate-900">
                  {new Date(activeAlert.expiresAt).toLocaleTimeString()}
                </span>
                <span className="text-[10px] text-slate-500 block">Auto-clears</span>
              </div>
            </div>
          </div>

          {/* Simple Alert Map */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-900 text-white text-xs font-bold flex items-center justify-between">
              <span>Proximity Map: Vehicle & Commuter Location</span>
              <span className="text-amber-400">Yield when lawful and safe</span>
            </div>
            <div className="h-80 w-full">
              <MapContainer
                center={[vehicleLat, vehicleLng]}
                zoom={15}
                style={{ height: '100%', width: '100%' }}
                scrollWheelZoom={false}
              >
                <TileLayer
                  attribution='&copy; OpenStreetMap'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Polyline positions={DEMO_ROUTE_POLYLINE} pathOptions={{ color: '#dc2626', weight: 4 }} />
                <Marker position={[vehicleLat, vehicleLng]} icon={vehicleIcon}>
                  <Popup>Emergency Vehicle Approaching</Popup>
                </Marker>
                <Marker position={[roadUserLat, roadUserLng]} icon={roadUserAlertIcon}>
                  <Popup>Your Opted-In Position</Popup>
                </Marker>
              </MapContainer>
            </div>
          </div>
        </div>
      ) : (
        /* CALM STATE: NO ALERT ACTIVE */
        <div className="bg-white rounded-3xl p-12 border border-slate-200 shadow-sm text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900">Corridor Clear</h2>
            <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
              There are no active emergency transit vehicles within your 300-meter corridor horizon.
            </p>
          </div>

          <div className="max-w-md mx-auto p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 text-left space-y-1">
            <div className="font-bold text-slate-800">Operational Notice:</div>
            <div>&bull; You are currently opted-in. You will be alerted instantly if an emergency vehicle approaches.</div>
            <div>&bull; Always drive safely and respect standard traffic signals.</div>
          </div>
        </div>
      )}
    </div>
  );
}
