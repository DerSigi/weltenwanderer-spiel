// Werkstatt: Kosmetik als reine Daten (JSON). Diese Datei prüft sie, für Server, Spiel und tools/werkstatt.mjs.
// Zurück kommt ein neu aufgebautes Objekt aus bekannten Feldern. Nichts aus der Datei wird je ausgeführt oder durchgereicht.
// Format mit Beispielen: WERKSTATT.md

export const ARTEN = ['skin', 'gleiter', 'emote'];
export const MAX_BYTES = 64 * 1024, MAX_TEILE = 150, MAX_STUECKE = 300;
export const GELENKNAMEN = ['hips', 'torso', 'head', 'armL', 'armR', 'foreArmL', 'foreArmR', 'palmL', 'palmR', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR'];
export const FARBPLAETZE = ['jacke', 'hose', 'haut', 'haar', 'tuch', 'kappe', 'helm', 'gurt', 'rucksack', 'handschuh', 'stiefel'];
export const MATERIAL_SKIN = ['stoff', 'tarn', 'cordura', 'wolle', 'filz', 'fell', 'satin', 'leder', 'leder_alt', 'polymer', 'gummi', 'latex', 'vinyl', 'schaum', 'keramik', 'metall', 'chrom', 'blech', 'messing', 'guss', 'haut', 'lack', 'holz', 'eis', 'feder', 'brot', 'teig', 'licht', 'glimmen'];
export const MATERIAL_GLEITER = ['stoff', 'huelle', 'lack', 'stahl', 'poly', 'karton', 'holz', 'blech'];
const FORMEN = ['quader', 'kugel', 'zylinder', 'kegel', 'ring', 'kissen', 'rohr', 'dreh', 'platte'];
const SELTEN = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

class Fehler extends Error {}
const nein = (wo, was) => { throw new Fehler(wo + ': ' + was); };
const obj = (v, wo) => (v && typeof v === 'object' && !Array.isArray(v) ? v : nein(wo, 'hier gehört ein Objekt { … } hin'));
const nur = (v, erlaubt, wo) => { for (const k of Object.keys(obj(v, wo))) if (!erlaubt.includes(k)) nein(wo, `unbekanntes Feld „${k.slice(0, 30)}“ (erlaubt: ${erlaubt.join(', ')})`); return v; };
const zahl = (v, min, max, wo) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : nein(wo, `Zahl von ${min} bis ${max} erwartet`));
const wahl = (v, liste, wo) => (liste.includes(v) ? v : nein(wo, 'erlaubt ist ' + liste.join(', ')));
const vek = (v, n, min, max, wo) => (Array.isArray(v) && v.length === n ? v.map((x) => zahl(x, min, max, wo)) : nein(wo, `Liste aus ${n} Zahlen erwartet`));
const punkte = (v, n, von, bis, g, wo) => (Array.isArray(v) && v.length >= von && v.length <= bis ? v.map((p) => vek(p, n, -g, g, wo)) : nein(wo, `${von} bis ${bis} Punkte erwartet`));
const liste = (v, max, wo) => (Array.isArray(v) && v.length <= max ? v : nein(wo, `Liste mit höchstens ${max} Einträgen erwartet`));
// Namen landen im Menü: keine Zeichen, die HTML werden könnten, und keine Steuerzeichen
const text = (v, max, wo) => (typeof v === 'string' && v.trim() && v.length <= max && !/[<>&"`\\\u0000-\u001f\u007f\u202a-\u202e]/.test(v) ? v.trim() : nein(wo, `Text mit 1 bis ${max} Zeichen ohne < > & " \\ erwartet`));
const hex = (v) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? parseInt(v.slice(1), 16) : Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : null);
const farbe = (v, plaetze, wo) => hex(v) ?? (plaetze && FARBPLAETZE.includes(v) ? v : nein(wo, 'Farbe als "#rrggbb"' + (plaetze ? ' oder Farbplatz ' + FARBPLAETZE.join(', ') : '') + ' erwartet'));

/** Ein Körper aus Grundform und Maßen. g = größte erlaubte Ausdehnung in Metern. */
function teil(t, i, skin) {
  const wo = `teile[${i}]`, g = skin ? 1.5 : 5, form = wahl(obj(t, wo).form, FORMEN, wo + '.form');
  const masse = { quader: ['masse'], kugel: ['radius'], zylinder: ['radius', 'hoehe'], kegel: ['radius', 'hoehe'], ring: ['radius', 'dicke', 'bogen'], kissen: ['masse', 'rund'], rohr: ['punkte', 'radius'], dreh: ['profil'], platte: ['punkte', 'dicke'] }[form];
  nur(t, ['form', 'pos', 'dreh', 'skala', 'farbe', 'material', 'spiegeln', ...(skin ? ['an'] : []), ...masse], wo);
  const mass = (v, feld) => zahl(v, 0.001, g, wo + '.' + feld);
  const o = {
    form, pos: vek(t.pos ?? [0, 0, 0], 3, -g, g, wo + '.pos'), dreh: vek(t.dreh ?? [0, 0, 0], 3, -360, 360, wo + '.dreh'), skala: vek(t.skala ?? [1, 1, 1], 3, 0.05, 5, wo + '.skala'),
    farbe: farbe(t.farbe, skin, wo + '.farbe'), material: wahl(t.material ?? 'stoff', skin ? MATERIAL_SKIN : MATERIAL_GLEITER, wo + '.material'), spiegeln: t.spiegeln === true,
  };
  if (skin) o.an = wahl(t.an, GELENKNAMEN, wo + '.an');
  if (form === 'quader' || form === 'kissen') o.masse = vek(t.masse, 3, 0.001, g, wo + '.masse');
  if (form === 'kissen') o.rund = zahl(t.rund ?? 0.35, 0.1, 1, wo + '.rund');
  if (form === 'kugel' || form === 'kegel' || form === 'ring') o.radius = mass(t.radius, 'radius');
  if (form === 'rohr') o.radius = Array.isArray(t.radius) ? (t.radius.length >= 2 && t.radius.length <= 8 ? t.radius.map((r) => mass(r, 'radius')) : nein(wo + '.radius', '2 bis 8 Zahlen erwartet')) : mass(t.radius, 'radius');
  if (form === 'zylinder') o.radius = Array.isArray(t.radius) ? vek(t.radius, 2, 0, g, wo + '.radius') : Array(2).fill(mass(t.radius, 'radius'));
  if (form === 'zylinder' || form === 'kegel') o.hoehe = mass(t.hoehe, 'hoehe');
  if (form === 'ring') { o.dicke = mass(t.dicke, 'dicke'); o.bogen = zahl(t.bogen ?? 360, 5, 360, wo + '.bogen'); }
  if (form === 'rohr') o.punkte = punkte(t.punkte, 3, 2, 16, g, wo + '.punkte');
  if (form === 'dreh') o.profil = punkte(t.profil, 2, 2, 16, g, wo + '.profil').map(([r, y]) => [Math.max(0, r), y]);
  if (form === 'platte') { o.punkte = punkte(t.punkte, 2, 3, 30, g, wo + '.punkte'); o.dicke = mass(t.dicke, 'dicke'); }
  return o;
}

function skinTeil(d, o) {
  const f = nur(d.farben ?? {}, FARBPLAETZE, 'farben'); o.farben = {};
  for (const k of Object.keys(f)) o.farben[k] = farbe(f[k], false, 'farben.' + k);
  const g = nur(d.grund ?? {}, ['kleidung', 'kopf', 'weste', 'guertel', 'rucksack', 'kopfbedeckung', 'headset'], 'grund');
  const an = (k, felder) => { const v = g[k] ?? true; if (v === false) return false; return nur(v === true ? {} : v, felder, 'grund.' + k); };
  const kl = an('kleidung', ['stoff', 'hose', 'ob', 'obHose', 'knie', 'stiefel']), ko = an('kopf', ['haare', 'bart']);
  o.grund = {
    kleidung: kl && { ob: wahl(kl.stoff ?? kl.ob ?? 'tarn', MATERIAL_SKIN, 'grund.kleidung.stoff'), obHose: wahl(kl.hose ?? kl.obHose ?? 'tarn', MATERIAL_SKIN, 'grund.kleidung.hose'), knie: kl.knie !== false, stiefel: kl.stiefel !== false },
    kopf: ko && { haare: zahl(ko.haare ?? 0.7, 0, 1.5, 'grund.kopf.haare'), bart: zahl(ko.bart ?? 0, 0, 1, 'grund.kopf.bart') },
    weste: g.weste === true, guertel: g.guertel === true, rucksack: g.rucksack === true, headset: g.headset === true,
    kopfbedeckung: g.kopfbedeckung == null ? null : wahl(g.kopfbedeckung, ['helm', 'muetze', 'feldkappe'], 'grund.kopfbedeckung'),
  };
  o.teile = liste(d.teile ?? [], MAX_TEILE, 'teile').map((t, i) => teil(t, i, true));
  if (!o.grund.kleidung && !o.teile.length) nein('grund', 'ohne Kleidung braucht das Outfit eigene Teile');
}

function gleiterTeil(d, o) {
  o.teile = liste(d.teile, MAX_TEILE, 'teile').map((t, i) => teil(t, i, false));
  if (!o.teile.length) nein('teile', 'ein Gleiter braucht mindestens ein Teil');
  o.leinen = d.leinen == null ? [] : punkte(d.leinen, 3, 1, 24, 5, 'leinen');
  o.wippen = d.wippen !== false;
}

function emoteTeil(d, o) {
  o.dauer = zahl(d.dauer, 0.3, 20, 'dauer'); o.tief = d.tief === true;
  o.bilder = liste(d.bilder, 40, 'bilder').map((b, i) => {
    const wo = `bilder[${i}]`, r = { t: 0 }; nur(b, ['t', 'huefte', ...GELENKNAMEN], wo);
    r.t = zahl(b.t, 0, o.dauer, wo + '.t'); r.huefte = vek(b.huefte ?? [0, 0.94, 0], 3, -2, 2.5, wo + '.huefte');
    for (const k of GELENKNAMEN) if (b[k] != null) r[k] = vek(b[k], 3, -720, 720, wo + '.' + k);
    return r;
  });
  if (!o.bilder.length) nein('bilder', 'mindestens ein Bild');
  if (o.bilder.some((b, i) => i && b.t <= o.bilder[i - 1].t)) nein('bilder', 't muss von Bild zu Bild größer werden');
}

/** → { ok: true, def } oder { ok: false, fehler }. def ist wieder eine gültige Datei (Farben als Zahl sind erlaubt). */
export function pruefe(d) {
  try {
    d = typeof d === 'string' ? JSON.parse(d) : d;
    if (JSON.stringify(d ?? null).length > MAX_BYTES) nein('Datei', `höchstens ${MAX_BYTES / 1024} KB`);
    const art = wahl(obj(d, 'Datei').art, ARTEN, 'art');
    nur(d, ['art', 'id', 'name', 'desc', 'rarity', 'preis', ...({ skin: ['farben', 'grund', 'teile'], gleiter: ['teile', 'leinen', 'wippen'], emote: ['dauer', 'tief', 'bilder'] })[art]], 'Datei');
    const o = {
      art, id: typeof d.id === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.id) && d.id.length <= 32 ? d.id : nein('id', 'Kleinbuchstaben, Ziffern und Bindestriche, höchstens 32 Zeichen'),
      name: text(d.name, 32, 'name'), desc: d.desc == null || d.desc === '' ? '' : text(d.desc, 120, 'desc'), rarity: wahl(d.rarity ?? 'rare', SELTEN, 'rarity'), preis: Math.round(zahl(d.preis ?? 0, 0, 5, 'preis')),
    };
    ({ skin: skinTeil, gleiter: gleiterTeil, emote: emoteTeil })[art](d, o);
    return { ok: true, def: o };
  } catch (e) {
    return { ok: false, fehler: e instanceof Fehler ? e.message : 'Keine gültige JSON-Datei: ' + String(e.message).slice(0, 120) };
  }
}
