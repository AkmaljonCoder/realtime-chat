import { createServer } from 'node:http';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import { CLIENT_ORIGINS, PORT } from './config.js';
import { getStats } from './data/store.js';
import { registerSocketHandlers } from './sockets/index.js';

const app = express();
app.use(cors({ origin: CLIENT_ORIGINS }));

app.get('/', (_req, res) => {
  res.type('text/plain').send('Pulse server is running. Open the client app to chat.');
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', ...getStats() });
});

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: CLIENT_ORIGINS },
  // Messages are limited to 1000 characters, so payloads are small.
  maxHttpBufferSize: 64 * 1024,
});

registerSocketHandlers(io);

httpServer.listen(PORT, () => {
  console.log(`Pulse server listening on http://localhost:${PORT}`);
  console.log(`Allowed client origins: ${CLIENT_ORIGINS.join(', ')}`);
});
