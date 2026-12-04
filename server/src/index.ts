import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import authRoutes from './routes/auth';
import vehiclesRoutes from './routes/vehicles';
import hospitalsRoutes from './routes/hospitals';
import policeStationsRoutes from './routes/policeStations';
import tripsRoutes from './routes/trips';
import streamRoutes from './routes/stream';
import alertsRoutes from './routes/alerts';
import policeRoutes from './routes/police';
import hospitalRoutes from './routes/hospital';
import adminRoutes from './routes/admin';
import { seedIfEmpty } from './db/seed';

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;

// Trust reverse proxy (Render, Cloudflare, Nginx) so HTTPS and cookies work properly
app.set('trust proxy', 1);

// Ensure JWT_SECRET is provided in production
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable must be set in production.');
  process.exit(1);
}

app.use(cors({
  origin: true,
  credentials: true
}));
app.use(cookieParser());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehiclesRoutes);
app.use('/api/hospitals', hospitalsRoutes);
app.use('/api/police-stations', policeStationsRoutes);
app.use('/api/trips', tripsRoutes);
app.use('/api/stream', streamRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/police', policeRoutes);
app.use('/api/hospital', hospitalRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve built React client in production / single-service deployment
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));

  // SPA fallback for non-/api routes
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

if (process.env.NODE_ENV !== 'test') {
  // Ensure database schema and demo accounts exist
  seedIfEmpty();

  app.listen(PORT, () => {
    console.log(`EmergencyPass Unified Web Service listening on port ${PORT}`);
  });
}

export default app;
