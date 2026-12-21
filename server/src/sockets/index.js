import { registerAdminHandlers } from './adminHandlers.js';
import { registerMessageHandlers } from './messageHandlers.js';
import { registerSessionHandlers } from './sessionHandlers.js';
import { registerTypingHandlers } from './typingHandlers.js';

export function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    socket.data.userId = null;

    registerSessionHandlers(io, socket);
    registerMessageHandlers(io, socket);
    registerTypingHandlers(io, socket);
    registerAdminHandlers(io, socket);

    socket.on('error', (error) => {
      console.error(`[socket] ${socket.id} error:`, error.message);
    });
  });
}
