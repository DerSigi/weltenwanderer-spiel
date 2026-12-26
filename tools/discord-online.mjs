// Hält den Discord-Bot dauerhaft online (grüner Punkt, „Spielt Weltenwanderer“). Schreibt und liest nichts, das macht weiter tools/discord.mjs über GitHub.
// Läuft auf Lenoserv im Container „weltenwanderer-discord“, siehe AGENTS.md, „Discord“. Braucht nur diese eine Datei und Node 22 oder neuer.
// Token: Datei aus DISCORD_BOT_TOKEN_DATEI oder Umgebung DISCORD_BOT_TOKEN. Nie in den Code.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';

const GATEWAY = 'wss://gateway.discord.gg', FORM = '/?v=10&encoding=json';
/** Bei diesen Antworten hilft kein neuer Versuch, jemand muss etwas ändern */
const ENDGUELTIG = { 4004: 'Discord nimmt den Bot-Token nicht an. Neuen Token eintragen und den Container neu starten.', 4010: 'Ungültiger Shard', 4011: 'Zu viele Server für eine Verbindung', 4012: 'Veraltete Schnittstelle', 4013: 'Ungültige Intents', 4014: 'Intents nicht freigeschaltet' };
const status = { since: null, afk: false, status: 'online', activities: [{ name: 'Weltenwanderer', type: 0 }] };

/**
 * Verbindet sich und bleibt verbunden. Nach einem Abbruch setzt er die Sitzung fort oder meldet sich neu an, mit wachsender Pause.
 * Gibt { stopp, ende } zurück; ende erfüllt sich mit dem Grund, wenn es keinen Sinn mehr hat, oder mit null nach stopp().
 */
export function bleibOnline(token, { WS = WebSocket, log = console.log, pause = 1000 } = {}) {
  let ws, takt, wieder, bestaetigt = true, folge = null, sitzung = null, adresse = GATEWAY, versuche = 0, aus = false, fertig;
  const ende = new Promise(r => { fertig = r; });
  const halt = () => { clearTimeout(takt); clearTimeout(wieder); };
  const sende = (op, d) => ws.readyState === 1 && ws.send(JSON.stringify({ op, d }));

  function verbinde() {
    halt(); bestaetigt = true;
    const dieser = ws = new WS((sitzung ? adresse : GATEWAY) + FORM);
    let getrennt = false;
    // Jede Verbindung endet genau einmal, auch wenn Discord das Schließen nie bestätigt
    const trenne = (code) => {
      if (getrennt) return; getrennt = true; halt();
      try { dieser.close(4900); } catch { /* war schon zu */ } // Mit 1000 oder 1001 würde Discord die Sitzung beenden
      if (aus) return;
      if (ENDGUELTIG[code]) { aus = true; log('Beendet:', ENDGUELTIG[code]); return fertig(ENDGUELTIG[code]); }
      if (code === 4007 || code === 4009) sitzung = null;
      const ms = Math.min(pause * 2 ** versuche++, pause * 300) * (1 + Math.random() / 2);
      log(`Getrennt (${code}), neuer Versuch in ${Math.round(ms / 1000)} s`); wieder = setTimeout(verbinde, ms);
    };
    const schlag = () => { if (!bestaetigt) return trenne('keine Antwort'); bestaetigt = false; sende(1, folge); };
    takt = setTimeout(() => trenne('keine Begrüßung'), pause * 30);

    dieser.onmessage = ({ data }) => {
      if (getrennt) return;
      const { op, d, s, t } = JSON.parse(data); if (s) folge = s;
      if (op === 10) {
        const herz = () => { schlag(); if (!getrennt) takt = setTimeout(herz, d.heartbeat_interval); };
        clearTimeout(takt); takt = setTimeout(herz, d.heartbeat_interval * Math.random());
        if (sitzung) sende(6, { token, session_id: sitzung, seq: folge });
        else { folge = null; sende(2, { token, intents: 0, presence: status, properties: { os: process.platform, browser: 'weltenwanderer', device: 'weltenwanderer' } }); }
      } else if (op === 11) bestaetigt = true;
      else if (op === 1) sende(1, folge);
      else if (op === 7) trenne('Discord bittet um neue Verbindung');
      else if (op === 9) { if (!d) sitzung = null; versuche = Math.max(versuche, 2); trenne('Sitzung ungültig'); }
      else if (t === 'READY') { sitzung = d.session_id; adresse = d.resume_gateway_url || GATEWAY; versuche = 0; log('Online als', d.user.username); }
      else if (t === 'RESUMED') { versuche = 0; log('Wieder online'); }
    };
    dieser.onclose = (e) => trenne(e.code); dieser.onerror = () => {}; // Auf jeden Fehler folgt ein close
  }
  verbinde();
  return { ende, stopp() { if (aus) return; aus = true; halt(); try { ws.close(1000); } catch { /* war schon zu */ } fertig(null); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const datei = process.env.DISCORD_BOT_TOKEN_DATEI, token = (datei ? fs.readFileSync(datei, 'utf8') : process.env.DISCORD_BOT_TOKEN || '').trim();
  const bot = token ? bleibOnline(token) : { ende: Promise.resolve('Kein Token eingetragen'), stopp() {} };
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { bot.stopp(); setTimeout(() => process.exit(0), 200); });
  const grund = await bot.ende;
  // Nicht beenden: Docker würde sofort neu starten, und zu viele Anmeldungen sperren den Token
  if (grund) { console.error(grund); setInterval(() => console.error(grund), 3600e3); }
}
