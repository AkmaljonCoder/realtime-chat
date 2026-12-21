import { createServer } from 'node:http';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import { CLIENT_ORIGINS, PORT } from './config.js';
import { MUSIC_DIR, MUSIC_ROUTE, MUSIC_TRACKS } from './data/music.js';
import { STICKER_COUNT, STICKER_PACKS, STICKERS_DIR, STICKERS_ROUTE } from './data/stickers.js';
import { getStats } from './data/store.js';
import { registerSocketHandlers } from './sockets/index.js';

const app = express();
app.use(cors({ origin: CLIENT_ORIGINS }));

// Sticker images. The files never change under the same name, so browsers may cache them.
app.use(STICKERS_ROUTE, express.static(STICKERS_DIR, { maxAge: '7d', index: false }));

// Music files. express.static answers HTTP range requests, so the player can seek
// and the browser streams a track instead of downloading it all first.
app.use(MUSIC_ROUTE, express.static(MUSIC_DIR, { maxAge: '7d', index: false }));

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
  console.log(`Loaded ${STICKER_COUNT} stickers in ${STICKER_PACKS.length} packs`);
  console.log(`Loaded ${MUSIC_TRACKS.length} music tracks`);
});
