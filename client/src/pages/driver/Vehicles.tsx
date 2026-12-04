import React, { useState, useEffect } from 'react';
import { useToast } from '../../context/ToastContext';
import { Vehicle } from '@emergency-pass/shared';
import {
  Car,
  PlusCircle,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';

export default function Vehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [licensePlate, setLicensePlate] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');

  const { showToast } = useToast();

  const fetchVehicles = async () => {
    try {
      const res = await fetch('/api/vehicles');
      const data = await res.json();
      if (res.ok) {
        setVehicles(data.vehicles || []);
      }
    } catch {
      showToast('Failed to load vehicles', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licensePlate || !model || !color) {
      showToast('Please fill all vehicle fields', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licensePlate, model, color })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to register vehicle');
      }

      showToast('Vehicle submitted! Awaiting administrator verification.', 'success');
      setLicensePlate('');
      setModel('');
      setColor('');
      fetchVehicles();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string, reason?: string | null) => {
    switch (status) {
      case 'verified':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Verified (Eligible for Emergency)
          </span>
        );
      case 'rejected':
        return (
          <div className="flex flex-col items-start gap-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
              <XCircle className="w-3.5 h-3.5 text-rose-600" />
              Rejected
            </span>
            {reason && (
              <span className="text-xs text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 font-medium">
                Reason: {reason}
              </span>
            )}
          </div>
        );
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Pending Verification
          </span>
        );
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <div>
        <span className="text-xs font-bold text-red-600 uppercase tracking-wider">Fleet Management</span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">My Registered Vehicles</h1>
        <p className="text-sm text-slate-600 mt-1">
          Only vehicles verified by administrators can be selected for emergency transit corridors.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Register Vehicle Form */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <PlusCircle className="w-5 h-5 text-red-600" />
            <h2 className="text-base font-bold text-slate-900">Register New Vehicle</h2>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label htmlFor="licensePlate" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                License Plate *
              </label>
              <input
                id="licensePlate"
                type="text"
                required
                placeholder="e.g. KL-01-AB-1234"
                value={licensePlate}
                onChange={e => setLicensePlate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="model" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Vehicle Model *
              </label>
              <input
                id="model"
                type="text"
                required
                placeholder="e.g. Toyota Innova / Swift"
                value={model}
                onChange={e => setModel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="color" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Color *
              </label>
              <input
                id="color"
                type="text"
                required
                placeholder="e.g. White / Silver"
                value={color}
                onChange={e => setColor(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Submit for Verification
            </button>
          </form>
        </div>

        {/* Vehicles List */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Registered Vehicles ({vehicles.length})</h2>

          {loading ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <Loader2 className="w-6 h-6 animate-spin text-red-600 mx-auto mb-2" />
              <p className="text-sm text-slate-500">Loading registered vehicles...</p>
            </div>
          ) : vehicles.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <Car className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No Vehicles Registered</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                Register your vehicle using the form to request administrator approval before starting trips.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {vehicles.map(v => (
                <div
                  key={v.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                        <Car className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-1 rounded text-slate-800">
                        {v.licensePlate}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-slate-900">{v.model}</h4>
                      <p className="text-xs text-slate-500">Color: {v.color}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    {getStatusBadge(v.status, v.rejectionReason)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
