// Updates auf einem Dauerserver: ankündigen, Rundenende abwarten, warnen, dann den Neustart freigeben.
// Absprache mit dem Update-Skript über zwei Dateien (WW_UPDATE_DATEI): Das Skript legt <datei> mit {"version":"…"} an, wenn die neue Version bereitliegt.
// Der Server legt <datei>.bereit an, sobald er neu gestartet werden darf. Löscht das Skript <datei>, geht das Spiel normal weiter.
import fs from 'node:fs';

export const WARNUNG_MS = 60000, GEDULD_MS = 120000, RUNDEN_MS = 10 * 60000;

export class UpdateWaechter {
  constructor(game, datei, { uhr = () => Date.now(), warnung = WARNUNG_MS, geduld = GEDULD_MS } = {}) {
    Object.assign(this, { game, datei, uhr, warnung, geduld, st: null, ab: 0, version: '', gemeldet: 0 }); this.aufraeumen();
  }
  aufraeumen() { for (const f of [this.datei, this.datei + '.bereit']) try { fs.rmSync(f, { force: true }); } catch (e) { console.log('Update-Datei lässt sich nicht löschen: ' + e.message); } }
  lesen() { try { return String(JSON.parse(fs.readFileSync(this.datei, 'utf8')).version ?? '').slice(0, 20); } catch (e) { return fs.existsSync(this.datei) ? '' : null; } } // halb geschrieben: gilt trotzdem als angekündigt
  setze(st) { this.st = st; this.ab = this.uhr(); this.game.startSperre = st === 'countdown' || st === 'neustart'; this.melden(); }
  /** Restzeit statt Uhrzeit, damit falsch gehende Uhren nichts ausmachen. Alle paar Sekunden erneut, so sehen es auch Spätbeitreter. */
  melden() { this.gemeldet = this.uhr(); this.game.broadcast({ t: 'update', st: this.st, version: this.version, rest: this.st === 'countdown' ? Math.max(0, this.warnung - (this.uhr() - this.ab)) : 0 }); }
  /** Jede Sekunde aufrufen. */
  pruefen() {
    const v = this.lesen(), leer = ![...this.game.players.values()].some(p => !p.bot), t = this.uhr();
    if (v === null) { if (this.st) { this.aufraeumen(); this.setze(null); } return; }
    this.version = v || this.version;
    if (this.st === 'neustart') { if (t - this.ab > this.geduld) { console.log('Update nicht eingespielt, es geht normal weiter.'); this.aufraeumen(); this.setze(null); } return; }
    if (leer || this.st === 'countdown' && t - this.ab >= this.warnung) { this.setze('neustart'); try { fs.writeFileSync(this.datei + '.bereit', ''); } catch (e) { console.log('Update-Freigabe fehlgeschlagen: ' + e.message); this.aufraeumen(); this.setze(null); } return; }
    if (this.st !== 'countdown') { if (this.game.phase === 'lobby') return this.setze('countdown'); if (this.st !== 'wartet') return this.setze('wartet'); }
    if (this.st === 'wartet' && t - this.ab >= RUNDEN_MS) this.game.startSperre = true; // bei mehreren Lobbys läuft sonst immer irgendwo eine Runde
    if (t - this.gemeldet >= 3000) this.melden();
  }
}
