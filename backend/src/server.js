import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import chatRoutes from './routes/chatRoutes.js';
import documentRoutes from './routes/documentRoutes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'DocuMind Backend',
    status: 'running',
    health: '/api/health',
    endpoints: {
      upload: 'POST /api/documents/upload',
      activeDocument: 'GET /api/documents/active',
      insights: 'POST /api/documents/insights',
      clearDocument: 'DELETE /api/documents/active',
      chat: 'POST /api/chat',
    },
  });
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'DocuMind Backend',
    provider: env.llmProvider,
    model: env.llmModel,
    llmConfigured: Boolean(env.llmApiKey),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/documents', documentRoutes);
app.use('/api/chat', chatRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`DocuMind backend running on http://localhost:${env.port}`);
});
