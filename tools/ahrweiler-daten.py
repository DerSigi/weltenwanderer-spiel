#!/usr/bin/env python3
"""Macht aus Overture-Maps-Daten (© OpenStreetMap-Mitwirkende, Overture Maps Foundation; ODbL) die Daten der Karte Ahrweiler.
Aufruf: python3 tools/ahrweiler-daten.py <Ordner mit building/segment/infrastructure/water/land_use.geojson>
Bbox beim Laden: 7.0850,50.5390,7.1060,50.5465, Stand 2026-12-16.0. Namen werden bewusst nicht übernommen."""
import json, math, sys, zlib, pathlib
ordner = pathlib.Path(sys.argv[1])
lade = lambda t: json.load(open(ordner / f'{t}.geojson'))['features']
LON0, LAT0, DX, DZ = 7.0950, 50.5428, 30, 68          # Mitte der Altstadt wird (0, 0); +x Osten, +z Süden
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 111200
B, T = 335, 280                                        # halbe Spielfläche
xz = lambda c: [round((c[0] - LON0) * KX - DX, 1), round(-(c[1] - LAT0) * KZ - DZ, 1)]
drin = lambda p, r=0: abs(p[0]) < B - r and abs(p[1]) < T - r
def linien(g):
    k = g['coordinates']
    return {'LineString': [k], 'MultiLineString': k, 'Polygon': k[:1], 'MultiPolygon': [p[0] for p in k]}.get(g['type'], [])
def duenn(l, a=0.35):
    out = [l[0]]
    for p in l[1:]:
        if math.dist(p, out[-1]) >= a: out.append(p)
    return out
flaeche = lambda l: sum(l[i][0] * l[(i + 1) % len(l)][1] - l[(i + 1) % len(l)][0] * l[i][1] for i in range(len(l))) / 2
haeuser, kirche = [], None
for f in lade('building'):
    p, g = f['properties'], f['geometry']
    if p.get('class') in ('school', 'kindergarten', 'university', 'college'): continue   # Schulen gehören nicht auf die Karte
    name = (p.get('names') or {}).get('primary') or ''
    if name in ('Ahrtor', 'Obertor', 'Niedertor', 'Adenbachtor'): continue               # Tore werden eigens gebaut
    for ring in linien(g):
        l = duenn([xz(c) for c in ring[:-1]], 0.6)
        if len(l) < 3 or not all(drin(q, 8) for q in l) or abs(flaeche(l)) < 14: continue
        if flaeche(l) < 0: l.reverse()
        h = p.get('height'); n = p.get('num_floors')
        if name == 'St. Laurentius': kirche = l; continue
        haeuser.append([zlib.crc32(p['id'].encode()) % 100000, round(h, 1) if h else (n * 3 + 1 if n else 0), l])
mauern, wasser, wege = [], [], []
for f in lade('infrastructure'):
    if f['properties'].get('class') == 'city_wall':
        for ring in linien(f['geometry']):
            l = duenn([xz(c) for c in ring])
            if all(drin(q) for q in l) and len(l) > 1: mauern.append(l)
for f in lade('water'):
    if f['geometry']['type'] in ('LineString', 'MultiLineString'):
        for ring in linien(f['geometry']):
            l = [q for q in duenn([xz(c) for c in ring], 1) if drin(q)]
            if len(l) > 1: wasser.append(l)
BREITE = {'primary': 8, 'secondary': 7, 'tertiary': 7, 'residential': 6, 'living_street': 5.5, 'pedestrian': 6, 'unclassified': 5.5, 'service': 3.5, 'footway': 2.2, 'path': 2, 'cycleway': 2.5, 'steps': 2, 'track': 3}
for f in lade('segment'):
    p, g = f['properties'], f['geometry']
    if g['type'] != 'LineString' or p.get('subtype') not in ('road', 'rail'): continue
    l = [q for q in duenn([xz(c) for c in g['coordinates']], 1) if drin(q)]
    if len(l) > 1: wege.append([0 if p['subtype'] == 'rail' else BREITE.get(p.get('class'), 3), l])
ziel = pathlib.Path(__file__).resolve().parent.parent / 'src/world/extra-maps/ahrweiler-daten.mjs'
j = lambda v: json.dumps(v, separators=(',', ':'))
ziel.write_text('// Erzeugt von tools/ahrweiler-daten.py, nicht von Hand ändern. Kartendaten © OpenStreetMap-Mitwirkende und\n'
    '// Overture Maps Foundation, Lizenz ODbL (https://opendatacommons.org/licenses/odbl/). Meter, +x Osten, +z Süden.\n'
    f'export const HAEUSER = {j(haeuser)}; // [Zufallszahl, Höhe laut Karte oder 0, Grundriss]\n'
    f'export const KIRCHE = {j(kirche)};\nexport const MAUERN = {j(mauern)};\nexport const WASSER = {j(wasser)};\nexport const WEGE = {j(wege)}; // [Breite (0 = Gleis), Linie]\n')
print(len(haeuser), 'Häuser', len(mauern), 'Mauerstücke', len(wege), 'Wege', ziel.stat().st_size // 1024, 'KB', len(kirche or []))
