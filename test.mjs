// node test.mjs   (hand-computed values + closed-form / invariants cross-checks)
import { createRequire } from 'module';
const C = createRequire(import.meta.url)('./calc.js');
let n = 0, bad = 0;
const eq = (name, got, want, tol = 1e-9) => { n++; const ok = typeof want === 'number' ? Math.abs(got - want) <= tol : JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { bad++; console.log('FAIL', name, 'got', got, 'want', want); } };
const S = (a, b, k, s) => C.shift(a, b, k, s);
eq('day', S('09:00', '17:30', '30').minutes, 480);
eq('overnight', S('22:00', '06:00', '').minutes, 480);
eq('blank', S('', '06:00', ''), null);
eq('break too long', !!S('09:00', '09:10', '30').error, true);
eq('neg break', !!S('09:00', '10:00', '-5').error, true);
eq('round 15', S('08:53', '17:08', '0', 15).minutes, 495); // 9:00-17:15
eq('round 24h edge', S('16:00', '23:58', '0', 15).minutes, 480);
const wk = Array(5).fill({ start: '08:00', end: '17:30', brk: '30' }); // 5 x 9h = 45h
let t = C.timeCard(wk, { weeklyAfter: 40, rate: 20 });
eq('weekly', [t.total, t.regular, t.overtime, t.pay], [2700, 2400, 300, 950]);
t = C.timeCard(wk, { weeklyAfter: 40, dailyAfter: 8, rate: 20 });
eq('daily+weekly not double', [t.regular, t.overtime, t.pay], [2400, 300, 950]);
t = C.timeCard([{ start: '08:00', end: '20:00', brk: '' }], { weeklyAfter: 40, dailyAfter: 8, rate: 20, multiplier: 2 });
eq('daily ot', [t.regular, t.overtime, t.pay], [480, 240, 320]);
eq('no ot', C.timeCard(wk, {}).overtime, 0); eq('no rate', C.timeCard(wk, {}).pay, null);
eq('hm', C.hm(485), '8:05');
eq('weighted', C.weighted([{ score: 90, weight: 20 }, { score: 80, weight: 30 }, { score: '', weight: 50 }]).average, 84);
eq('weighted empty', C.weighted([]).average, null);
eq('final', C.neededFinal(85, 20, 90), 110); eq('final b', C.neededFinal(88, 25, 90), 96);
eq('final 100%', C.neededFinal(50, 100, 70), 70); eq('final bad w', C.neededFinal(85, 0, 90), null);
// single debt vs. closed-form amortisation length
for (const [b, a, p] of [[5000, 20, 200], [12000, 7.5, 250], [800, 29.99, 40], [30000, 5, 500]]) {
  const i = a / 1200, len = Math.ceil(-Math.log(1 - b * i / p) / Math.log(1 + i));
  for (const m of ['snowball', 'avalanche']) { const r = C.payoff([{ balance: b, apr: a, min: p }], 0, m); eq('closed form ' + b, r.months, len); eq('paid=bal+int', r.paid, b + r.interest, 0.005); }
}
eq('0% apr', C.payoff([{ balance: 1000, apr: 0, min: 100 }], 0, 'snowball').months, 10);
eq('never', C.payoff([{ balance: 10000, apr: 30, min: 100 }], 0, 'snowball').never, true);
// extra only matters through the total budget
eq('extra', C.payoff([{ balance: 5000, apr: 20, min: 150 }], 50, 'avalanche').months, C.payoff([{ balance: 5000, apr: 20, min: 200 }], 0, 'avalanche').months);
// random portfolios: avalanche never costs more interest (beyond cent rounding), all debts are cleared
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let k = 0; k < 400; k++) {
  const ds = Array.from({ length: 2 + Math.floor(rnd() * 4) }, () => { const b = 300 + rnd() * 9000, a = rnd() * 28; return { balance: Math.round(b), apr: Math.round(a * 100) / 100, min: Math.ceil(b * a / 1200 + b * 0.01) }; });
  const s = C.payoff(ds, 100, 'snowball'), v = C.payoff(ds, 100, 'avalanche');
  n++; if (s.never || v.never || v.interest > s.interest + 0.5 || s.order.length !== ds.length) { bad++; console.log('FAIL random', k, s, v); }
}
console.log(`${n - bad}/${n} passed`); process.exit(bad ? 1 : 0);
