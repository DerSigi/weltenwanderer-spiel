// Der Suchbaum liefert ganze Blätter mit mehreren Dreiecken. Liegen alle drei
// Ecken auf einer Seite außerhalb der Kapsel, sparen wir den genauen Abstand.
// Stets die aktuelle Achse nehmen: ein früherer Kontakt kann sie verschoben haben.
export function ausserhalb({ a, b, c }, { start, end }, r) {
  return Math.max(a.x, b.x, c.x) < Math.min(start.x, end.x) - r ||
         Math.min(a.x, b.x, c.x) > Math.max(start.x, end.x) + r ||
         Math.max(a.z, b.z, c.z) < Math.min(start.z, end.z) - r ||
         Math.min(a.z, b.z, c.z) > Math.max(start.z, end.z) + r ||
         Math.max(a.y, b.y, c.y) < Math.min(start.y, end.y) - r ||
         Math.min(a.y, b.y, c.y) > Math.max(start.y, end.y) + r;
}
