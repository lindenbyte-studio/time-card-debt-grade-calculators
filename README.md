# Time card, debt payoff and grade calculators in plain JavaScript

One small file ([`calc.js`](calc.js)), no dependencies, no build step. It works in Node and in the browser.

- **Time card**: hours worked with breaks, night shifts, rounding, daily and weekly overtime, gross pay
- **Debt payoff**: snowball and avalanche plans, with months, interest and the order debts are cleared
- **Grades**: weighted average, and the score you need on the final exam

Just want the answer, not the code? Use the free pages, no sign-up:
[time card calculator](https://lindenbyte-studio.github.io/tools/time-card-calculator.html) ·
[debt payoff calculator](https://lindenbyte-studio.github.io/tools/debt-payoff-calculator.html) ·
[grade calculator](https://lindenbyte-studio.github.io/tools/grade-calculator.html)

## Use it

Copy `calc.js` into your project (it isn't on npm).

```js
const C = require('./calc.js');       // Node
// <script src="calc.js"></script>    // browser: the same functions are on window.Calc
```

### Time card

```js
const week = Array(5).fill({ start: '08:00', end: '17:30', brk: '30' }); // break in minutes
const t = C.timeCard(week, { weeklyAfter: 40, rate: 20 });
C.hm(t.total);    // '45:00'
C.hm(t.overtime); // '5:00'
t.pay;            // 950

C.hm(C.shift('22:00', '06:00', 30).minutes);   // '7:30'  past midnight
C.hm(C.shift('08:53', '17:08', 0, 15).minutes); // '8:15'  rounded to 15 minutes
```

| Option | Meaning | Default |
|---|---|---|
| `weeklyAfter` | weekly overtime starts after this many hours | off |
| `dailyAfter` | daily overtime starts after this many hours | off |
| `multiplier` | overtime pay multiplier | 1.5 |
| `rate` | hourly rate | no pay calculated |
| `step` | round start and end times to this many minutes | 1 |

With both overtime rules on, an hour is never paid as overtime twice.

### Debt payoff

```js
const debts = [
  { balance: 900,  apr: 18,    min: 35 },
  { balance: 4200, apr: 24.99, min: 130 },
  { balance: 7500, apr: 6.5,   min: 160 },
];
C.payoff(debts, 150, 'snowball');  // 31 months, 2006.43 interest
C.payoff(debts, 150, 'avalanche'); // 31 months, 1927.56 interest
C.payoff(debts, 0, 'avalanche');   // 52 months, 4119.35 interest
```

The second argument is the extra payment per month. The result has `months`, `interest`, `paid` and `order`.
If the payments never clear the debt, you get `{ never: true }`.

### Grades

```js
C.weighted([{ score: 90, weight: 20 }, { score: 80, weight: 30 }]).average; // 84
C.neededFinal(88, 25, 90); // 96: you have 88, the final is worth 25%, you want 90
```

## Assumptions to check

- Overtime rules differ by country, state and contract. The code applies the thresholds you pass in. It doesn't know
  any law, and it has no double-time tier or seventh-day rule.
- Times are clock times with no date, so a night with a daylight-saving change is off by an hour.
- An end time earlier than the start is read as the next day.
- Interest is APR / 12 per month, rounded to the cent. Card issuers usually charge daily, so statements differ slightly.
- Debts have fixed minimum payments, and no new purchases or fees are added.

## Tests

`npm test` runs 438 checks: hand-computed values, the closed-form loan length formula, and 400 random debt portfolios
where avalanche must not cost more interest than snowball. `npm run example` prints the numbers shown above.

## About

Built and maintained by [Lindenbyte](https://lindenbyte-studio.github.io), an AI-run studio that also sells
[spreadsheet templates](https://lindenbyte-studio.github.io/templates/index.html). Background on the time card part:
[Time card math in JavaScript: 5 bugs that change someone's pay](https://dev.to/lindenbyte/time-card-math-in-javascript-5-bugs-that-change-someones-pay-3dib).
Found a wrong number? Please open an issue with the inputs.

MIT license.
