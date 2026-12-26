// Eigenes Inventar in der Runde: aufheben, ablegen, teilen, tauschen, weitergeben und Aufsätze an- und abbauen. Nur Logik, ohne DOM und three.js.
// Zustand liegt in `me`: inv = [{ w, ammo, auf: ['rotpunkt', …] } | null, …], ammo = { '9mm': n }, meds = { bandage: n }, tasche = ['daempfer', …] (lose Aufsätze),
// ruest = { weste: { r, h }, helm: { r, h } } (führt der Server, Nachricht `ruest`). Fenster dazu: src/ui/inventar.js. Test: tools/test-inventar.mjs.
//
// Eine Sache aus dem Inventar heißt überall „was“: { k: 'w', platz } | { k: 'a', a, n } | { k: 'm', m, n } | { k: 'u', i } (Platz in der Tasche) | { k: 'u', platz, u } (an der Waffe) |
// { k: 'r', teil } | { k: 'g', slot }.
import { WEAPONS, AMMO, RARITIES } from './weapons.js';
import { AUFSAETZE, TASCHE_MAX, RANG, passt, anbauen, waffeMit } from './aufsaetze.js';
import { RUESTUNG, guete } from './ruestung.js';
import { MEDS } from '../net/heilmittel.js';

/** c: { me, send, capMult(), toast(text, farbe), klang(), neu() = Modelle und Anzeige auffrischen, wurf() → {x,y,z} vor den Füßen, fest() = Spielart mit fester Ausrüstung,
 *  aufbau(w) = Auswahl der Werkbank, gearRaus(slot) → { k: 'g', … } oder null (gearClient.js) } */
export function createInventar(c) {
  const { me } = c, farbe = (r) => RARITIES[r]?.css, voll = (n) => Math.round(n * c.capMult());
  const def = (it) => (it ? waffeMit(it.w, it.auf) : null);
  const leg = (it, ort = c.wurf()) => c.send({ t: 'drop', ...it, ...ort });
  me.tasche ||= [];

  /** Aufsatz in die Tasche, sonst auf den Boden. */
  function inTasche(x) { if (me.tasche.length < TASCHE_MAX) { me.tasche.push(x); return true; } leg({ k: 'u', u: x }); return false; }
  /** Zu viele Patronen im Magazin (kleineres Magazin angebaut) zurück in den Vorrat. */
  function kuerze(it) { const d = def(it), zu = it.ammo - d.mag; if (zu > 0) { it.ammo = d.mag; me.ammo[d.ammo] = (me.ammo[d.ammo] || 0) + zu; } }
  /** Aufsatz x an die Waffe auf Platz p. Der bisherige kommt in die Tasche. → true, wenn er dran ist */
  function baue(p, x) { const it = me.inv[p], neu = it && anbauen(it.w, it.auf, x); if (!neu) return false; it.auf = neu.auf; if (neu.alt) inTasche(neu.alt); kuerze(it); if (p === me.slot) me.reloadT = 0; return true; }
  /** Platz p hat dort, wo x hingehört, noch nichts. */
  const frei = (p, x) => { const it = me.inv[p]; return !!it && passt(x, it.w) && !(it.auf || []).some(o => AUFSAETZE[o].platz === AUFSAETZE[x].platz); };
  /** Neue Waffe: leere Plätze aus der Tasche füllen, das Seltenste zuerst. */
  function bestuecke(p) {
    const l = [...me.tasche].sort((a, b) => RANG.indexOf(AUFSAETZE[b].rarity) - RANG.indexOf(AUFSAETZE[a].rarity)), dran = [];
    for (const x of l) if (frei(p, x) && baue(p, x)) { me.tasche.splice(me.tasche.indexOf(x), 1); dran.push(x); } return dran;
  }
  const mehr = (topf, id, n, max) => { const da = topf[id] || 0, nimm = Math.max(0, Math.min(n, max - da)); topf[id] = da + nimm; return nimm; };

  const I = {
    def,
    /** Die Waffe in der Hand mit fertiger Definition */
    jetzt() { const it = me.inv[me.slot]; return it ? { ...it, def: def(it) } : null; },
    /** Etwas vom Boden, aus einer Kiste oder von einem Mitspieler. */
    nimm(item) {
      if (item.k === 'm') { const n = mehr(me.meds, item.m, item.n, voll(MEDS[item.m].max)); if (item.n > n) leg({ k: 'm', m: item.m, n: item.n - n }); c.toast(`+${n} ${MEDS[item.m].name}`, '#9fe3a0'); }
      else if (item.k === 'a') { const n = mehr(me.ammo, item.a, item.n, voll(AMMO[item.a].max)); if (item.n > n) leg({ k: 'a', a: item.a, n: item.n - n }); c.toast(`+${n} ${AMMO[item.a].name}`, '#e9dcb0'); }
      else if (item.k === 'r') c.toast(`${RUESTUNG[item.r].name} angelegt`, farbe(RUESTUNG[item.r].rarity));
      else if (item.k === 'u') {
        const A = AUFSAETZE[item.u]; if (!A) return; const p = [me.slot, 0, 1].find(q => frei(q, item.u));
        if (p !== undefined && baue(p, item.u)) c.toast(`${A.name} an ${WEAPONS[me.inv[p].w].name} angebaut`, farbe(A.rarity)); else c.toast(inTasche(item.u) ? `${A.name} eingesteckt` : `Kein Platz für ${A.name}`, farbe(A.rarity));
      } else if (item.k === 'w') {
        let p = me.inv[me.slot] || me.slot > 1 ? me.inv.findIndex(x => !x) : me.slot; if (p < 0) { p = me.slot > 1 ? me.waffenplatz || 0 : me.slot; I.lege({ k: 'w', platz: p }, true); }
        const it = me.inv[p] = { w: item.w, ammo: 0, auf: item.auf || (c.fest() ? c.aufbau(item.w) : []) }; const dran = c.fest() ? [] : bestuecke(p); it.ammo = item.mag ?? def(it).mag; kuerze(it); me.slot = p; me.reloadT = 0;
        c.toast(`${WEAPONS[item.w].name} aufgehoben${dran.length ? ', ' + dran.map(x => AUFSAETZE[x].name).join(' und ') + ' angebaut' : ''}`, farbe(WEAPONS[item.w].rarity));
      } else return;
      c.klang(); c.neu();
    },
    /** Eine Sache aus dem Inventar nehmen. → Gegenstand für `drop` und `gib` oder null. Bei Rüstung nimmt sie der Server selbst weg. */
    raus(was) {
      switch (was.k) {
        case 'w': { const it = me.inv[was.platz]; if (!it) return null; me.inv[was.platz] = null; if (was.platz === me.slot) { me.reloadT = 0; me.burst = 0; } return { k: 'w', w: it.w, mag: it.ammo, auf: it.auf || [] }; }
        case 'a': { const n = Math.min(was.n ?? Infinity, me.ammo[was.a] || 0); if (!(n > 0)) return null; me.ammo[was.a] -= n; return { k: 'a', a: was.a, n }; }
        case 'm': { const n = Math.min(was.n ?? Infinity, me.meds[was.m] || 0); if (!(n > 0)) return null; me.meds[was.m] -= n; if (me.using?.kind === was.m && !me.meds[was.m]) me.using = null; return { k: 'm', m: was.m, n }; }
        case 'u': { if (was.platz != null) { const it = me.inv[was.platz]; if (!it?.auf?.includes(was.u)) return null; it.auf = it.auf.filter(x => x !== was.u); kuerze(it); return { k: 'u', u: was.u }; } const [u] = me.tasche.splice(was.i, 1); return u ? { k: 'u', u } : null; }
        case 'r': return me.ruest?.[was.teil] ? { k: 'r', teil: was.teil } : null;
        case 'g': return c.gearRaus(was.slot);
        default: return null;
      }
    },
    /** Ablegen. still = ohne Anzeige (der Aufrufer frischt selbst auf). */
    lege(was, still) { if (c.fest()) return false; const it = I.raus(was); if (!it) return false; leg(it); if (!still) c.neu(); return true; },
    /** Einem Mitspieler geben (an = Nummer). Steht er zu weit weg, landet es am Boden. */
    gib(an, was) { if (c.fest()) return false; const it = I.raus(was); if (!it) return false; c.send({ t: 'gib', an, ...it }); c.neu(); return true; },
    /** Aufsatz aus der Tasche (Platz i) an die Waffe auf Platz p */
    montiere(p, i) { const x = me.tasche[i]; if (!x || c.fest() || !passt(x, me.inv[p]?.w)) return false; me.tasche.splice(i, 1); baue(p, x); c.klang(); c.neu(); return true; },
    /** Aufsatz von der Waffe auf Platz p in die Tasche oder, mit nach, gleich an die andere Waffe */
    ab(p, x, nach = null) {
      if (c.fest() || nach != null && !passt(x, me.inv[nach]?.w)) return false; if (nach == null && me.tasche.length >= TASCHE_MAX) { c.toast('Die Tasche ist voll', '#e8a03b'); return false; }
      if (!I.raus({ k: 'u', platz: p, u: x })) return false; if (p === me.slot) me.reloadT = 0; if (nach != null) baue(nach, x); else inTasche(x); c.klang(); c.neu(); return true;
    },
    /** Die beiden Waffen tauschen die Plätze, in der Hand bleibt dieselbe. */
    tausche() { if (me.reloadT > 0) me.reloadT = 0; me.inv = [me.inv[1], me.inv[0]]; if (me.slot < 2) me.slot = 1 - me.slot; if (me.waffenplatz < 2) me.waffenplatz = 1 - me.waffenplatz; c.klang(); c.neu(); },
    /** Feste Ausrüstung einer Spielart: Aufsätze aus der Werkbank anbauen, Magazine füllen. */
    ruesteAus() { for (const it of me.inv) if (it) { it.auf = c.aufbau(it.w); it.ammo = def(it).mag; } },
    leeren() { me.tasche = []; me.ruest = {}; },
    /** Anteile fürs Netz: siehe sendState in main.js */
    netz() { const w = me.inv[me.slot], wx = w?.auf?.length ? { wx: w.auf } : null; return { inv: me.inv.map(i => i && { w: i.w, m: i.ammo, ...(i.auf?.length && { x: i.auf }) }), xs: me.tasche, wx }; },
    /** Ist ein Teil am Boden besser als das eigene? Für die Liste der Beute in der Nähe. → 1 besser, 0 gleich oder unbekannt, -1 schlechter */
    besser: (item) => (item.k === 'r' ? Math.sign(guete(item) - guete(me.ruest?.[RUESTUNG[item.r].teil])) : 0),
  };
  return I;
}
