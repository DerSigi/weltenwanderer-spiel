// Einstieg des Node-Servers. Start: node weltenwanderer-server.cjs [port]
// Leistungsprotokolle lesen: node weltenwanderer-server.cjs leistung [Ordner] [Tage] [Name]
// Dieselbe Datei ist Server (server.js) und, von ihm als eigener Prozess gestartet, eine Lobby (raum.js).
if (process.argv[2] === 'leistung') require('./leistungAblage.js').ausgeben(process.argv.slice(3));
else if (process.env.WW_RAUM && process.send) require('./raum.js').raumStarten(); else require('./server.js');
