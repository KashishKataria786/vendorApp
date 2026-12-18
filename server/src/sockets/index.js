import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { verifyToken } from '../middleware/auth.js';

export function attachSockets(httpServer, app) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      methods: ['GET', 'POST'],
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token !== undefined) {
      if (!token) {
        return next(new Error('UNAUTHORIZED'));
      }
      try {
        const payload = verifyToken(token);
        if (!payload?.sub) {
          return next(new Error('UNAUTHORIZED'));
        }
        socket.vendorId = payload.sub;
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
  });

  app.set('io', io);
  return io;
}
