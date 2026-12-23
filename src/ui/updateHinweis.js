// Hinweis auf ein Update des Servers: klein während der Runde, danach neu verbinden und die Seite neu laden.
const WIEDER = 'ww-wieder';
let st = null, version = '', laedt = false;
const feld = () => document.getElementById('updatehinweis');

function zeigen() {
  const el = feld(), name = version ? `Update ${version}` : 'Update'; el.hidden = !st; el.dataset.st = st || '';
  const [a, b] = st === 'wartet' ? [name, 'Kommt nach dieser Runde'] : [`${name} wird eingespielt`, 'Das Spiel lädt gleich von selbst neu'];
  if (el.firstChild.textContent !== a) el.firstChild.textContent = a; if (el.lastChild.textContent !== b) el.lastChild.textContent = b;
}
/** Nachricht update {st, version} vom Server; st null = abgesagt. */
export function updateNachricht(m) {
  st = m.st; version = m.version || ''; zeigen();
}
/** Verbindung weg. true = der Server startet für das Update neu, die Seite lädt von selbst, sobald er wieder da ist. */
export function updateGetrennt() {
  if (st !== 'neustart') return false; if (laedt) return true; laedt = true;
  try { sessionStorage.setItem(WIEDER, '1'); } catch (e) {}
  const versuch = () => fetch(location.href, { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; location.reload(); }).catch(() => setTimeout(versuch, 1500));
  setTimeout(versuch, 1000 + Math.random() * 1500); return true; // etwas verteilt, damit nicht alle zugleich laden
}
/** Vor einem Neuladen aufrufen: danach tritt die Seite von selbst wieder bei. */
export function merkeWieder() { try { sessionStorage.setItem(WIEDER, '1'); } catch (e) {} }
/** Nach dem Neuladen wegen eines Updates: einmal selbst wieder beitreten. */
export function wiederBeitreten() { try { const w = sessionStorage.getItem(WIEDER); sessionStorage.removeItem(WIEDER); return !!w; } catch (e) { return false; } }
