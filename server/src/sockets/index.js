import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { resolveAuthToken } from '../middleware/auth.js';

export function attachSockets(httpServer, app) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      methods: ['GET', 'POST'],
    },
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token !== undefined) {
      if (!token) {
        return next(new Error('UNAUTHORIZED'));
      }
      try {
        const identity = await resolveAuthToken(token);
        if (!identity.vendorId) {
          return next(new Error('UNAUTHORIZED'));
        }
        socket.vendorId = identity.vendorId;
        return next();
      } catch {
        return next(new Error('UNAUTHORIZED'));
      }
    }
    return next();
  });

  io.on('connection', (socket) => {
    if (socket.vendorId) {
      socket.join(`vendor:${socket.vendorId}`);
    }

    socket.on('order:watch', (payload, ack) => {
      const publicId = payload?.publicId;
      if (typeof publicId === 'string' && publicId.length > 0 && publicId.length <= 32) {
        socket.join(`order:${publicId}`);
        if (typeof ack === 'function') ack({ ok: true });
      } else if (typeof ack === 'function') {
        ack({ ok: false });
      }
    });

    socket.on('shop:watch', (payload, ack) => {
      const slug = payload?.slug;
      if (typeof slug === 'string' && slug.length > 0 && slug.length <= 80) {
        socket.join(`shop:${slug.toLowerCase()}`);
        if (typeof ack === 'function') ack({ ok: true });
      } else if (typeof ack === 'function') {
        ack({ ok: false });
      }
    });
  });

  app.set('io', io);
  return io;
}
