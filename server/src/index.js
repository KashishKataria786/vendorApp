import http from 'node:http';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { attachSockets } from './sockets/index.js';
import { startShopScheduler } from './services/shopScheduler.js';

let memoryServer = null;

async function connectDatabase() {
  if (env.mongoUri) {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 3000 });
      return;
    } catch (err) {
      if (env.nodeEnv === 'production') {
        throw err;
      }
    }
  }

  if (env.nodeEnv !== 'production') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri());
    const { seedDatabase } = await import('./scripts/seed.js');
    await seedDatabase({ skipIfExists: true });
  } else {
    throw new Error('MONGODB_URI is required in production');
  }
}

async function start() {
  await connectDatabase();
  const app = createApp();
  const server = http.createServer(app);
  const io = attachSockets(server, app);
  const stopScheduler = startShopScheduler(io);

  server.listen(env.port, () => {
    process.stdout.write(`Server listening on http://localhost:${env.port}\n`);
  });

  const shutdown = async () => {
    stopScheduler();
    server.close();
    await mongoose.disconnect();
    if (memoryServer) await memoryServer.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  process.stderr.write(`Failed to start server: ${err.message}\n`);
  process.exit(1);
});
