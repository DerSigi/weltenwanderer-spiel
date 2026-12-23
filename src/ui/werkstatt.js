// Werkstatt-Fenster (Adresse /werkstatt): Kosmetik-Datei wählen, sofort an der Figur anprobieren, hochladen.
import { melde, entferne, angemeldet } from '../game/werkstatt.js';

const ART = { skin: 'Outfit', gleiter: 'Gleiter', emote: 'Emote' };

export function createWerkstattFenster({ lobby, esc, abgleich }) {
  const box = document.createElement('div'); box.id = 'werkstatt';
  box.innerHTML = `<h2>Werkstatt</h2><p class="sub">Outfit, Gleiter oder Emote als JSON-Datei wählen. Sie erscheint sofort an der Figur, für alle erst nach „Hochladen“.</p>
    <input type="file" id="wsDatei" accept=".json,application/json">
    <textarea id="wsText" spellcheck="false" aria-label="Inhalt der Datei" placeholder='{ "art": "skin", "id": "mein-outfit", "name": "Mein Outfit", … }'></textarea>
    <p id="wsMeldung" role="status"></p>
    <label>Schlüssel <input type="password" id="wsKey" autocomplete="off"></label>
    <div class="reihe"><button type="button" class="knopf" id="wsProbe">Anprobieren</button><button type="button" class="haupt" id="wsHoch"><b>Hochladen</b></button></div>
    <ul id="wsListe"></ul>`;
  document.body.appendChild(box);
  const $ = (id) => box.querySelector('#' + id), meldung = (t, fehler) => { $('wsMeldung').textContent = t; $('wsMeldung').className = fehler ? 'fehler' : ''; };
  try { $('wsKey').value = localStorage.getItem('ww-werkstatt-key') || ''; } catch {}
  let probe = null; // Entwurf, der noch nicht auf dem Server liegt

  async function verwerfen() {
    if (!probe) return; const [art, id] = probe; probe = null;
    lobby.probe(); entferne(art, id); await abgleich(true); // das Stück vom Server wieder holen, falls es eines ersetzt hat
  }
  async function anprobieren() {
    await verwerfen();
    const r = melde($('wsText').value); if (!r.ok) { meldung(r.fehler, true); return null; }
    probe = [r.art, r.def.id]; lobby.probe(r.art, r.id); meldung(`${ART[r.art]} „${r.def.name}“ sieht so aus. Noch nicht hochgeladen.`);
    return r;
  }
  $('wsDatei').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; $('wsText').value = f.size > 1e5 ? '' : await f.text(); anprobieren(); e.target.value = ''; });
  $('wsProbe').addEventListener('click', anprobieren);
  const anfrage = async (pfad, opt) => {
    const key = $('wsKey').value.trim(); try { localStorage.setItem('ww-werkstatt-key', key); } catch {}
    try { const r = await fetch(pfad, { ...opt, headers: { 'X-Schluessel': key.replace(/[^\x20-\x7e]/g, '') } }); return { ok: r.ok, ...(await r.json()) }; }
    catch { return { ok: false, fehler: 'Server nicht erreichbar.' }; }
  };
  $('wsHoch').addEventListener('click', async () => {
    const r = await anprobieren(); if (!r) return;
    const a = await anfrage('/werkstatt/stueck', { method: 'POST', body: JSON.stringify(r.def) });
    if (!a.ok) return meldung(a.fehler || 'Hochladen fehlgeschlagen.', true);
    probe = null; await abgleich(true); zeige(); meldung(`„${r.def.name}“ ist hochgeladen und jetzt im Spind.`);
  });
  $('wsListe').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const [art, id] = b.dataset.stueck.split(':');
    if (b.dataset.act === 'zeigen') { await verwerfen(); const d = angemeldet().find((x) => x.art === art && x.id === id); if (d) { $('wsText').value = JSON.stringify(d); lobby.probe(art, 'w-' + id); } return; }
    if (b.textContent !== 'Wirklich löschen') { b.textContent = 'Wirklich löschen'; return; }
    await verwerfen(); const a = await anfrage(`/werkstatt/stueck/${art}/${id}`, { method: 'DELETE' });
    if (!a.ok) return meldung(a.fehler || 'Löschen fehlgeschlagen.', true);
    lobby.probe(); await abgleich(true); zeige(); meldung('Gelöscht.');
  });
  function zeige() {
    $('wsListe').innerHTML = angemeldet().map((d) => `<li><span><b>${esc(d.name)}</b><small>${ART[d.art]}</small></span><button type="button" class="knopf" data-act="zeigen" data-stueck="${d.art}:${d.id}">Zeigen</button><button type="button" class="knopf" data-act="weg" data-stueck="${d.art}:${d.id}">Löschen</button></li>`).join('');
  }
  box.addEventListener('keydown', (e) => e.stopPropagation()); // Tippen löst keine Spieltasten aus
  abgleich(true).then(zeige);
}
