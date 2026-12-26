// Nur für Tests: Danach nimmt der Server eine andere Bot-Zahl an (`settings.botCount` oder `game.botCount = n`), auch in Kindprozessen.
// Im Spiel steht die Zahl der Teilnehmer fest (teilnehmer() in src/net/modi.js). Im Browser: ?test=1&bots=<Zahl>.
process.env.WW_PROBE = '1';
