// Einstieg des Node-Servers. Start: node weltenwanderer-server.cjs [port]
// Dieselbe Datei ist Server (server.js) und, von ihm als eigener Prozess gestartet, eine Lobby (raum.js).
if (process.env.WW_RAUM && process.send) require('./raum.js').raumStarten(); else require('./server.js');
