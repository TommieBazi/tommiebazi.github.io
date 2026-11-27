#!/usr/bin/env node
/* Proves check.js can fail: breaks a copy of app/core.js in known ways and requires check.js to catch every break.
   usage: node .claude/skills/verify-pillars/selftest.js   (about 5 min: one full check per mutant)
   Each mutant is one plausible edit; `from` must still occur exactly once in core.js or the mutant is stale and this exits 2. */
var fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
var root = path.resolve(__dirname, '../../..'), src = fs.readFileSync(path.join(root, 'app/core.js'), 'utf8');
var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pillars-mut-'));
var MUTANTS = [
  { name: 'day pillar offset 49 → 50', expect: 'DAY', from: 'jdn(L[0], L[1], L[2]) + 49', to: 'jdn(L[0], L[1], L[2]) + 50' },
  { name: 'hour stem: 五鼠遁 start shifted', expect: 'HOUR', from: '((di % 10) % 5) * 2 + hb', to: '((di % 10) % 5) * 2 + hb + 2' },
  { name: 'hour window: 子 hour starts at 23:00', expect: 'HOUR', from: 'Math.floor(L[3] / 2) % 12', to: 'Math.floor((L[3] + 1) / 2) % 12' },
  { name: 'year flips one hour after 冬至', expect: 'AMAT month/year', from: 'bjMs >= dongZhi(bj[0])', to: 'bjMs > dongZhi(bj[0]) + 3600000' },
  { name: 'month: 中氣 taken by whole day, not instant', expect: 'AMAT month/year', from: 'S(bj).getLunar().getPrevQi(false), mb', to: 'S(bj).getLunar().getPrevQi(true), mb' },
  { name: 'amat 子/丑 months use the new year stem', expect: 'AMAT month stem', from: 'r.monthStart = q.getName();', to: "r.monthStart = q.getName(); r.m = (function (y, b) { return STEMS[((STEMS.indexOf(y[0]) % 5) * 2 + 2 + ((BR.indexOf(b) + 10) % 12)) % 10] + b; })(r.y, r.m[1]);" },
  { name: 'std month taken from true-solar-time chart', expect: 'STD', from: 'var e8 = S(bj).getLunar().getEightChar(); r.y = e8.getYear(); r.m = e8.getMonth();', to: 'var e8 = S(add(bj, 600)).getLunar().getEightChar(); r.y = e8.getYear(); r.m = e8.getMonth();' }
];
var stale = 0, missed = 0;
MUTANTS.forEach(function (m, i) {
  if (src.split(m.from).length !== 2) { console.log('STALE  ' + m.name + ' — pattern not found exactly once; update selftest.js'); stale++; return; }
  var f = path.join(tmp, 'core' + i + '.js'); fs.writeFileSync(f, src.replace(m.from, m.to));
  var r = cp.spawnSync('node', [path.join(__dirname, 'check.js')], { env: Object.assign({}, process.env, { PILLARS_CORE: f }), encoding: 'utf8', maxBuffer: 1e8 });
  var caught = r.status === 1 && r.stdout.split('\n').some(function (l) { return l.indexOf('FAIL ') === 0 && l.indexOf(m.expect) >= 0; });
  console.log((caught ? 'caught ' : 'MISSED ') + m.name + (caught ? '' : '  (exit ' + r.status + ')')); if (!caught) missed++;
});
fs.rmSync(tmp, { recursive: true, force: true });
console.log(stale || missed ? '\nSELFTEST: FAIL' : '\nSELFTEST: PASS'); process.exit(stale ? 2 : missed ? 1 : 0);
