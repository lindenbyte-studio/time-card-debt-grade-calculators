// node examples/examples.js   (the README outputs come from this file)
const C = require('../calc.js');

const week = Array(5).fill({ start: '08:00', end: '17:30', brk: '30' });
const t = C.timeCard(week, { weeklyAfter: 40, rate: 20 });
console.log('time card  ', C.hm(t.total), 'total,', C.hm(t.overtime), 'overtime, pay', t.pay);
console.log('night shift', C.hm(C.shift('22:00', '06:00', 30).minutes));
console.log('rounded    ', C.hm(C.shift('08:53', '17:08', 0, 15).minutes));

const debts = [
  { balance: 900, apr: 18, min: 35 },
  { balance: 4200, apr: 24.99, min: 130 },
  { balance: 7500, apr: 6.5, min: 160 },
];
for (const m of ['snowball', 'avalanche']) {
  const r = C.payoff(debts, 150, m);
  console.log(m.padEnd(11), r.months, 'months, interest', r.interest);
}
const r0 = C.payoff(debts, 0, 'avalanche');
console.log('no extra   ', r0.months, 'months, interest', r0.interest);

console.log('average    ', C.weighted([{ score: 90, weight: 20 }, { score: 80, weight: 30 }]).average);
console.log('final      ', C.neededFinal(88, 25, 90));
