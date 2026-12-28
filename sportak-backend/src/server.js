'use strict';

const http = require('http');
const { Server } = require('socket.io');
const config = require('./config');
const { createApp } = require('./app');
const { attachRealtime } = require('./realtime/chat');
const { pool } = require('./db/pool');

const app = createApp();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(','), credentials: true },
});
attachRealtime(io);
app.set('io', io);

server.listen(config.port, () => {
  console.log(`[sportak] API listening on http://localhost:${config.port} (${config.env})`);
});

async function shutdown(signal) {
  console.log(`[sportak] ${signal} received, shutting down`);
  io.close();
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
