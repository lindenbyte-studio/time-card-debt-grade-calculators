/* Time card, grade and debt payoff calculations. No DOM, no dependencies. MIT, Lindenbyte. */
(function (root) {
  'use strict';
  function num(v) { // '' / junk -> null
    if (v === null || v === undefined || String(v).trim() === '') return null;
    var n = Number(String(v).replace(/[$,%\s]/g, ''));
    return isFinite(n) ? n : null;
  }
  // ---- time card (whole minutes) ----
  function mins(t) {
    var m = /^(\d{1,2}):(\d{2})/.exec(t || '');
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    return +m[1] * 60 + +m[2];
  }
  function roundTo(m, step) { return step > 1 ? Math.round(m / step) * step : m; }
  function shift(start, end, brk, step) { // null = incomplete; {error} = impossible
    var a = mins(start), b = mins(end);
    if (a === null || b === null) return null;
    if (b < a) b += 1440; // past midnight
    var worked = roundTo(b, step) - roundTo(a, step) - (num(brk) || 0);
    if ((num(brk) || 0) < 0) return { error: 'Break cannot be negative' };
    if (worked < 0) return { error: 'Break is longer than the shift' };
    return { minutes: worked };
  }
  function timeCard(rows, o) {
    o = o || {};
    var weekly = num(o.weeklyAfter), daily = num(o.dailyAfter), rate = num(o.rate), mult = num(o.multiplier);
    if (mult === null) mult = 1.5;
    var total = 0, dailyOt = 0, days = rows.map(function (r) {
      var s = shift(r.start, r.end, r.brk, o.step || 1);
      if (s && !s.error) {
        total += s.minutes;
        if (daily !== null) dailyOt += Math.max(0, s.minutes - daily * 60);
      }
      return s;
    });
    var straight = total - dailyOt; // hours already paid as daily overtime do not count again
    var weeklyOt = weekly !== null ? Math.max(0, straight - weekly * 60) : 0;
    var ot = dailyOt + weeklyOt, reg = total - ot;
    return { days: days, total: total, regular: reg, overtime: ot,
      pay: rate === null ? null : Math.round((reg * rate + ot * rate * mult) / 60 * 100) / 100 };
  }
  function hm(m) { m = Math.round(m); return Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); }
  // ---- grades (percent) ----
  function weighted(rows) {
    var s = 0, w = 0;
    rows.forEach(function (r) {
      var a = num(r.score), b = num(r.weight);
      if (a === null || b === null || b <= 0) return;
      s += a * b; w += b;
    });
    return { weight: w, average: w > 0 ? s / w : null };
  }
  function neededFinal(current, finalWeight, target) {
    var w = finalWeight / 100;
    if (!(w > 0 && w <= 1)) return null;
    return (target - current * (1 - w)) / w;
  }
  // ---- debt payoff (integer cents, monthly interest = APR / 12, freed minimums roll over) ----
  function payoff(debts, extra, method) {
    var ds = debts.map(function (d, i) {
      return { i: i, bal: Math.round(d.balance * 100), rate: d.apr / 1200, min: Math.round(d.min * 100), apr: d.apr, paidMonth: 0 };
    }).filter(function (d) { return d.bal > 0; });
    var budget = ds.reduce(function (s, d) { return s + d.min; }, 0) + Math.round((extra || 0) * 100);
    var month = 0, interest = 0, paid = 0;
    var open = ds.slice();
    while (open.length) {
      if (++month > 1200) return { never: true };
      open.forEach(function (d) { var x = Math.round(d.bal * d.rate); d.bal += x; interest += x; });
      var left = budget;
      open.forEach(function (d) { var p = Math.min(d.min, d.bal, left); d.bal -= p; left -= p; paid += p; });
      open.sort(function (a, b) {
        return method === 'snowball' ? (a.bal - b.bal || b.apr - a.apr || a.i - b.i) : (b.apr - a.apr || a.bal - b.bal || a.i - b.i);
      });
      open.forEach(function (d) { var p = Math.min(left, d.bal); d.bal -= p; left -= p; paid += p; });
      open = open.filter(function (d) { if (d.bal <= 0) d.paidMonth = month; return d.bal > 0; });
    }
    return { months: month, interest: interest / 100, paid: paid / 100,
      order: ds.slice().sort(function (a, b) { return a.paidMonth - b.paidMonth || a.i - b.i; })
        .map(function (d) { return { index: d.i, month: d.paidMonth }; }) };
  }
  var api = { num: num, mins: mins, shift: shift, timeCard: timeCard, hm: hm, weighted: weighted, neededFinal: neededFinal, payoff: payoff };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Calc = api;
})(this);
