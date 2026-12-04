import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

// Static & Auth pages
import Landing from './pages/Landing';
import About from './pages/About';
import SafetyLimitations from './pages/SafetyLimitations';
import Privacy from './pages/Privacy';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

// Driver pages
import DriverDashboard from './pages/driver/DriverDashboard';
import Vehicles from './pages/driver/Vehicles';
import DriverHistory from './pages/driver/DriverHistory';

// Road user pages
import RoadUserDashboard from './pages/roadUser/RoadUserDashboard';
import RoadUserHistory from './pages/roadUser/RoadUserHistory';

// Hospital & Police pages
import HospitalDashboard from './pages/hospital/HospitalDashboard';
import PoliceDashboard from './pages/police/PoliceDashboard';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import DemoSimulator from './pages/admin/DemoSimulator';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Landing />} />
              <Route path="about" element={<About />} />
              <Route path="safety" element={<SafetyLimitations />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />

              {/* Driver Portal */}
              <Route
                path="driver"
                element={
                  <ProtectedRoute allowedRoles={['driver']}>
                    <DriverDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="driver/vehicles"
                element={
                  <ProtectedRoute allowedRoles={['driver']}>
                    <Vehicles />
                  </ProtectedRoute>
                }
              />
              <Route
                path="driver/history"
                element={
                  <ProtectedRoute allowedRoles={['driver']}>
                    <DriverHistory />
                  </ProtectedRoute>
                }
              />

              {/* Road User Portal */}
              <Route
                path="road-user"
                element={
                  <ProtectedRoute allowedRoles={['roadUser']}>
                    <RoadUserDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="road-user/history"
                element={
                  <ProtectedRoute allowedRoles={['roadUser']}>
                    <RoadUserHistory />
                  </ProtectedRoute>
                }
              />

              {/* Hospital Portal */}
              <Route
                path="hospital"
                element={
                  <ProtectedRoute allowedRoles={['hospital', 'admin']}>
                    <HospitalDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Police Portal */}
              <Route
                path="police"
                element={
                  <ProtectedRoute allowedRoles={['police', 'admin']}>
                    <PoliceDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Admin Portal */}
              <Route
                path="admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin/demo"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DemoSimulator />
                  </ProtectedRoute>
                }
              />

              {/* Catch-all 404 */}
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
