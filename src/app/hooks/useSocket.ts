import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = (import.meta as { env: Record<string, string> }).env.VITE_API_URL || '';

let sharedSocket: Socket | null = null;
let refCount = 0;

function getSocket(): Socket {
  if (!sharedSocket || !sharedSocket.connected) {
    sharedSocket = io(SOCKET_URL, { path: '/socket.io', transports: ['websocket', 'polling'] });
  }
  return sharedSocket;
}

/** Subscribe to real-time updates for a specific job. */
export function useJobSocket(
  jobId: string | undefined,
  onUpdate: (data: { status?: string; progress?: number; failedReason?: string }) => void
): void {
  const cbRef = useRef(onUpdate);
  cbRef.current = onUpdate;

  useEffect(() => {
    if (!jobId) return;

    refCount++;
    const socket = getSocket();
    socket.emit('subscribe:job', jobId);

    const handler = (data: { jobId: string; status?: string; progress?: number; failedReason?: string }) => {
      if (data.jobId === jobId) cbRef.current(data);
    };

    socket.on('job:update', handler);

    return () => {
      socket.off('job:update', handler);
      socket.emit('unsubscribe:job', jobId);
      refCount--;
      if (refCount <= 0 && sharedSocket) {
        sharedSocket.disconnect();
        sharedSocket = null;
        refCount = 0;
      }
    };
  }, [jobId]);
}

/** Listen for any job change (for dashboard/list pages). */
export function useJobsChangedSocket(onChanged: (data: { jobId: string; status?: string }) => void): void {
  const cbRef = useRef(onChanged);
  cbRef.current = onChanged;

  useEffect(() => {
    refCount++;
    const socket = getSocket();

    const handler = (data: { jobId: string; status?: string }) => cbRef.current(data);
    socket.on('jobs:changed', handler);

    return () => {
      socket.off('jobs:changed', handler);
      refCount--;
      if (refCount <= 0 && sharedSocket) {
        sharedSocket.disconnect();
        sharedSocket = null;
        refCount = 0;
      }
    };
  }, []);
}
