import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './utils/db.js';
import authRoutes from './routes/authRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import generateRoutes from './routes/generateRoutes.js';
import emailRoutes from './routes/emailRoutes.js';
import { serveCertificatePdf } from './controllers/generateController.js';
import { logEmailConfig } from './services/emailService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((u) => u.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/$/, '');
      if (
        allowedOrigins.length === 0 ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(cleanOrigin) ||
        cleanOrigin.endsWith('.vercel.app') ||
        cleanOrigin.endsWith('.onrender.com') ||
        cleanOrigin.includes('localhost') ||
        cleanOrigin.includes('127.0.0.1')
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/uploads/certificates/:userId/:batchId/:fileName', serveCertificatePdf);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'CertiFlow AI API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/generate', generateRoutes);
app.use('/api/generated-certificates', generateRoutes);
app.use('/api/email', emailRoutes);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

const startServer = async () => {
  // Start HTTP server first so Render's port scanner detects the open port
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`CertiFlow AI server running on port ${PORT}`);
    logEmailConfig(); // Log email config status at startup
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the other process or change PORT in .env`);
      console.error(`Windows fix: netstat -ano | findstr :${PORT}  then  taskkill /PID <pid> /F`);
    } else {
      console.error('Failed to start server:', error.message);
    }
    process.exit(1);
  });

  // Connect to MongoDB after server is listening
  try {
    await connectDB();
  } catch (error) {
    console.error('MongoDB startup error:', error.message);
    // Server stays up — requests will fail gracefully until DB connects
  }
};

startServer();
