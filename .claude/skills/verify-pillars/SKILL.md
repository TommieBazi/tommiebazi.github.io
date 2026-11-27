---
name: verify-pillars
description: Use when a change touches the four-pillar calculation in app/core.js (pillars, termTable, dongZhi, gz, idx60, add, solarCorr, eot) or app/lunar.js, or when a chart's year, month, day or hour pillar looks wrong. Runs an exhaustive boundary check of pillars() for both systems (amat and std) against textbook rules.
---

# Verify the four pillars

## What is promised, and what breaks if it is not

**Promise:** `pillars()` in `app/core.js` returns the right year, month, day and hour pillar for a birth time. Each pillar changes at exactly the instant its rule says, and at no other time.

**Harm if broken:** every reading built on the chart (strength, ten gods, luck pillars, the daily ฤกษ์ in `app/daily.js`) is about the wrong person. A boundary bug hits only people born close to a boundary, so ordinary tests do not catch it.

## What the check covers

`check.js` runs the real `pillars()` (no model of it) and compares against tables written out in `check.js` itself, not copied from `core.js`. Six properties:

| # | Property | Scope |
|---|---|---|
| 1 | Day pillar flips at 00:00 in `amat`, never inside a day, advances by one per day, and equals lunar-javascript's own day pillar | every day of 2024–2025, plus 1 Jan, 28 Feb, 29 Feb, 1 Mar and 31 Dec of every year 1900–2100 |
| 2 | Hour pillar follows 五鼠遁 in all 12 two-hour windows, at the first and last minute of each window | 60 consecutive days from 2024-01-01, so every day stem and branch |
| 3 | `amat`: month changes exactly at each 中氣, the year changes exactly at 冬至, the month holds steady between terms | every term 1901–2099, one minute either side |
| 4 | `std`: month changes exactly at each 節, the year exactly at 立春, and the month stem follows 五虎遁 from the year shown | every term 1901–2099, one minute either side |
| 5 | `amat` month stem follows 五虎遁 from the year shown, outside the two months after 冬至 | the 15th of every month 1901–2099 |
| 6 | Every pillar produced is a legal 60-cycle pair (stem and branch have the same parity) | every pillar produced above |

**Not covered:** true solar time (`solarCorr`, `eot`, the `lon` option), `lateZi` in `std`, `noTime` charts, `luck()` start ages, `months()`, `analyse()` and `strength()`, and the accuracy of the solar-term instants in `app/lunar.js`. Solar terms are taken from `lunar.js` as given. The check proves `core.js` uses them correctly, not that they are astronomically right. Years outside 1901–2099 are not checked.

## Run it

```bash
node .claude/skills/verify-pillars/check.js
```

About 40 seconds, Node only, nothing to install. Exit 0 means every property holds. Exit 1 means a property failed, with up to five counterexamples per property.

Read a counterexample as a sentence: `2023-12-22 … month just after is 癸亥, expected branch 子` means the chart for someone born one minute after 冬至 shows the wrong month. The time is Thai clock time for `amat` and `std` alike, and the check prints the term instant in UTC+8 (what `lunar.js` uses).

## Is the failure a real bug or a mistake in the check?

1. Take the first counterexample and compute the right answer by hand from the table in `check.js`. If the table is wrong, fix the table and say why in your commit message.
2. If the table is right, the bug is in `core.js` or `lunar.js`. Do not edit the check to make it pass. Report the counterexample in plain words to the owner.
3. If you changed `core.js` on purpose (for example, a new rule for the 子 hour), update the matching table in `check.js` in the same change and explain the new rule.

## Open question the check reports but does not fail

In `amat`, between 冬至 and 雨水 (the months 子 and 丑) the chart shows the **new** year with the month stem of the **old** year. Example: after 冬至 2022 the chart is 癸卯 year, 壬子 month, but 五虎遁 on 癸 gives 甲子. The check prints "398 of 398 sampled months" for this. It is confined to those two months in every year and always matches the old year's rule, so it is a consistent choice, not noise. Whether this is อ.มาศ's system as intended, or a bug, is the owner's decision. Property 5 fails if the pattern ever spreads outside those two months. If the owner rules it a bug, delete the open-question paragraph from `check.js`, extend property 5 to cover all months, and fix `core.js`.

## Prove the check still catches breaks

```bash
node .claude/skills/verify-pillars/selftest.js
```

About 5 minutes. It breaks a copy of `core.js` six ways (day offset, hour stem, hour window, year flip one hour late, 中氣 taken by whole day, std month shifted) and requires `check.js` to fail on each. Exit 2 with `STALE` means a mutant pattern no longer matches `core.js` after an edit: update the pattern. Run it after you change `check.js`. You never need to touch `app/core.js` to run it.

## Keeping it in step with the code

Covered code: `app/core.js` functions `pillars`, `termTable`, `dongZhi`, `gz`, `idx60`, `add`, `jdn`, `S`, `solMs`; the constants `QI`, `JIE`, `STEMS`, `BR`. Dependency: `app/lunar.js` (lunar-javascript by 6tail).

**Last confirmed to describe the code at commit `78ec627cbe388649ca7abbe5be12143634dcf723`.**

Before you finish a change, run `git diff 78ec627cbe388649ca7abbe5be12143634dcf723 -- app/core.js app/lunar.js`. If it touches the covered code, run the check. Move the commit above forward only after the check passes and you have confirmed the table above and the coverage list still describe the code at the new commit.
