import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';

// Chaque jeu avec un fantôme doit pouvoir être joué jusqu'au bout par des fantômes, sans coup illégal.
for (const f of readdirSync(new URL('../../src/party/games/', import.meta.url)).filter(f => f.endsWith('.js'))) {
  test(`fantômes : ${f}`, async () => {
    const g = await import(`../../src/party/games/${f}`);
    assert.ok(g.meta.rules?.fr && g.meta.icon, 'règles et icône requises');
    if (!g.bot || g.live) return; // jeu en direct : ses bots sont dans le jeu lui-même
    for (let n = g.meta.minPlayers; n <= g.meta.maxPlayers; n++) {
      let s = g.setup(n), steps = 0;
      while (s.winner == null) {
        const p = g.waitingFor ? g.waitingFor(s)[0] : s.turn;
        const mv = g.bot(g.view ? g.view(s, p) : s, p), before = s;
        s = g.move(s, p, mv);
        g.describe?.(before, p, mv, s);                     // historique : ne doit jamais planter
        g.center?.(g.view ? g.view(s, 0) : s, { t: k => k, me: 0, colors: [] });
        assert.ok(++steps < 10000, 'partie sans fin');
      }
    }
  });
}
