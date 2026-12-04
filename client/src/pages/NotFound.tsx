import React from 'react';
import { Link } from 'react-router-dom';
import { Siren, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mb-6 shadow-sm">
        <Siren className="w-8 h-8" />
      </div>
      <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">404 - Page Not Found</h1>
      <p className="mt-3 text-slate-600 max-w-md text-sm">
        The corridor route or resource you are trying to access does not exist or has been redirected.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition"
      >
        <Home className="w-4 h-4" />
        Return to Home
      </Link>
    </div>
  );
}
