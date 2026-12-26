// Discord-Bot von Weltenwanderer. Läuft nicht dauerhaft, sondern wird von GitHub gestartet:
//   node tools/discord.mjs einrichten   legt fehlende Kanäle und Rollen an, hält die festen Texte aktuell (.github/workflows/discord.yml, von Hand)
//   node tools/discord.mjs melden       schreibt neue Updates in #neuigkeiten (.github/workflows/desktop.yml, nach jeder Auslieferung)
// Gelöscht oder umgebaut wird auf dem Server nie etwas: Vorhandene Kanäle erkennt er am Namen und lässt sie, wie sie sind.
// Umgebung: DISCORD_BOT_TOKEN (GitHub-Secret, nie in den Code), DISCORD_SERVER_ID nur, wenn der Bot auf mehreren Servern ist.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { neues } from './neues.mjs';

const ORDNER = fileURLToPath(new URL('..', import.meta.url));
const LADEN = 'https://github.com/DerSigi/weltenwanderer-spiel/releases/tag/desktop';
const PORTALLICHT = 0x6fe0cf; // --welt ohne Karte, siehe STIL.md

// Nur die Rechte, die er braucht. Er darf keinem mehr geben oder nehmen, als er selbst hat, deshalb stehen auch die Thread-Rechte hier.
const RECHT = {
  MANAGE_CHANNELS: 1n << 4n, MANAGE_GUILD: 1n << 5n, ADD_REACTIONS: 1n << 6n, VIEW_CHANNEL: 1n << 10n, SEND_MESSAGES: 1n << 11n, EMBED_LINKS: 1n << 14n, ATTACH_FILES: 1n << 15n,
  READ_MESSAGE_HISTORY: 1n << 16n, MANAGE_ROLES: 1n << 28n, CREATE_PUBLIC_THREADS: 1n << 35n, CREATE_PRIVATE_THREADS: 1n << 36n, SEND_MESSAGES_IN_THREADS: 1n << 38n,
};
const rechte = (...namen) => String(namen.reduce((s, n) => s | RECHT[n], 0n));
export const BOT_RECHTE = rechte(...Object.keys(RECHT));

const TEXT = 0, SPRACHE = 2, KATEGORIE = 4;
// Von oben nach unten, wie sie in der Mitgliederliste stehen. Vergeben werden sie von Hand, Rechte bringt keine mit; nur „Entwickler“ sieht #team-intern.
export const ROLLEN = [
  { name: 'Entwickler', color: PORTALLICHT },
  { name: 'Supporter', color: 0xe86fa8 }, // unterstützt das Spiel oder hilft anderen
  { name: 'OG', color: 0xf2b84b },        // von Anfang an dabei
  { name: 'Creator', color: 0xa884f3 },   // macht Clips, Bilder oder Skins
  { name: 'Tester', color: 0x6fa8f0 },    // probiert Neues zuerst aus und meldet Fehler
  { name: 'Spieler', color: 0x8fcf7a },
];
// lesen: nur der Bot schreibt · intern: nur für die Rolle „Entwickler“ sichtbar
export const AUFBAU = [
  { name: 'Basislager', kanaele: [
    { name: 'willkommen', topic: 'Was Weltenwanderer ist und wie du mitspielst', lesen: true, text: 'willkommen' },
    { name: 'regeln', topic: 'Kurz und einfach', lesen: true, text: 'regeln' },
    { name: 'neuigkeiten', topic: 'Jedes Update, sobald du es spielen kannst', lesen: true },
  ] },
  { name: 'Textkanäle', kanaele: [
    { name: 'allgemein', topic: 'Alles rund um Weltenwanderer' },
    { name: 'mitspieler-suchen', topic: 'Spielart, Karte und Uhrzeit dazuschreiben' },
    { name: 'clips-und-bilder', topic: 'Deine besten Szenen und schönsten Outfits' },
  ] },
  { name: 'Rückmeldung', kanaele: [
    { name: 'fehler-melden', topic: 'Was ist passiert, auf welcher Karte, in welcher Spielart? Am besten mit Bild' },
    { name: 'ideen', topic: 'Karten, Waffen, Skins, Spielarten: Was fehlt dir?' },
  ] },
  { name: 'Sprachkanäle', kanaele: [
    { name: 'Allgemein', sprache: true }, { name: 'Team 1', sprache: true, plaetze: 5 }, { name: 'Team 2', sprache: true, plaetze: 5 },
  ] },
  { name: 'Entwicklung', intern: true, kanaele: [{ name: 'team-intern', topic: 'Nur für die Rolle „Entwickler“ sichtbar', intern: true }] },
];

export class DiscordFehler extends Error {}
const warte = (ms) => new Promise(r => setTimeout(r, ms));

/** Zugang zur Discord-Schnittstelle: wartet bei „zu schnell“ und versucht es bei Störungen noch dreimal */
export function verbinde(token, basis = 'https://discord.com/api/v10', pause = 1000) {
  return async (methode, pfad, daten, datei) => {
    for (let versuch = 0; ; versuch++) {
      const kopf = { authorization: 'Bot ' + token, 'user-agent': 'DiscordBot (https://discord.com, 1.0)' }; let body;
      if (datei) { body = new FormData(); body.set('payload_json', JSON.stringify(daten)); body.set('files[0]', new Blob([datei.inhalt], { type: 'image/webp' }), datei.name); }
      else if (daten) { body = JSON.stringify(daten); kopf['content-type'] = 'application/json'; }
      let r;
      try { r = await fetch(basis + pfad, { method: methode, headers: kopf, body }); }
      catch (e) { if (versuch >= 3) throw new DiscordFehler(`Discord ist nicht erreichbar (${e.cause?.code || e.message})`); await warte(pause * 2 ** versuch); continue; }
      if (r.ok) return r.status === 204 ? null : r.json();
      const antwort = await r.json().catch(() => ({}));
      if (versuch < 3 && (r.status === 429 || r.status >= 500)) { await warte(r.status === 429 ? (antwort.retry_after ?? 1) * 1000 : pause * 2 ** versuch); continue; }
      if (r.status === 401) throw new DiscordFehler('Discord nimmt den Bot-Token nicht an. Im Entwicklerportal unter „Bot“ einen neuen erzeugen und als GitHub-Secret DISCORD_BOT_TOKEN speichern.');
      throw new DiscordFehler(`${methode} ${pfad}: ${r.status} ${antwort.message || ''} ${antwort.errors ? JSON.stringify(antwort.errors) : ''}`.trim());
    }
  };
}

/** Der Server, für den der Bot zuständig ist */
export async function findeServer(api, id) {
  const server = await api('GET', '/users/@me/guilds');
  if (id) { const s = server.find(g => g.id === id); if (s) return s; throw new DiscordFehler('Der Bot ist nicht auf dem Server aus DISCORD_SERVER_ID.'); }
  if (server.length > 1) throw new DiscordFehler('Der Bot ist auf mehreren Servern. Bitte die richtige Server-ID als Variable DISCORD_SERVER_ID hinterlegen.');
  if (server.length) return server[0];
  const { id: app } = await api('GET', '/applications/@me');
  throw new DiscordFehler(`Der Bot ist noch auf keinem Server. Einladen: https://discord.com/oauth2/authorize?client_id=${app}&scope=bot&permissions=${BOT_RECHTE}`);
}

const gleich = (a, b) => a.toLowerCase() === b.toLowerCase();
const artVon = (k) => (k.sprache ? [SPRACHE, 13] : [TEXT, 5, 15]); // Kai darf einen Kanal später in Ankündigung, Forum oder Bühne umwandeln
const findeKanal = (alle, k) => alle.find(c => gleich(c.name, k.name) && artVon(k).includes(c.type));

function zugriff(k, server, bot, rolle) {
  const aus = [];
  if (k.intern) aus.push({ id: server, type: 0, deny: rechte('VIEW_CHANNEL') }, { id: rolle, type: 0, allow: rechte('VIEW_CHANNEL') });
  if (k.lesen) aus.push({ id: server, type: 0, deny: rechte('SEND_MESSAGES', 'CREATE_PUBLIC_THREADS', 'CREATE_PRIVATE_THREADS', 'SEND_MESSAGES_IN_THREADS') });
  if (aus.length) aus.push({ id: bot, type: 1, allow: rechte('VIEW_CHANNEL', 'SEND_MESSAGES', 'EMBED_LINKS', 'ATTACH_FILES', 'READ_MESSAGE_HISTORY') });
  return aus;
}

const eigene = async (api, kanal, bot) => (await api('GET', `/channels/${kanal}/messages?limit=100`)).filter(n => n.author.id === bot);

/** Feste Texte. ids: Kanalname -> ID, damit die Verweise anklickbar sind */
export function texte(ids) {
  const k = (name) => `<#${ids[name]}>`;
  return {
    willkommen: { title: 'Willkommen bei Weltenwanderer', color: PORTALLICHT, description: [
      'Weltenwanderer ist ein kostenloses Actionspiel aus der Ich-Perspektive. Du reist durch Portale von Welt zu Welt und spielst dort Battle Royale, 5 gegen 5, Zombies und mehr, allein mit Bots oder mit Freunden.',
      `**So spielst du mit**\n1. [Lade die App für Windows oder Mac](${LADEN}). Neue Spielstände holt sie sich bei jedem Start von selbst.\n2. Warnt Windows beim ersten Start, klicke auf „Weitere Informationen“ und dann auf „Trotzdem ausführen“.\n3. Such dir in ${k('mitspieler-suchen')} Leute für die nächste Runde und kommt zusammen in einen Sprachkanal.`,
      `**Wo du was findest**\n${k('neuigkeiten')}: jedes Update, sobald du es spielen kannst\n${k('fehler-melden')}: wenn etwas nicht klappt\n${k('ideen')}: was du dir wünschst\n${k('regeln')}: bitte einmal lesen`,
    ].join('\n\n') },
    regeln: { title: 'Regeln', color: PORTALLICHT, description: [
      '1. Geht freundlich miteinander um. Beleidigungen, Hass und Belästigung haben hier keinen Platz.',
      '2. Keine Werbung und kein Spam, auch nicht per Direktnachricht.',
      '3. Teile keine privaten Daten, weder deine noch die von anderen.',
      '4. Keine Cheats. Findest du eine Lücke im Spiel, melde sie uns, statt sie auszunutzen.',
      '5. Alles, was nur für Erwachsene ist, bleibt draußen.',
      'Wer sich nicht daran hält, kann vom Server ausgeschlossen werden.',
    ].join('\n') },
  };
}

/** Legt an, was fehlt. Beliebig oft aufrufbar. */
export async function einrichten(api, serverId, ordner = ORDNER, log = console.log) {
  const server = await findeServer(api, serverId), bot = await api('GET', '/users/@me'), g = `/guilds/${server.id}`;
  const bild = 'data:image/png;base64,' + fs.readFileSync(path.join(ordner, 'desktop', 'build', 'icon.png'), 'base64');
  if (!server.icon) { await api('PATCH', g, { icon: bild }); log('Serverbild gesetzt'); }
  if (!bot.avatar) { await api('PATCH', '/users/@me', { avatar: bild }); log('Profilbild des Bots gesetzt'); }
  const rollen = await api('GET', g + '/roles'), unsere = []; let neueRolle = false;
  for (const soll of ROLLEN) {
    let r = rollen.find(r => gleich(r.name, soll.name));
    if (!r) { r = await api('POST', g + '/roles', { ...soll, hoist: true, permissions: '0' }); neueRolle = true; log('Rolle angelegt:', soll.name); }
    unsere.push(r);
  }
  const rolle = unsere[0];
  // Nur nach dem Anlegen sortieren, damit eine von Hand geänderte Reihenfolge bleibt. Rollen über seiner eigenen darf der Bot nicht verschieben.
  if (neueRolle) try { await api('PATCH', g + '/roles', unsere.map((r, i) => ({ id: r.id, position: unsere.length - i }))); }
  catch (e) { if (!(e instanceof DiscordFehler)) throw e; log('::warning::Rollen angelegt, aber nicht sortiert: ' + e.message); }

  const alle = await api('GET', g + '/channels'), ids = {};
  for (const [platz, gruppe] of AUFBAU.entries()) {
    let kategorie = alle.find(c => c.type === KATEGORIE && gleich(c.name, gruppe.name));
    for (const k of gruppe.kanaele) {
      let kanal = findeKanal(alle, k);
      if (!kanal) {
        // Die Kategorie entsteht erst, wenn etwas hineinkommt
        if (!kategorie) alle.push(kategorie = await api('POST', g + '/channels', { name: gruppe.name, type: KATEGORIE, position: platz, permission_overwrites: zugriff(gruppe, server.id, bot.id, rolle.id) }));
        kanal = await api('POST', g + '/channels', { name: k.name, type: k.sprache ? SPRACHE : TEXT, parent_id: kategorie.id, permission_overwrites: zugriff(k, server.id, bot.id, rolle.id), ...(k.topic && { topic: k.topic }), ...(k.plaetze && { user_limit: k.plaetze }) });
        alle.push(kanal); log('Kanal angelegt:', k.name);
      }
      if (!k.sprache) ids[k.name] = kanal.id;
    }
  }

  const t = texte(ids);
  for (const k of AUFBAU.flatMap(x => x.kanaele).filter(k => k.text)) {
    const soll = t[k.text], ist = (await eigene(api, ids[k.name], bot.id)).at(-1), e = ist?.embeds?.[0];
    if (!ist) await api('POST', `/channels/${ids[k.name]}/messages`, { embeds: [soll], allowed_mentions: { parse: [] } });
    else if (e?.title !== soll.title || e?.description !== soll.description) await api('PATCH', `/channels/${ids[k.name]}/messages/${ist.id}`, { embeds: [soll] });
    else continue;
    log('Text geschrieben:', k.name);
  }
}

const roh = (t) => t.replace(/[\\*_~`|]/g, '\\$&');
const kuerze = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
/** Ein Eintrag aus neues() als Discord-Nachricht: { daten, datei? } */
export function nachricht(u, ordner = ORDNER) {
  const einzeln = !u.version && u.punkte.length === 1, [titel, text, a] = u.punkte[0];
  const e = {
    title: kuerze(u.version ? `Version ${u.version}${u.name ? ': ' + u.name : ''}` : einzeln ? titel : `Update mit ${u.punkte.length} Neuerungen`, 256),
    url: LADEN, color: PORTALLICHT, timestamp: new Date(u.zeit * 1000).toISOString(), // Der Zeitstempel ist zugleich das Gedächtnis des Bots, siehe melden()
    footer: { text: u.version ? 'Große Version' : [...new Set(u.punkte.map(p => p[2].art))].join(' · ') },
  };
  if (einzeln) e.description = kuerze(roh(text || ''), 4000);
  else {
    e.description = '';
    for (const [i, [t, s]] of u.punkte.entries()) {
      const absatz = `**${roh(t)}**${s ? '\n' + kuerze(roh(s), 900) : ''}\n\n`;
      if (e.description.length + absatz.length > 3900) { e.description += `Dazu ${u.punkte.length - i} weitere, zu lesen im Spiel unter „Neuigkeiten“.`; break; }
      e.description += absatz;
    }
    e.description = e.description.trim();
  }
  const name = [u.bild, ...(a.bilder || []), ...u.punkte.slice(1).flatMap(p => p[2].bilder || [])].find(n => n && !n.startsWith('karten/')); // Kartenbilder liegen nicht als Datei bereit
  const datei = name && { name: 'bild.webp', inhalt: fs.readFileSync(path.join(ordner, 'texturen', 'neues', name + '.webp')) };
  if (datei) e.image = { url: 'attachment://bild.webp' };
  return { datei, daten: { embeds: [e], allowed_mentions: { parse: [] }, nonce: 'ww-' + u.zeit, enforce_nonce: true, components: [{ type: 1, components: [{ type: 2, style: 5, label: 'Herunterladen', url: LADEN }] }] } };
}

/**
 * Meldet alles, was neuer ist als die letzte eigene Meldung im Kanal, das Älteste zuerst. So geht nichts verloren, wenn ein Lauf ausfällt, und nichts kommt doppelt.
 * Steht dort noch nichts, beginnt er mit der aktuellen Version statt mit der ganzen Vergangenheit.
 */
export async function melden(api, serverId, ordner = ORDNER, log = console.log) {
  const server = await findeServer(api, serverId), bot = await api('GET', '/users/@me');
  const kanal = findeKanal(await api('GET', `/guilds/${server.id}/channels`), { name: 'neuigkeiten' });
  if (!kanal) throw new DiscordFehler('Der Kanal #neuigkeiten fehlt. Bitte zuerst „Discord-Server einrichten“ starten.');
  const liste = neues(ordner).filter(u => u.zeit), zeiten = (await eigene(api, kanal.id, bot.id)).flatMap(n => n.embeds.map(e => Date.parse(e.timestamp) / 1000)).filter(Boolean);
  const seit = zeiten.length ? Math.max(...zeiten) : (liste.find(u => u.version)?.zeit ?? Infinity) - 1;
  const neu = liste.filter(u => u.zeit > seit).sort((a, b) => a.zeit - b.zeit);
  for (const u of neu) { const { daten, datei } = nachricht(u, ordner); await api('POST', `/channels/${kanal.id}/messages`, daten, datei); log('Gemeldet:', daten.embeds[0].title); }
  if (!neu.length) log('Nichts Neues.');
  return neu.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const token = process.env.DISCORD_BOT_TOKEN?.trim(), was = process.argv.slice(2), schritte = { einrichten, melden };
  if (!was.length || was.some(w => !schritte[w])) { console.error('Aufruf: node tools/discord.mjs [einrichten] [melden]'); process.exit(2); }
  if (!token) console.log('::notice::Kein DISCORD_BOT_TOKEN hinterlegt, Discord wird übersprungen.');
  else try { const api = verbinde(token); for (const w of was) await schritte[w](api, process.env.DISCORD_SERVER_ID?.trim()); }
  catch (e) { if (!(e instanceof DiscordFehler)) throw e; console.log('::error::' + e.message); process.exitCode = 1; }
}
