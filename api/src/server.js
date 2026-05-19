import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

import authRoutes from './modules/auth/auth.routes.js';
import inventoryRoutes from './modules/inventory/inventory.routes.js';
import alertRoutes from './modules/alerts/alerts.routes.js';
import marketplaceRoutes from './modules/marketplace/marketplace.routes.js';
import { authorize } from './middleware/rbac.js';
import { scheduleExpiryJobs } from './jobs/expiry.job.js';

dotenv.config();

const prisma = new PrismaClient();
const fastify = Fastify({
  logger: true
});

// Register Plugins
fastify.register(cors, {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
});

fastify.register(jwt, {
  secret: process.env.JWT_SECRET || 'super-secret-key'
});

// Decorate fastify with prisma
fastify.decorate('prisma', prisma);

// Register Routes
fastify.register(authRoutes, { prefix: '/api/auth' });
fastify.register(inventoryRoutes, { prefix: '/api/inventory' });
fastify.register(alertRoutes, { prefix: '/api/alerts' });
fastify.register(marketplaceRoutes, { prefix: '/api/marketplace' });

// Health Check
fastify.get('/health', async (request, reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Protected Admin Test Route (Step 6)
fastify.get('/api/admin/test', { preHandler: [authorize(['ADMIN'])] }, async (request, reply) => {
  return { message: 'Welcome, Admin! This is a protected route.' };
});

// Start Server
const start = async () => {
  try {
    const port = process.env.PORT || 3000;
    await fastify.listen({ port, host: '0.0.0.0' });
    fastify.log.info(`Server listening on ${port}`);
    
    // Schedule background jobs
    // await scheduleExpiryJobs().catch((err) => {
    //   fastify.log.error('Failed to schedule expiry jobs:', err);
    // });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
