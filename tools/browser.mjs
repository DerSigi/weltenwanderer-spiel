// Browser für Prüfungen, die auch auf GitHub laufen (tools/tests.txt): nimmt das installierte Playwright mit seinem Chromium,
// sonst playwright-core aus package.json mit dem Chrome des Rechners. Auf GitHub ist Chrome schon da, Playwright nicht.
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);

export async function starteBrowser(optionen = {}) {
  let voll = null; try { voll = req('playwright'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
  return voll ? voll.chromium.launch(optionen) : req('playwright-core').chromium.launch({ channel: 'chrome', ...optionen });
}
