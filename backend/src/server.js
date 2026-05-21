import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/users.routes.js';
import leadRoutes from './routes/leads.routes.js';
import contractRoutes from './routes/contracts.routes.js';
import uploadRoutes from './routes/uploads.routes.js';
import { startPipelineJob, updateExpiredLeads } from './jobs/pipelineJob.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.resolve('uploads')));

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'CRM Jurídico API' });
});

app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/leads', leadRoutes);
app.use('/contracts', contractRoutes);
app.use('/uploads', uploadRoutes);

const port = process.env.PORT || 4000;

app.listen(port, async () => {
  await updateExpiredLeads();
  startPipelineJob();
  console.log(`API rodando em http://localhost:${port}`);
});
