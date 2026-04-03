import { Server as SocketServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import { env } from './config/env';
import { logger } from './utils/logger';

let io: SocketServer;

export function initSocket(httpServer: HttpServer): SocketServer {
  io = new SocketServer(httpServer, {
    cors: { origin: env.CORS_ORIGIN, credentials: true },
    path: '/socket.io',
  });

  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.id}`);

    // Client can subscribe to a specific job room to receive targeted updates
    socket.on('subscribe:job', (jobId: string) => {
      socket.join(`job:${jobId}`);
    });

    socket.on('unsubscribe:job', (jobId: string) => {
      socket.leave(`job:${jobId}`);
    });

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected: ${socket.id}`);
    });
  });

  logger.info('Socket.io initialized');
  return io;
}

/** Emit a job status/progress update to all subscribed clients */
export function emitJobUpdate(jobId: string, data: Record<string, unknown>): void {
  if (!io) return;
  io.to(`job:${jobId}`).emit('job:update', { jobId, ...data });
  // Also broadcast to a global room so dashboards can react
  io.emit('jobs:changed', { jobId, ...data });
}

export function getIo(): SocketServer {
  return io;
}
