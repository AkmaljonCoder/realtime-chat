import { io } from 'socket.io-client';
import { ACK_TIMEOUT_MS, SERVER_URL } from './constants.js';

// One shared socket for the whole app. ChatContext connects and disconnects it.
export const socket = io(SERVER_URL, {
  autoConnect: false,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
});

// Development-only handle for debugging in the browser console
// (for example `__pulseSocket.io.engine.close()` simulates a dropped connection).
if (import.meta.env.DEV) window.__pulseSocket = socket;

/**
 * Emits an event and waits for the server's acknowledgement.
 * Rejects if the socket is offline or the server does not answer in time,
 * so callers never assume something was delivered when it was not.
 */
export async function request(event, payload) {
  if (!socket.connected) throw new Error('offline');
  return socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, payload);
}
