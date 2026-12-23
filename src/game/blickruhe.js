// Ruhige Ich-Kamera: Der Körper folgt Kanten, Stufen und Wänden hart, der Blick gleitet nach. Reine Rechenlogik ohne three.js (Test: tools/test-blick.mjs).
// Senkrecht: gedämpfte Feder auf die Fußhöhe. Sie kennt das mittlere Steigtempo, deshalb hängt der Blick auf Treppen und Hängen nicht nach.
// Waagerecht: Nur was über das eigene Lauftempo hinausgeht (eine Tür schiebt, man rutscht aus einer Ecke), wird abgefangen.
// In der Luft folgt der Blick dem Körper genau, damit Sprünge direkt bleiben.
const FEDER = 17, STEIGEN = 0.11, LUFT = 12, SEITE = 15; // 1/s, s, 1/s, 1/s
const TIEF = 0.46, HOCH = 0.6, WEIT = 0.4, SPRUNG = 1.2; // größter Abstand nach unten, oben und zur Seite; ab SPRUNG m in einem Schritt war es ein Ortswechsel

export class Blickruhe {
  x = 0; y = 0; z = 0; // Abstand des Blicks vom Körper in m
  v = 0; steigen = 0; amBoden = false;
  null() { this.x = this.y = this.z = this.v = this.steigen = 0; }
  /**
   * Nach jedem Bewegungsschritt: dx, dy, dz = Weg des Körpers, tempo = waagerechtes Tempo in m/s (vor oder nach dem Schritt, das größere),
   * boden = steht oder läuft, auge = Augenhöhe über den Füßen. Decken hält Abstand (unten) fern, der Blick darf nach einer hohen Kante kurz über dem Körper bleiben.
   */
  schritt(dt, dx, dy, dz, tempo, boden, auge = 1.65) {
    const weg = Math.hypot(dx, dz), war = this.amBoden; this.amBoden = boden; if (!(dt > 0)) return;
    if (weg > SPRUNG || Math.abs(dy) > SPRUNG) { this.null(); return; }
    const vy = dy / dt;
    if (boden && war) {
      this.steigen += (vy - this.steigen) * (1 - Math.exp(-dt / STEIGEN));
      this.v += (-FEDER * FEDER * this.y + 2 * FEDER * (this.steigen - this.v)) * dt; this.y += this.v * dt - dy;
    } else if (boden) { this.v = Math.max(-1.6, Math.min(0, this.v * 0.25)); this.steigen = 0; this.y += this.v * dt; } // Landung: kurz in die Knie
    else { this.y *= Math.exp(-LUFT * dt); this.v = this.steigen = vy; }
    const y = Math.max(-Math.min(TIEF, auge * 0.6), Math.min(HOCH, this.y)); if (y !== this.y) { this.y = y; this.v = vy; }
    const mehr = weg - tempo * dt; if (mehr > 1e-5) { this.x -= dx / weg * mehr; this.z -= dz / weg * mehr; }
    const k = Math.exp(-SEITE * dt), l = Math.hypot(this.x, this.z), f = l > WEIT ? WEIT / l * k : k; this.x *= f; this.z *= f;
  }
}

const ABSTAND = 0.1, HOECHSTENS = 0.14, fuss = { x: 0, y: 0, z: 0 };
/** Hält das Auge gut 10 cm von Wänden und Boden fern, damit die Kamera auch eingeklemmt nicht in ein Objekt hineinsieht. Weicht weich aus, nie sprunghaft. */
export class Abstand {
  x = 0; y = 0; z = 0;
  /** ort = Kameraposition, wird verschoben. col = Kollision der Karte, boden(x, z) = Geländehöhe. */
  halte(dt, ort, col, boden) {
    fuss.x = ort.x; fuss.y = ort.y - ABSTAND; fuss.z = ort.z;
    const k = col.capsule(fuss, 2 * ABSTAND, ABSTAND), l = Math.hypot(k.dx, k.dy, k.dz), f = l > HOECHSTENS ? HOECHSTENS / l : 1, a = 1 - Math.exp(-22 * dt);
    this.x += (k.dx * f - this.x) * a; this.y += (k.dy * f - this.y) * a; this.z += (k.dz * f - this.z) * a;
    ort.x += this.x; ort.y += this.y; ort.z += this.z; ort.y = Math.max(ort.y, boden(ort.x, ort.z) + ABSTAND);
  }
}
