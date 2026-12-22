// Hinweis auf ein Update des Servers: klein während der Runde, mit Countdown davor, danach neu verbinden und die Seite neu laden.
const WIEDER = 'ww-wieder';
let bis = 0, st = null, version = '', uhr = 0, laedt = false;
const feld = () => document.getElementById('updatehinweis');

function zeigen() {
  const el = feld(), s = Math.max(0, Math.ceil((bis - performance.now()) / 1000)), name = version ? `Update ${version}` : 'Update'; el.hidden = !st; el.dataset.st = st || '';
  const [a, b] = st === 'wartet' ? [name, 'Kommt nach dieser Runde'] : st === 'countdown' ? [`${name} in ${s} s`, 'Danach lädt das Spiel von selbst neu'] : [`${name} wird eingespielt`, 'Das Spiel lädt gleich von selbst neu'];
  if (el.firstChild.textContent !== a) el.firstChild.textContent = a; if (el.lastChild.textContent !== b) el.lastChild.textContent = b;
}
/** Nachricht update {st, version, rest} vom Server; st null = abgesagt. */
export function updateNachricht(m) {
  st = m.st; version = m.version || ''; bis = performance.now() + (m.rest || 0); clearInterval(uhr); if (st === 'countdown') uhr = setInterval(zeigen, 250); zeigen();
}
/** Verbindung weg. true = der Server startet für das Update neu, die Seite lädt von selbst, sobald er wieder da ist. */
export function updateGetrennt() {
  if (st !== 'neustart') return false; if (laedt) return true; laedt = true;
  try { sessionStorage.setItem(WIEDER, '1'); } catch (e) {}
  const versuch = () => fetch(location.href, { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; location.reload(); }).catch(() => setTimeout(versuch, 1500));
  setTimeout(versuch, 1000 + Math.random() * 1500); return true; // etwas verteilt, damit nicht alle zugleich laden
}
/** Nach dem Neuladen wegen eines Updates: einmal selbst wieder beitreten. */
export function wiederBeitreten() { try { const w = sessionStorage.getItem(WIEDER); sessionStorage.removeItem(WIEDER); return !!w; } catch (e) { return false; } }
