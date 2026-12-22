// Einstieg des Node-Servers. Start: node weltenwanderer-server.cjs [port]
// Dieselbe Datei ist Server (Haupt-Thread) und Lobby (Worker, raum.js).
import { isMainThread } from 'node:worker_threads';
if (isMainThread) require('./server.js'); else require('./raum.js').raumStarten();
