import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/ConfirmModal';
import {
  Trip,
  Vehicle,
  Hospital,
  PoliceStation,
  DEMO_ROUTE_POLYLINE,
  DEMO_CENTER,
  POLICE_NOTIFICATION_RADIUS_METERS
} from '@emergency-pass/shared';
import {
  vehicleIcon,
  hospitalIcon,
  policeNotifiedIcon,
  policeOutOfRangeIcon
} from '../../utils/mapIcons';
import {
  Siren,
  AlertTriangle,
  Play,
  XCircle,
  CheckCircle2,
  Navigation,
  Compass,
  Building2,
  Car,
  Clock,
  Radio,
  RefreshCw,
  LocateFixed,
  ShieldAlert,
  Loader2
} from 'lucide-react';

function MapController({ center, zoom }: { center: [number, number]; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom || map.getZoom());
  }, [center, map, zoom]);
  return null;
}

export default function DriverDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  // State
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [policeStations, setPoliceStations] = useState<PoliceStation[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>('');
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);

  // Tracking & Mode
  const [isDemoMode, setIsDemoMode] = useState<boolean>(true);
  const [liveAccuracy, setLiveAccuracy] = useState<number | null>(null);
  const [lastUpdateSecondsAgo, setLastUpdateSecondsAgo] = useState<number>(0);
  const [liveGpsError, setLiveGpsError] = useState<string | null>(null);

  // Modals
  const [showStartModal, setShowStartModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);

  // Refs for timers
  const demoIntervalRef = useRef<any>(null);
  const watchPositionIdRef = useRef<number | null>(null);
  const staleTimerRef = useRef<any>(null);

  // Fetch initial data
  const loadData = async () => {
    try {
      const [vehRes, hospRes, psRes, tripRes] = await Promise.all([
        fetch('/api/vehicles'),
        fetch(`/api/hospitals?lat=${DEMO_CENTER.latitude}&lng=${DEMO_CENTER.longitude}`),
        fetch(`/api/police-stations?lat=${DEMO_CENTER.latitude}&lng=${DEMO_CENTER.longitude}`),
        fetch('/api/trips/active')
      ]);

      const vehData = await vehRes.json();
      const hospData = await hospRes.json();
      const psData = await psRes.json();
      const tripData = await tripRes.json();

      setVehicles(vehData.vehicles || []);
      setHospitals(hospData.hospitals || []);
      setPoliceStations(psData.stations || []);

      if (vehData.vehicles && vehData.vehicles.length > 0) {
        // Prefer first verified vehicle
        const verified = vehData.vehicles.find((v: Vehicle) => v.status === 'verified');
        setSelectedVehicleId(verified ? verified.id : vehData.vehicles[0].id);
      }

      if (hospData.hospitals && hospData.hospitals.length > 0) {
        setSelectedHospitalId(hospData.hospitals[0].id);
      }

      if (tripData.trip) {
        setActiveTrip(tripData.trip);
        setIsDemoMode(tripData.trip.isDemo);
      }
    } catch {
      showToast('Failed to load dashboard data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Monitor stale seconds count
  useEffect(() => {
    staleTimerRef.current = setInterval(() => {
      if (activeTrip?.lastLocationUpdatedAt) {
        const diff = Math.floor((Date.now() - new Date(activeTrip.lastLocationUpdatedAt).getTime()) / 1000);
        setLastUpdateSecondsAgo(diff);
      }
    }, 1000);
    return () => clearInterval(staleTimerRef.current);
  }, [activeTrip?.lastLocationUpdatedAt]);

  // Handle Location Tracking when trip is active
  useEffect(() => {
    if (!activeTrip || activeTrip.status !== 'active') {
      // Clear all timers
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      if (watchPositionIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchPositionIdRef.current);
        watchPositionIdRef.current = null;
      }
      return;
    }

    if (isDemoMode) {
      // Stop live GPS if active
      if (watchPositionIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchPositionIdRef.current);
        watchPositionIdRef.current = null;
      }

      let currentIdx = activeTrip.currentWaypointIndex;
      const polyline = activeTrip.routePolyline || DEMO_ROUTE_POLYLINE;

      // Throttle step updates to every 4 seconds
      demoIntervalRef.current = setInterval(async () => {
        if (currentIdx < polyline.length - 1) {
          currentIdx += 1;
          const nextCoord = polyline[currentIdx];
          const remainingWaypoints = polyline.length - 1 - currentIdx;
          const etaSecs = remainingWaypoints * 25; // 25s per point demo speed

          try {
            const res = await fetch(`/api/trips/${activeTrip.id}/location`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                latitude: nextCoord[0],
                longitude: nextCoord[1],
                heading: 320,
                speed: 48,
                waypointIndex: currentIdx,
                etaSeconds: etaSecs
              })
            });
            const data = await res.json();
            if (res.ok && data.trip) {
              setActiveTrip(data.trip);
            }
          } catch {
            // Error handling
          }
        } else {
          // Reached destination! Prompt driver to complete
          clearInterval(demoIntervalRef.current);
        }
      }, 4000);

      return () => {
        if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      };
    } else {
      // LIVE Browser Geolocation Mode
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);

      if (!('geolocation' in navigator)) {
        setLiveGpsError('Browser geolocation is not supported on this device');
        return;
      }

      setLiveGpsError(null);
      let lastPushTime = 0;

      watchPositionIdRef.current = navigator.geolocation.watchPosition(
        async (position) => {
          const now = Date.now();
          setLiveAccuracy(Math.round(position.coords.accuracy));
          setLiveGpsError(null);

          // Throttle updates to at least 4 seconds
          if (now - lastPushTime >= 4000) {
            lastPushTime = now;
            try {
              const res = await fetch(`/api/trips/${activeTrip.id}/location`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  latitude: position.coords.latitude,
                  longitude: position.coords.longitude,
                  heading: position.coords.heading || undefined,
                  speed: position.coords.speed ? Math.round(position.coords.speed * 3.6) : undefined
                })
              });
              const data = await res.json();
              if (res.ok && data.trip) {
                setActiveTrip(data.trip);
              }
            } catch {
              // Location push failed
            }
          }
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            setLiveGpsError('Geolocation access was denied by browser. Never falling back to simulated data silently.');
          } else if (error.code === error.TIMEOUT) {
            setLiveGpsError('Browser geolocation timed out. Check location sensors.');
          } else {
            setLiveGpsError(`Geolocation error: ${error.message}`);
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 3000
        }
      );

      return () => {
        if (watchPositionIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchPositionIdRef.current);
          watchPositionIdRef.current = null;
        }
      };
    }
  }, [activeTrip?.id, activeTrip?.status, isDemoMode]);

  // Start Trip
  const handleStartTrip = async () => {
    setShowStartModal(false);
    try {
      const res = await fetch('/api/trips/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: selectedVehicleId,
          hospitalId: selectedHospitalId,
          idempotencyKey: `trip-${Date.now()}`,
          isDemo: isDemoMode
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to start trip');
      }

      setActiveTrip(data.trip);
      showToast('Emergency Corridor activated! Road users & Police alerted.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Cancel Trip
  const handleCancelTrip = async () => {
    setShowCancelModal(false);
    if (!activeTrip) return;
    try {
      const res = await fetch(`/api/trips/${activeTrip.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Cancelled by driver' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to cancel');

      setActiveTrip(null);
      showToast('Emergency trip cancelled. All alerts expired.', 'info');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Complete Trip
  const handleCompleteTrip = async () => {
    setShowCompleteModal(false);
    if (!activeTrip) return;
    try {
      const res = await fetch(`/api/trips/${activeTrip.id}/complete`, {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to complete');

      setActiveTrip(null);
      showToast('Patient safely arrived at hospital! Trip completed.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Checks for Start button validity
  const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);
  const selectedHospital = hospitals.find(h => h.id === selectedHospitalId);

  let disableReason = '';
  if (!selectedVehicleId) disableReason = 'No vehicle selected';
  else if (selectedVehicle?.status !== 'verified') {
    disableReason = `Selected vehicle is ${selectedVehicle?.status || 'unverified'}. Admin approval required.`;
  } else if (!selectedHospitalId) disableReason = 'No destination hospital selected';
  else if (activeTrip?.status === 'active') disableReason = 'An emergency trip is already in progress';

  const isStartDisabled = Boolean(disableReason);

  // Coordinates
  const currentPos: [number, number] = activeTrip
    ? [activeTrip.currentLatitude, activeTrip.currentLongitude]
    : [DEMO_ROUTE_POLYLINE[0][0], DEMO_ROUTE_POLYLINE[0][1]];

  const destPos: [number, number] = selectedHospital
    ? [selectedHospital.latitude, selectedHospital.longitude]
    : [DEMO_CENTER.latitude, DEMO_CENTER.longitude];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Title & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <span className="text-xs font-bold text-red-600 uppercase tracking-wider">Driver Control</span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
            Emergency Corridor Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Thiruvananthapuram Arterial Rapid Yield Corridor &bull; Sample Data DEMO
          </p>
        </div>

        {/* Live vs Demo Toggle */}
        <div className="flex items-center gap-3 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
          <button
            type="button"
            disabled={activeTrip !== null}
            onClick={() => setIsDemoMode(true)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              isDemoMode
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            DEMO Simulator
          </button>
          <button
            type="button"
            disabled={activeTrip !== null}
            onClick={() => setIsDemoMode(false)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              !isDemoMode
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LocateFixed className="w-3.5 h-3.5" />
            LIVE Browser GPS
          </button>
        </div>
      </div>

      {/* Stale Location Warning Indicator */}
      {activeTrip && lastUpdateSecondsAgo > 30 && (
        <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-2xl flex items-center justify-between text-amber-900 animate-pulse">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0" />
            <div>
              <strong className="text-sm font-bold block">Location Stale Warning (&gt;30s)</strong>
              <span className="text-xs text-amber-800">
                Last update received {lastUpdateSecondsAgo} seconds ago. Road users will pause alerting until fresh location resumes.
              </span>
            </div>
          </div>
          <span className="text-xs font-mono font-bold bg-amber-200 px-2.5 py-1 rounded-lg">
            STALE: {lastUpdateSecondsAgo}s
          </span>
        </div>
      )}

      {/* Live GPS Error Warning (Never silently fall back!) */}
      {!isDemoMode && liveGpsError && (
        <div className="p-4 bg-red-50 border-2 border-red-300 rounded-2xl flex items-start gap-3 text-red-900">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <strong className="font-bold text-sm block">Live Geolocation Error</strong>
            {liveGpsError}
          </div>
        </div>
      )}

      {/* Main Grid: Controls + Map */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Vehicle & Hospital Pickers & Actions */}
        <div className="space-y-6">
          {/* Active Trip Telemetry Card */}
          {activeTrip ? (
            <div className="bg-red-50 border-2 border-red-500 rounded-3xl p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-600 text-white animate-pulse">
                  <Siren className="w-3.5 h-3.5" />
                  EMERGENCY TRANSIT ACTIVE
                </span>
                {activeTrip.isDemo && (
                  <span className="text-[10px] font-mono font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded">
                    DEMO MODE
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="bg-white p-3 rounded-2xl border border-red-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase block">ETA</span>
                  <span className="text-lg font-black text-slate-900">
                    {Math.round(activeTrip.estimatedEtaSeconds / 60)} min
                  </span>
                  <span className="text-[10px] text-slate-400 block font-medium">Estimated (demo)</span>
                </div>
                <div className="bg-white p-3 rounded-2xl border border-red-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase block">Speed</span>
                  <span className="text-lg font-black text-slate-900">
                    {activeTrip.currentSpeed || 45} km/h
                  </span>
                  <span className="text-[10px] text-slate-400 block font-medium">Telemetry</span>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <div><strong>Destination:</strong> {selectedHospital?.name || activeTrip.hospitalId}</div>
                <div><strong>Hospital Status:</strong> <span className="font-semibold text-slate-800">{activeTrip.hospitalStatus}</span></div>
                <div><strong>Current Waypoint:</strong> {activeTrip.currentWaypointIndex} / {DEMO_ROUTE_POLYLINE.length - 1}</div>
              </div>

              {/* Cancel & Complete Buttons with confirmation */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(true)}
                  className="py-2.5 rounded-xl font-bold text-xs bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition shadow-sm"
                >
                  Cancel Trip
                </button>
                <button
                  type="button"
                  onClick={() => setShowCompleteModal(true)}
                  className="py-2.5 rounded-xl font-bold text-xs bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm"
                >
                  Mark Arrived
                </button>
              </div>
            </div>
          ) : (
            /* Pre-trip setup */
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
              <h2 className="text-base font-bold text-slate-900">Trip Configuration</h2>

              {/* Vehicle Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Emergency Vehicle *
                </label>
                {vehicles.length === 0 ? (
                  <p className="text-xs text-rose-600">No vehicles registered. Please register a vehicle first.</p>
                ) : (
                  <select
                    value={selectedVehicleId}
                    onChange={e => setSelectedVehicleId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-red-500 focus:outline-none"
                  >
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.licensePlate} ({v.model}) — [{v.status.toUpperCase()}]
                      </option>
                    ))}
                  </select>
                )}
                {selectedVehicle && (
                  <div className="mt-2 text-xs">
                    {selectedVehicle.status === 'verified' ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Vehicle verified & ready for emergency transit
                      </span>
                    ) : (
                      <span className="text-rose-600 font-semibold flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" />
                        Status: {selectedVehicle.status}. Administrator approval required before trip start.
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Hospital Picker with Haversine distance */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Destination Hospital *
                </label>
                <div className="space-y-2">
                  {hospitals.map(h => {
                    const isSelected = selectedHospitalId === h.id;
                    return (
                      <div
                        key={h.id}
                        onClick={() => setSelectedHospitalId(h.id)}
                        className={`p-3 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                          isSelected
                            ? 'border-red-600 bg-red-50/50 ring-1 ring-red-600'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold text-slate-900">{h.name}</div>
                          <span className="text-[11px] text-slate-500">{h.label}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-red-600">
                            {h.distanceMeters !== undefined ? `${(h.distanceMeters / 1000).toFixed(1)} km` : ''}
                          </span>
                          <span className="text-[10px] text-slate-400 block">{h.availableBeds} beds</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Large Start Emergency Button */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={isStartDisabled}
                  onClick={() => setShowStartModal(true)}
                  className={`w-full py-4 rounded-2xl font-black text-base shadow-lg transition flex items-center justify-center gap-2.5 ${
                    isStartDisabled
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                      : 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                  }`}
                >
                  <Siren className="w-5 h-5" />
                  START EMERGENCY TRIP
                </button>
                {disableReason && (
                  <p className="mt-2 text-center text-xs text-rose-600 font-semibold">
                    {disableReason}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Map & Corridor Visualization */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative">
            {/* Map Top Bar */}
            <div className="p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 font-mono">
                <Navigation className="w-4 h-4 text-red-400" />
                <span>Transit Corridor: Thiruvananthapuram</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-amber-400 font-bold">
                  {isDemoMode ? 'DEMO ROUTE (SIMULATED)' : `LIVE GPS (Accuracy: ±${liveAccuracy || '?'}m)`}
                </span>
                <span className="text-slate-400">
                  Updated: {lastUpdateSecondsAgo}s ago
                </span>
              </div>
            </div>

            {/* Leaflet Map */}
            <div className="h-[520px] w-full relative">
              <MapContainer
                center={currentPos}
                zoom={14}
                style={{ height: '100%', width: '100%' }}
                scrollWheelZoom={true}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapController center={currentPos} />

                {/* Route Polyline */}
                <Polyline
                  positions={DEMO_ROUTE_POLYLINE}
                  pathOptions={{ color: '#dc2626', weight: 6, opacity: 0.85, dashArray: '8, 8' }}
                />

                {/* Vehicle Marker */}
                <Marker position={currentPos} icon={vehicleIcon}>
                  <Popup>
                    <div className="text-xs space-y-1">
                      <strong className="text-red-700 font-bold block">Emergency Vehicle</strong>
                      <div>Plate: {selectedVehicle?.licensePlate || 'DEMO'}</div>
                      <div>Speed: {activeTrip?.currentSpeed || 45} km/h</div>
                      <div>ETA: {Math.round((activeTrip?.estimatedEtaSeconds || 720) / 60)} min (demo)</div>
                    </div>
                  </Popup>
                </Marker>

                {/* Destination Hospital Marker */}
                <Marker position={destPos} icon={hospitalIcon}>
                  <Popup>
                    <div className="text-xs space-y-1">
                      <strong className="text-emerald-700 font-bold block">{selectedHospital?.name}</strong>
                      <div>Status: Receiving Triage</div>
                      <div>Label: {selectedHospital?.label}</div>
                    </div>
                  </Popup>
                </Marker>

                {/* Police Stations Markers */}
                {policeStations.map(ps => {
                  const isInRadius = (ps.distanceMeters ?? Infinity) <= POLICE_NOTIFICATION_RADIUS_METERS;
                  return (
                    <Marker
                      key={ps.id}
                      position={[ps.latitude, ps.longitude]}
                      icon={isInRadius ? policeNotifiedIcon : policeOutOfRangeIcon}
                    >
                      <Popup>
                        <div className="text-xs space-y-1">
                          <strong className="text-blue-800 font-bold block">{ps.name}</strong>
                          <div>{ps.label}</div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                              isInRadius ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {isInRadius ? 'NOTIFIED (Within 3,000m)' : 'NOT IN RANGE (> 3,000m)'}
                          </span>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>

              {/* Map Floating Legend */}
              <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm p-3 rounded-2xl shadow-lg border border-slate-200 text-xs space-y-1.5 max-w-xs pointer-events-auto">
                <span className="font-bold text-slate-900 block border-b border-slate-100 pb-1">Corridor Legend</span>
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="w-3 h-3 rounded-full bg-red-600 inline-block shrink-0"></span>
                  <span>Emergency Vehicle</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block shrink-0"></span>
                  <span>Hospital Destination</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="w-3 h-3 rounded-full bg-blue-600 inline-block shrink-0"></span>
                  <span>Police (Notified &le; 3km)</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="w-3 h-3 rounded-full bg-slate-500 inline-block shrink-0"></span>
                  <span>Police (Out of Range &gt; 3km)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modals */}
      <ConfirmModal
        isOpen={showStartModal}
        variant="danger"
        title="Start Emergency Transit Corridor?"
        message={`This will broadcast an active emergency trip to ${selectedHospital?.name}. Nearby opted-in road users within 300m will be alerted to safely yield, and police stations within 3,000m will receive awareness dispatch notices.`}
        confirmLabel="Confirm & Start"
        onConfirm={handleStartTrip}
        onCancel={() => setShowStartModal(false)}
      />

      <ConfirmModal
        isOpen={showCancelModal}
        variant="warning"
        title="Cancel Emergency Trip?"
        message="Are you sure you want to cancel the emergency transit? This will immediately expire all road user alerts and police notices."
        confirmLabel="Yes, Cancel Trip"
        onConfirm={handleCancelTrip}
        onCancel={() => setShowCancelModal(false)}
      />

      <ConfirmModal
        isOpen={showCompleteModal}
        variant="primary"
        title="Mark Patient Arrived & Complete?"
        message="Confirm that the vehicle has arrived at the destination hospital. The corridor will be closed."
        confirmLabel="Confirm Arrival"
        onConfirm={handleCompleteTrip}
        onCancel={() => setShowCompleteModal(false)}
      />
    </div>
  );
}
