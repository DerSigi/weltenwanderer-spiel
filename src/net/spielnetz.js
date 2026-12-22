import { GameServer, createWsConnection } from './gamelogic.js';
import { browserProfilStore } from './profile.js';

// Die Spielleitung bleibt im Browser des Hosts. Die Verbindungsnummer
// stammt ausschließlich vom lokalen Starter, niemals vom Gast.
export function hostConnection(socket, onMessage, onClose, collision) {
  // Konten (Passwort-Hash mit Salz) und Fortschritt der Mitspieler speichert der Gastgeber in seinem Browser.
  const server = new GameServer(collision, { profiles: browserProfilStore() }), guests = new Map();
  const host = { send: data => queueMicrotask(() => onMessage(JSON.parse(data))) };
  let timer, hostDa; const nachHost = new Promise(r => { hostDa = r; }); // Gäste warten, bis der Gastgeber drin ist, sonst leitet einer von ihnen die Lobby
  const send = (id, data) => {
    if (socket.readyState === 1) socket.send(JSON.stringify({id, data}));
  };
  function remove(id) {
    const guest = guests.get(id);
    guests.delete(id);
    if (guest) server.leave(guest);
  }
  socket.onmessage = ({ data }) => {
    const frame = JSON.parse(data), id = frame.id;
    if (!frame.data) { remove(id); return; }
    try {
      const msg = JSON.parse(frame.data);
      let guest = guests.get(id);
      if (msg.t === 'hello') {
        if (!guest) { guest = { send: payload => send(id, payload) }; guests.set(id, guest); }
        nachHost.then(() => server.hello(guest, msg)).catch(() => { remove(id); send(id); });
      } else if (guest) {
        if (msg.t === 'state') {
          const s = msg.s;
          if (!Array.isArray(s?.p) || s.p.length !== 3 || !s.p.every(Number.isFinite) ||
            typeof s.po !== 'string' || !Number.isFinite(s.y) || !Number.isFinite(s.pi) ||
            !Array.isArray(s.inv)) throw Error('Ungültiger Spielzustand');
        }
        server.handle(guest, msg);
      }
    } catch { remove(id); send(id); }
  };
  socket.onclose = () => { clearInterval(timer); onClose(); };
  return {
    local:false,
    hello(name, skin, glider, profil, konto) { // nach abgelehnter Anmeldung ein zweites Mal
      const los = () => { server.hello(host, { name, skin, glider, profil, konto }).then(p => p && hostDa()); timer ??= setInterval(() => server.tick(), 100); };
      if (socket.readyState === 1) los(); else socket.onopen = los;
    },
    send(msg) { server.handle(host, msg); },
  };
}

// Start aus dem Launcher der Desktop-App: #ww=host|join&geraet=<ID>&modus=1–4&name=<Rufname>.
// Der Zusatz verschwindet sofort aus der Adresse, damit ein Neuladen nichts erneut startet.
export function readLaunch(hash) {
  const q = new URLSearchParams(String(hash || '').replace(/^#/, '')), art = q.get('ww');
  return { art: art === 'host' || art === 'join' ? art : null, geraet: q.get('geraet') || '',
    modus: /^[1-4]$/.test(q.get('modus') || '') ? q.get('modus') : null, name: (q.get('name') || '').trim().slice(0, 16) };
}
const launch = readLaunch(typeof location !== 'undefined' ? location.hash : '');
if (typeof document !== 'undefined' && (launch.art || launch.modus || launch.name)) {
  history.replaceState(null, '', location.pathname + location.search);
  if (launch.name) try { localStorage.setItem('ww-name', launch.name); } catch {}
}

export const hasStarter = typeof document !== "undefined" && document.documentElement.hasAttribute('data-spielrunde');
// onFriends({ available, phase, peers, room, host }) meldet der Lobby die Geräte im Tailscale-Netz.
// Rückgabe: { open, invite(id), join(id) } für die Freundesliste der Lobby (oder null ohne Starter).
export function setupSpielnetz(enter, playing, onFriends) {
  const $ = id => document.getElementById('vpn' + id);
  const show = (id, visible) => $(id).hidden = !visible;
  const text = (id, value) => $(id).textContent = value;
  const dialog = $('');
  let state = {}, mode = 'host', key = '', busy = false, inGame = false, lost = false, leaving = false, timer;
  const selected = () => Array.from($('Devices').querySelectorAll('input:checked'), e => e.value);
  const updateSelection = () => $('Start').disabled = busy || !selected().length;
  function devices() {
    const hosting = mode === 'host', list = state.Peers || [];
    $('Host').setAttribute('aria-pressed', String(hosting));
    $('Join').setAttribute('aria-pressed', String(!hosting));
    show('Invite', hosting);
    text('Instructions', hosting ? 'Wähle die Geräte deiner Freunde aus. Nur sie dürfen deiner Lobby beitreten.' :
      'Wähle den Gastgeber aus. Er muss dein Spielgerät für die Lobby freigeben.');
    text('Start', hosting ? 'Lobby erstellen' : 'Lobby beitreten');
    const signature = mode + JSON.stringify(list);
    if (key !== signature) {
      const saved = key.startsWith(mode) ? selected() : [];
      key = signature;
      $('Devices').replaceChildren();
      for (const p of list) {
        const label = document.createElement('label'), input = document.createElement('input');
        input.type = hosting ? 'checkbox' : 'radio';
        input.name = 'device'; input.value = p.ID; input.checked = saved.includes(p.ID);
        input.onchange = updateSelection;
        const name = document.createElement('span'), info = document.createElement('small');
        name.textContent = p.Name || p.IP;
        info.textContent = [p.User, p.IP, p.Online ? 'Online' : ''].filter(Boolean).join(' · ');
        name.append(info); label.append(input, name); $('Devices').append(label);
      }
      if (!list.length) text('Devices', hosting ? 'Noch keine Geräte. Teile dein Spielgerät über den Link unten.' : 'Noch kein Gastgeber sichtbar. Prüfe Konto und Einladung.');
    }
    updateSelection();
  }
  function render(s) {
    state = s;
    onFriends?.({ available: true, phase: s.Phase || 'offline', room: !!(s.Room || inGame), host: s.Room?.Mode === 'host',
      peers: (s.Peers || []).map(p => ({ ID: p.ID, Name: p.Name, IP: p.IP, User: p.User, Online: !!p.Online })) });
    const online = s.Phase === 'online', login = s.Phase === 'login', room = s.Room;
    text('Status', online ? 'Tailscale · verbunden' : login ? 'Tailscale · Anmeldung' : 'Tailscale · getrennt');
    text('Badge', online ? 'Verbunden' : login ? 'Anmeldung' : 'Privat');
    $('Button').classList.toggle('connected', online);
    text('Identity', online ? [s.Account || s.Network, s.Name, s.IP, Math.ceil(s.Remaining/60)+' Min.'].filter(Boolean).join(' · ') :
      login ? (s.Auth ? 'Anmeldung im Browser erforderlich' : 'Anmeldelink wird angefordert …') : '');
    document.getElementById('startbtn').hidden = !!(online || login || room);
    document.getElementById('mpinfo').textContent = online ? 'Privates Spielnetz · Öffne Tailscale, um eine Lobby zu erstellen oder beizutreten.' : login ? 'Tailscale wartet auf deine Anmeldung.' : 'Lokales Spiel · Übe zuerst in der Lobby und starte die Runde, wenn du bereit bist.';
    show('Identity', online || login);
    show('Offline', !online && !login && !inGame);
    show('Login', login); show('Sign', login && s.Auth); show('CopyLogin', login && s.Auth);
    if (s.Auth) $('Sign').href = s.Auth; else $('Sign').removeAttribute('href');
    show('Setup', online && !room && !inGame); show('Live', room || inGame);
    show('End', online || login); text('End', login ? 'Anmeldung abbrechen' : 'Spielnetz trennen');
    show('Other', !inGame && !room);
    if (online && !room && !inGame) devices();
    if (!online) { key = ''; $('Devices').replaceChildren(); }
    if (room || inGame) {
      const hosting = room?.Mode === 'host', ww = room?.Game === 'ww';
      show('Copy', hosting && ww && !lost);
      text('Addr', hosting && ww && !lost ? 'http://' + s.Address : '');
      text('Summary', lost ? 'Verbindung beendet. Prüfe, ob der Gastgeber in der Lobby ist und dein Gerät freigegeben hat.' :
        !ww ? 'Ein anderes Spiel nutzt die Verbindung.' : hosting ?
        'Du leitest die Lobby. Halte den Spiel-Tab geöffnet. Freigegebene Freunde mit Tailscale können diese Adresse direkt öffnen.' :
        'Du trittst der Lobby auf ' + s.Address + ' bei.');
      text('Stop', lost ? 'Zurück zum Startmenü' : hosting ? 'Runde für alle schließen' : 'Runde verlassen');
    }
    if (s.Message) text('Error',s.Message);
  }
  function open() {
    if (document.pointerLockElement) document.exitPointerLock();
    if (!dialog.open) dialog.showModal();
    if (hasStarter) call('status');
  }
  function connectionLost() {
    if (leaving || lost) return;
    lost = true;
    clearTimeout(timer);
    render(state); open();
  }
  async function call(Action, extra) {
    if (busy) {
      if (Action==='disconnect' || Action==='stop') setTimeout(()=>call(Action),150);
      return;
    }
    busy = true;
    if (Action !== 'status') text('Error', '');
    if (Action === 'start') { $('Start').disabled = true; text('Start','Verbindung wird aufgebaut …'); }
    const finish = Action === 'disconnect' || Action === 'stop';
    if (finish) leaving = true;
    try {
      const opts = Action === 'start' ? { Game:'ww', Mode:mode, Peers:selected(), Nick:document.getElementById('pname').value.trim() || 'Spieler', ...extra } : {};
      const response = await fetch('/api', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({Action,...opts})});
      if (!response.ok) throw Error(await response.text());
      const s = await response.json();
      render(s);
      if (finish && inGame) { location.reload(); return; }
      if (Action === 'start') {
        inGame = true; dialog.close(); show('Quick',true);
        const url = 'ws://' + location.host + '/play';
        timer = setTimeout(connectionLost, 15000);
        enter((receive, collision) => {
          const got = msg => { if (msg.t === 'welcome' || msg.t === 'anmeldung') clearTimeout(timer); if (!lost) receive(msg); };
          return mode === 'host' ? hostConnection(new WebSocket(url),got,connectionLost,collision) : createWsConnection(url,got,connectionLost);
        });
      }
      if (inGame && !s.Room && !finish) connectionLost();
    } catch (e) { text('Error', e.message || 'Spielstarter ist nicht erreichbar.'); }
    finally {
      busy = false; leaving = false;
      if (state.Phase === 'online' && !state.Room && !inGame) devices();
    }
  }
  function copy(value) {
    navigator.clipboard.writeText(value).then(() => text('Error','In die Zwischenablage kopiert.'),
      () => prompt('Zum Kopieren markieren',value));
  }
  $('Button').onclick = $('Quick').onclick = open;
  // Modus aus dem Launcher übernehmen (main.js setzt vorher seinen Standardwert)
  if (launch.modus) { const m = document.getElementById('mode'); queueMicrotask(() => { m.value = launch.modus; m.dispatchEvent(new Event('change')); }); }
  $('Close').onclick = () => dialog.close();
  if (!hasStarter) {
    for (const id of ['Offline','Other','End']) show(id,false);
    text('Identity','Für ein privates Spielnetz öffne das entpackte Paket mit Spielen.cmd (Windows) oder Spielen.command (Mac). Die einzelne HTML-Datei startet den lokalen Übungsmodus.');
    return null;
  }
  for (const [id,action] of Object.entries({Connect:'connect',End:'disconnect',Stop:'stop',Start:'start'}))
    $(id).onclick = () => call(action);
  $('Host').onclick = () => {mode='host'; devices();};
  $('Join').onclick = () => {mode='join'; devices();};
  $('CopyLogin').onclick=()=>copy(state.Auth);
  $('Copy').onclick=()=>copy($('Addr').textContent);
  addEventListener('keydown',e=>{
    if (e.code==='F8' && (!playing() || inGame)) {
      e.preventDefault(); if (!e.repeat) dialog.open ? dialog.close() : open();
    }
  });
  // Aus der Lobby: Gerät vorauswählen und das Tailscale-Fenster öffnen (Start bestätigt man dort)
  function pick(newMode, id) {
    if (inGame || state.Room) { open(); return; }
    mode = newMode; devices();
    if (id) for (const input of $('Devices').querySelectorAll('input')) if (input.value === id) input.checked = true;
    updateSelection(); open();
  }
  const api = { open, invite: id => pick('host', id), join: id => pick('join', id) };
  setInterval(()=>{if (dialog.open || state.Phase==='login' || inGame || state.Room || state.Phase==='online') call('status');},2000);
  call('status').then(() => {
    if (!launch.art) return;
    if (state.Phase !== 'online') { open(); return; }
    mode = launch.art;
    // Gastgeber aus dem Launcher: alle Geräte im eigenen Tailscale-Netz dürfen beitreten
    return call('start', mode === 'host' ? { Open: true, Peers: [] } : { Peers: [launch.geraet] }).then(() => { if (!inGame) open(); });
  });
  return api;
}
