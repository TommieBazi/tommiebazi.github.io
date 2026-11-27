#!/usr/bin/env node
/* Exhaustive boundary check of app/core.js pillars() against textbook rules written out independently below.
   usage: node .claude/skills/verify-pillars/check.js            (about 40 s)
   env:   PILLARS_CORE=/path/to/core.js   check a copy instead of app/core.js (used by selftest.js)
   exit:  0 = every property holds, 1 = a property failed (counterexamples printed), 2 = the check itself broke */
var path = require('path'), root = path.resolve(__dirname, '../../..');
global.Solar = require(path.join(root, 'app/lunar.js')).Solar;
var C = require(process.env.PILLARS_CORE || path.join(root, 'app/core.js'));

var STEMS = '甲乙丙丁戊己庚辛壬癸', BR = '子丑寅卯辰巳午未申酉戌亥';
/* ---- oracles: textbook tables, deliberately NOT copied from core.js ---- */
var ZHONG_QI = { '冬至': '子', '大寒': '丑', '雨水': '寅', '春分': '卯', '谷雨': '辰', '小满': '巳', '夏至': '午', '大暑': '未', '处暑': '申', '秋分': '酉', '霜降': '戌', '小雪': '亥' };
var JIE = { '大雪': '子', '小寒': '丑', '立春': '寅', '惊蛰': '卯', '清明': '辰', '立夏': '巳', '芒种': '午', '小暑': '未', '立秋': '申', '白露': '酉', '寒露': '戌', '立冬': '亥' };
var FIVE_RAT = { // 五鼠遁: stem of the 子 hour by day stem
  '甲': '甲', '己': '甲', '乙': '丙', '庚': '丙', '丙': '戊', '辛': '戊', '丁': '庚', '壬': '庚', '戊': '壬', '癸': '壬' };
var FIVE_TIGER = { // 五虎遁: stem of the 寅 month by year stem
  '甲': '丙', '己': '丙', '乙': '戊', '庚': '戊', '丙': '庚', '辛': '庚', '丁': '壬', '壬': '壬', '戊': '甲', '癸': '甲' };
FIVE_TIGER['壬'] = '壬'; FIVE_TIGER['丁'] = '壬';
function nextStem(s, k) { return STEMS[(STEMS.indexOf(s) + k) % 10]; }
function hourPillar(dayStem, hb) { return nextStem(FIVE_RAT[dayStem], hb) + BR[hb]; }
function monthPillar(yearStem, br) { return nextStem(FIVE_TIGER[yearStem], (BR.indexOf(br) - 2 + 12) % 12) + br; }
function validGz(g) { return !!g && STEMS.indexOf(g[0]) % 2 === BR.indexOf(g[1]) % 2 && STEMS.indexOf(g[0]) >= 0 && BR.indexOf(g[1]) >= 0; }

var fails = {}, checked = {}, findings = {};
function ok(prop, cond, msg) { checked[prop] = (checked[prop] || 0) + 1; if (!cond) { (fails[prop] = fails[prop] || []).push(msg()); } }
function arr(ms) { var d = new Date(ms); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()]; }
function fmt(a) { return a.join('-'); }
function P(t, sys) { return C.pillars(t, { system: sys }); }
function safe(prop, t, sys) { try { return P(t, sys); } catch (e) { ok(prop, false, function () { return sys + ' ' + fmt(t) + ' threw: ' + e.message; }); return null; } }

/* 1  DAY: the day pillar flips exactly at midnight (amat) and agrees with lunar-javascript's own day pillar */
(function () {
  var days = [], y, d;
  for (d = Date.UTC(2024, 0, 1); d < Date.UTC(2026, 0, 1); d += 864e5) days.push(arr(d));                       // two full years, every day
  for (y = 1900; y <= 2100; y++) [[1, 1], [2, 28], [2, 29], [3, 1], [12, 31]].forEach(function (md) {              // every year's edge days
    if (md[1] === 29 && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) return; days.push([y, md[0], md[1], 0, 0]); });
  days.forEach(function (a) {
    var s = a.slice(0, 3), a0 = safe('day', [s[0], s[1], s[2], 0, 0], 'amat'), a1 = safe('day', [s[0], s[1], s[2], 23, 59], 'amat'), n = arr(Date.UTC(s[0], s[1] - 1, s[2]) + 864e5), a2 = safe('day', [n[0], n[1], n[2], 0, 0], 'amat');
    if (!a0 || !a1 || !a2) return;
    var oracle = Solar.fromYmd(s[0], s[1], s[2]).getLunar().getDayInGanZhi();
    ok('day', a0.d === oracle, function () { return fmt(s) + ' 00:00 day=' + a0.d + ' but lunar-javascript says ' + oracle; });
    ok('day', a1.d === a0.d, function () { return fmt(s) + ' day changed inside the calendar day: ' + a0.d + ' → ' + a1.d + ' at 23:59'; });
    ok('day', a2.d === C.gz(C.idx60(a0.d) + 1), function () { return fmt(s) + ' next day is ' + a2.d + ', expected ' + C.gz(C.idx60(a0.d) + 1); });
  });
})();

/* 2  HOUR: all 12 two-hour windows × both edges × 60 consecutive days (every day stem and branch) follow 五鼠遁 */
(function () {
  for (var i = 0; i < 60; i++) {
    var s = arr(Date.UTC(2024, 0, 1) + i * 864e5);
    for (var hb = 0; hb < 12; hb++) [0, 59 + 60].forEach(function (off) {
      var h = hb * 2 + (off ? 1 : 0), m = off ? 59 : 0, r = safe('hour', [s[0], s[1], s[2], h, m], 'amat'); if (!r) return;
      var exp = hourPillar(r.d[0], hb);
      ok('hour', r.h === exp, function () { return fmt(s) + ' ' + h + ':' + (m < 10 ? '0' : '') + m + ' day ' + r.d + ' hour=' + r.h + ', 五鼠遁 gives ' + exp; });
    });
  }
})();

/* 3  AMAT terms: month changes exactly at each 中氣 and the year exactly at 冬至, for every term 1901–2099 */
var amatWindows = []; // [startMs, endMs) spans between 冬至 and the next 雨水 = amat months 子 and 丑 (UTC+8 ms) — used by property 5
(function () {
  var terms = [];
  for (var y = 1900; y <= 2101; y++) C.termTable(y).forEach(function (t) { if (ZHONG_QI[t.name] || JIE[t.name]) terms.push(t); });
  var seen = {}; terms = terms.filter(function (t) { var k = t.name + t.ms; return seen[k] ? false : (seen[k] = 1); }).sort(function (a, b) { return a.ms - b.ms; });
  var qi = terms.filter(function (t) { return ZHONG_QI[t.name]; });
  qi.forEach(function (t, i) {
    var yr = new Date(t.ms).getUTCFullYear(); if (yr < 1901 || yr > 2099 || i === 0) return;
    var prev = qi[i - 1], thai = t.ms - 3600000, b = safe('amat-term', arr(thai - 60000), 'amat'), a = safe('amat-term', arr(thai + 60000), 'amat'); if (!a || !b) return;
    var where = t.name + ' ' + fmt(arr(t.ms)) + ' (UTC+8)';
    ok('amat-term', a.m[1] === ZHONG_QI[t.name], function () { return where + ': month just after is ' + a.m + ', expected branch ' + ZHONG_QI[t.name]; });
    ok('amat-term', b.m[1] === ZHONG_QI[prev.name], function () { return where + ': month just before is ' + b.m + ', expected branch ' + ZHONG_QI[prev.name]; });
    var yearStep = C.idx60(a.y) - C.idx60(b.y); yearStep = (yearStep + 60) % 60;
    ok('amat-term', yearStep === (t.name === '冬至' ? 1 : 0), function () { return where + ': year ' + b.y + ' → ' + a.y + (t.name === '冬至' ? ' (should advance by one at 冬至)' : ' (should not change here)'); });
    var mid = safe('amat-term', arr(Math.floor((prev.ms + t.ms) / 2) - 3600000), 'amat');
    if (mid) ok('amat-term', mid.m[1] === ZHONG_QI[prev.name], function () { return 'between ' + prev.name + ' and ' + t.name + ' ' + fmt(arr(prev.ms)) + ': month ' + mid.m + ', expected branch ' + ZHONG_QI[prev.name]; });
    [a, b, mid].forEach(function (r) { if (r) ok('valid', validGz(r.y) && validGz(r.m) && validGz(r.d) && validGz(r.h), function () { return where + ': invalid pillar in ' + [r.y, r.m, r.d, r.h]; }); });
  });
  var dz = terms.filter(function (t) { return t.name === '冬至'; }), ys = terms.filter(function (t) { return t.name === '雨水'; });
  dz.forEach(function (d) { var l = ys.filter(function (x) { return x.ms > d.ms; })[0]; if (l) amatWindows.push([d.ms, l.ms]); });

  /* 4  STD terms: month changes exactly at each 節 and the year exactly at 立春 */
  var jie = terms.filter(function (t) { return JIE[t.name]; });
  jie.forEach(function (t, i) {
    var yr = new Date(t.ms).getUTCFullYear(); if (yr < 1901 || yr > 2099 || i === 0) return;
    var prev = jie[i - 1], thai = t.ms - 3600000, b = safe('std-term', arr(thai - 60000), 'std'), a = safe('std-term', arr(thai + 60000), 'std'); if (!a || !b) return;
    var where = t.name + ' ' + fmt(arr(t.ms)) + ' (UTC+8)';
    ok('std-term', a.m[1] === JIE[t.name], function () { return where + ': month just after is ' + a.m + ', expected branch ' + JIE[t.name]; });
    ok('std-term', b.m[1] === JIE[prev.name], function () { return where + ': month just before is ' + b.m + ', expected branch ' + JIE[prev.name]; });
    var step = (C.idx60(a.y) - C.idx60(b.y) + 60) % 60;
    ok('std-term', step === (t.name === '立春' ? 1 : 0), function () { return where + ': year ' + b.y + ' → ' + a.y + (t.name === '立春' ? ' (should advance at 立春)' : ' (should not change here)'); });
    ok('std-term', a.m === monthPillar(a.y[0], a.m[1]), function () { return where + ': std month ' + a.m + ' with year ' + a.y + ', 五虎遁 gives ' + monthPillar(a.y[0], a.m[1]); });
    ok('std-term', b.m === monthPillar(b.y[0], b.m[1]), function () { return where + ': std month ' + b.m + ' with year ' + b.y + ', 五虎遁 gives ' + monthPillar(b.y[0], b.m[1]); });
  });
})();

/* 5  AMAT month stem vs the amat year (五虎遁) — OPEN QUESTION, reported not failed.
      Holds outside 冬至→雨水 (amat months 子 and 丑). Inside it, core.js pairs the NEW year with the month stem of the OLD year.
      The property that must hold: the mismatch stays confined to those spans, and equals 五虎遁 of the old year. */
var finding = { inside: 0, insideOldYearRule: 0, outsideBad: [] };
(function () {
  for (var y = 1901; y <= 2099; y++) {
    for (var mth = 1; mth <= 12; mth++) {
      var t = [y, mth, 15, 12, 0], r = safe('amat-stem', t, 'amat'); if (!r) continue;
      var ms = Date.UTC(y, mth - 1, 15, 12, 0) + 3600000, inside = amatWindows.some(function (w) { return ms >= w[0] && ms < w[1]; });
      var rule = monthPillar(r.y[0], r.m[1]);
      if (inside) { finding.inside++; var oldYear = C.gz(C.idx60(r.y) - 1); if (r.m === monthPillar(oldYear[0], r.m[1])) finding.insideOldYearRule++; }
      else ok('amat-stem', r.m === rule, function () { return fmt(t) + ': amat year ' + r.y + ' month ' + r.m + ', 五虎遁 gives ' + rule; });
    }
  }
  ok('amat-stem', finding.inside === 0 || finding.insideOldYearRule === finding.inside, function () { return 'inside 冬至→雨水, ' + (finding.inside - finding.insideOldYearRule) + ' of ' + finding.inside + ' months follow neither the new nor the old year'; });
})();

var names = { day: 'DAY pillar flips at midnight, matches lunar-javascript', hour: 'HOUR pillar follows 五鼠遁 (all 12 windows, both edges)', 'amat-term': 'AMAT month/year flip exactly at 中氣 / 冬至', 'std-term': 'STD month/year flip exactly at 節 / 立春, month follows 五虎遁', 'amat-stem': 'AMAT month stem follows 五虎遁 outside 冬至→雨水 (months 子, 丑)', valid: 'every pillar is a legal 60-cycle pair' };
var bad = 0;
Object.keys(names).forEach(function (k) {
  var f = fails[k] || []; bad += f.length ? 1 : 0;
  console.log((f.length ? 'FAIL ' : 'pass ') + names[k] + '  [' + (checked[k] || 0) + ' checks]');
  f.slice(0, 5).forEach(function (m) { console.log('       ' + m); }); if (f.length > 5) console.log('       … and ' + (f.length - 5) + ' more');
});
console.log('\nOPEN QUESTION (not a failure): between 冬至 and 雨水 (the amat months 子 and 丑) the amat chart shows the new year with the old year\'s month stems — ' + finding.insideOldYearRule + ' of ' + finding.inside + ' sampled months, e.g. 癸卯 year with 壬子 month where 五虎遁 on 癸 gives 甲子. Intended by อ.มาศ\'s system, or a bug? Owner decides.');
if (!Object.keys(checked).length) { console.error('check ran nothing'); process.exit(2); }
console.log(bad ? '\nRESULT: FAIL' : '\nRESULT: PASS'); process.exit(bad ? 1 : 0);
