// Spielerkarte: Banner, Profilbild und Titel, die andere neben dem Namen sehen. Nur Listen und Freischaltungen, ohne Bilder (Node lädt diese Datei auch).
// Bilder macht tools/ausweisbilder.mjs, gezeichnet wird die Karte in src/ui/ausweis.js. Gespeichert im Profil als `ausweis: { banner, bild, titel }`.
// Neuer Eintrag: hier und in src/net/skinIds.js, bei Banner und Profilbild dazu ein Bild (Tool, texturen/ausweis/, ausweisBilder.js).
// Bedingungen wie in kosmetik.js, zusätzlich: skin = kommt mit diesem Outfit, stat = Zahl aus der Statistik einer Spielart ([Spielart, Wert, Ziel, Text]).

const b = (id, name, rarity, unlock, desc) => ({ id, name, rarity, unlock, desc });

export const BANNER = [
  b('feldweg', 'Feldweg', 'common', null, 'Der Weg zum Dorf, früh am Morgen.'),
  b('stahlblech', 'Stahlblech', 'common', null, 'Gebürstet, genietet, unaufgeregt.'),
  b('waldtarn', 'Waldtarn', 'common', { matches: 2 }, 'Wer es sieht, hat schon verloren.'),
  b('altholz', 'Altholz', 'common', { minuten: 30 }, 'Bretter aus einer Scheune, die es nicht mehr gibt.'),
  b('fjordlicht', 'Fjordlicht', 'uncommon', { level: 3 }, 'Kaltes Wasser, klare Luft.'),
  b('auwald', 'Auwald', 'uncommon', { level: 5 }, 'Grün, so weit das Boot kommt.'),
  b('kugelfang', 'Kugelfang', 'uncommon', { kills: 20 }, 'Beton, der einiges mitgemacht hat.'),
  b('tafelland', 'Tafelland', 'uncommon', { level: 8 }, 'Staub und Abendsonne.'),
  b('hinterhof', 'Hinterhof', 'rare', { matches: 30 }, 'Backstein und Feuerleitern.'),
  b('inselknast', 'Inselknast', 'rare', { level: 12 }, 'Hier kommt niemand raus. Außer dir.'),
  b('blutmond', 'Blutmond', 'epic', { kills: 100 }, 'Eine Nacht, in der keiner schläft.'),
  b('grossstadt', 'Großstadtnacht', 'epic', { siege: 5 }, 'Eisenhafen, wenn die Lichter angehen.'),
  b('siegesgold', 'Siegesgold', 'legendary', { siege: 20 }, 'Zwanzig Siege wiegen schwer.'),
  b('warnband', 'Warnband', 'uncommon', { preis: 1 }, 'Betreten auf eigene Gefahr.'),
  b('stadttarn', 'Stadttarn', 'uncommon', { preis: 1 }, 'Graustufen für den Häuserkampf.'),
  b('wuestentarn', 'Wüstentarn', 'uncommon', { preis: 1 }, 'Sand an allen Stellen.'),
  b('sattelleder', 'Sattelleder', 'rare', { preis: 1 }, 'Von Hand vernäht.'),
  b('glaspyramide', 'Glaspyramide', 'rare', { preis: 2 }, 'Kunst kann man auch bewachen.'),
  b('karbon', 'Karbon', 'rare', { preis: 2 }, 'Leicht, schwarz, teuer.'),
  b('glutriss', 'Glutriss', 'epic', { preis: 3 }, 'Darunter ist es noch heiß.'),
  b('polarlicht', 'Polarlicht', 'legendary', { preis: 3 }, 'Grünes Leuchten über dem Fjord.'),
];

// Eigene Motive. Dazu kommt je Outfit ein Porträt (siehe unten in kosmetik.js), das man zusammen mit dem Outfit bekommt.
export const MOTIVE = [
  b('motiv-truhe', 'Beutetruhe', 'common', null, 'Erst öffnen, dann fragen.'),
  b('motiv-verband', 'Sanitasche', 'common', { matches: 2 }, 'Für alle, die gern aufhelfen.'),
  b('motiv-gewehr', 'Grenzer', 'uncommon', { kills: 10 }, 'Dein treuestes Sturmgewehr.'),
  b('motiv-drohne', 'Späherdrohne', 'uncommon', { level: 7 }, 'Sie sieht dich.'),
  b('motiv-motorrad', 'Motorrad', 'rare', { minuten: 180 }, 'Zwei Räder, kein Plan.'),
  b('motiv-heli', 'Helikopter', 'rare', { level: 14 }, 'Lärm von oben.'),
  b('motiv-zombie', 'Schlurfer', 'epic', { stat: ['zombies', 'k', 200, '200 Zombies'] }, 'Er wollte nur aufs Foto.'),
  b('motiv-goldmesser', 'Goldrausch', 'legendary', { siege: 25 }, 'Glänzt und schneidet.'),
  b('motiv-scharfschuetze', 'Falkenauge', 'rare', { preis: 1 }, 'Aus sehr weiter Ferne.'),
  b('motiv-kralle', 'Purpurkralle', 'epic', { preis: 2 }, 'Gebogen und schlecht gelaunt.'),
];

export const TITEL = [
  b('neuling', 'Neuling', 'common', null, 'Jeder fängt mal an.'),
  b('weltenwanderer', 'Weltenwanderer', 'common', null, 'Überall unterwegs, nirgends zu Hause.'),
  b('kistenknacker', 'Kistenknacker', 'common', { matches: 3 }, 'Was zu ist, geht auf.'),
  b('frischluftfan', 'Frischluftfan', 'common', { minuten: 30 }, 'Springt freiwillig aus Luftschiffen.'),
  b('ruhiger-finger', 'Ruhiger Finger', 'uncommon', { kills: 10 }, 'Zittert erst danach.'),
  b('stammgast', 'Stammgast', 'uncommon', { matches: 20 }, 'Hat hier einen eigenen Becher.'),
  b('gipfelstuermer', 'Gipfelstürmer', 'uncommon', { level: 10 }, 'Stufe 10 und kein bisschen müde.'),
  b('tueroeffner', 'Türöffner', 'uncommon', { stat: ['tdm', 's', 3, '3 Siege im Team-Deathmatch'] }, 'Klopft selten an.'),
  b('flaggendieb', 'Flaggendieb', 'rare', { stat: ['ctf', 's', 3, '3 Siege in Capture the Flag'] }, 'Leiht sich nur etwas aus.'),
  b('huegelkoenig', 'Hügelkönig', 'rare', { stat: ['koth', 's', 3, '3 Siege in King of the Hill'] }, 'Hier oben ist besetzt.'),
  b('roter-draht', 'Roter Draht', 'rare', { stat: ['bombe', 's', 5, '5 Siege im Sprengsatz'] }, 'Oder war es der blaue?'),
  b('zombieschreck', 'Zombieschreck', 'rare', { stat: ['zombies', 'k', 100, '100 Zombies'] }, 'Selbst Untote laufen weg.'),
  b('wellenreiter', 'Wellenreiter', 'rare', { stat: ['surf', 'w', 1000, '1.000 m Surf ohne Sturz'] }, 'Auch ohne Wasser.'),
  b('waffensammler', 'Waffensammler', 'rare', { stat: ['gungame', 's', 3, '3 Siege im Gungame'] }, 'Eine reicht einfach nicht.'),
  b('alter-hase', 'Alter Hase', 'epic', { level: 20 }, 'Erinnert sich an früher.'),
  b('albtraum', 'Albtraum', 'epic', { kills: 150 }, 'Steht hinter dir.'),
  b('seriensieger', 'Seriensieger', 'epic', { siege: 10 }, 'Gewinnt aus Gewohnheit.'),
  b('legende', 'Legende', 'legendary', { siege: 50 }, 'Man erzählt sich Geschichten.'),
  b('spaetzuender', 'Spätzünder', 'common', { matches: 8 }, 'Kommt an, nur eben später.'),
  b('dauerlaeufer', 'Dauerläufer', 'common', { minuten: 90 }, 'Die Zone hat ihn nie erwischt. Fast nie.'),
  b('sammelwut', 'Sammelwut', 'uncommon', { level: 6 }, 'Braucht alles, benutzt nichts.'),
  b('frontschwein', 'Erste Reihe', 'uncommon', { kills: 50 }, 'Deckung ist für andere.'),
  b('knochenbrecher', 'Nahkämpfer', 'rare', { kills: 75 }, 'Bringt ein Messer mit und meint es ernst.'),
  b('unverwuestlich', 'Unverwüstlich', 'rare', { matches: 60 }, 'Steht immer wieder auf.'),
  b('dreierpack', 'Hattrick', 'rare', { siege: 3 }, 'Aller guten Dinge.'),
  b('dorfaeltester', 'Dorfältester', 'epic', { minuten: 600 }, 'War schon hier, als die Insel noch flach war.'),
  b('grossmeister', 'Großmeister', 'legendary', { level: 30 }, 'Fragt ihn ruhig. Er sagt nichts.'),
  b('snackpause', 'Gleich, ich esse', 'uncommon', { preis: 1 }, 'Zwei Minuten. Wirklich.'),
  b('nur-gucken', 'Ich guck nur', 'uncommon', { preis: 1 }, 'Und dann doch drei Abschüsse.'),
  b('mama-ruft', 'Essen ist fertig', 'uncommon', { preis: 1 }, 'Die einzige Macht, die jede Runde beendet.'),
  b('kein-plan', 'Kein Plan', 'uncommon', { preis: 1 }, 'Aber davon sehr viel.'),
  b('erst-kaffee', 'Erst Kaffee', 'rare', { preis: 1 }, 'Vorher ist nicht mit ihm zu reden.'),
  b('buschbewohner', 'Buschbewohner', 'rare', { preis: 2 }, 'Raschelt nur, wenn er will.'),
  b('heimwerker', 'Baumarktlegende', 'rare', { preis: 2 }, 'Hat dafür bestimmt das richtige Werkzeug.'),
  b('dachschaden', 'Dachschaden', 'epic', { preis: 3 }, 'Springt von allem, was hoch ist.'),
  b('gratis-loot', 'Wandelnde Beute', 'epic', { preis: 3 }, 'Ehrlich wenigstens.'),
  b('hauptfigur', 'Hauptfigur', 'legendary', { preis: 5 }, 'Die anderen sind nur Kulisse.'),
  b('campingurlauber', 'Campingurlauber', 'uncommon', { preis: 1 }, 'Liegt nicht im Busch, sondern wohnt dort.'),
  b('lag-schuld', 'Das war der Lag', 'uncommon', { preis: 1 }, 'Es lag nie an dir.'),
  b('chef-vom-dienst', 'Chef vom Dienst', 'rare', { preis: 1 }, 'Einer muss ja das Sagen haben.'),
  b('beruflich-hier', 'Nur beruflich hier', 'rare', { preis: 1 }, 'Kein Vergnügen, reine Pflicht.'),
  b('unbezahlbar', 'Unbezahlbar', 'legendary', { preis: 5 }, 'Kostet genau fünf Siegpunkte.'),
];
export const STANDARD = { banner: 'feldweg', bild: 'wanderer', titel: 'neuling' };
export const titelName = (id) => (TITEL.find(t => t.id === id) || TITEL[0]);
