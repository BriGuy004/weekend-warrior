/*
  THE WEEKEND WARRIOR 2027 — prototype engine.

  Every page reads the same simulated season from here, so the weekly board, the
  season board, the jackpot and the burn cards can never disagree.

  SAMPLE DATA. The teams, picks, finishes and purses are invented. What is real
  is the slate and the rules, both from the 2027 launch sheet. State lives in
  this browser's localStorage; nothing is sent anywhere.
*/
const SLATE = [
  ["Jan 21–24","The American Express",1],["Jan 27–30","The Sentry",1],["Feb 4–7","AT&T Pebble Beach Pro-Am",2],
  ["Feb 11–14","WM Phoenix Open",1],["Feb 18–21","Genesis Invitational",2],["Feb 25–28","Cognizant Classic",1],
  ["Mar 4–7","Cadillac Championship",2],["Mar 11–14","THE PLAYERS Championship",3],["Mar 18–21","Arnold Palmer Invitational",2],
  ["Mar 25–28","Texas Children's Houston Open",1],["Apr 1–4","Valero Texas Open",1],["Apr 8–11","Masters Tournament",3],
  ["Apr 15–18","RBC Heritage",2],["Apr 29–May 2","CJ Cup Byron Nelson",1],["May 6–9","Valspar Championship",1],
  ["May 13–16","Truist Championship",2],["May 20–23","PGA Championship",3],["May 27–30","Charles Schwab Challenge",1],
  ["Jun 3–6","Memorial Tournament",2],["Jun 10–13","RBC Canadian Open",1],["Jun 17–20","U.S. Open",3],
  ["Jun 24–27","Travelers Championship",2],["Jul 1–4","John Deere Classic",1],["Jul 8–11","Genesis Scottish Open",1],
  ["Jul 15–18","The Open Championship",3],["Jul 22–25","3M Open",1],["Jul 29–Aug 1","Sompo Championship",1],
  ["Aug 5–8","GO by Raymond James",1],["Aug 12–15","FedEx St. Jude Championship",2],["Aug 19–22","BMW Championship",2],
].map(([dates, name, tier], i) => ({ wk: i + 1, dates, name, tier,
  tierName: i === 7 ? "Players" : i >= 28 ? "Playoff" : { 1: "Regular", 2: "Signature", 3: "Major" }[tier] }));

/* Tournament logos in public/tournaments/, by week: { 1: "01-the-american-express.webp" }. A week with none shows no logo. */
const LOGOS = {
  1: "01-the-american-express.webp",
  2: "02-the-sentry.webp",
  3: "03-att-pebble-beach-pro-am.webp",
  4: "04-wm-phoenix-open.webp",
  5: "05-genesis-invitational.webp",
  6: "06-cognizant-classic.webp",
  7: "07-cadillac-championship.webp",
  8: "08-the-players-championship.webp",
  9: "09-arnold-palmer-invitational.webp",
  10: "10-texas-childrens-houston-open.webp",
  11: "11-valero-texas-open.webp",
  12: "12-masters-tournament.webp",
  13: "13-rbc-heritage.webp",
  14: "14-cj-cup-byron-nelson.webp",
  15: "15-valspar-championship.webp",
  16: "16-truist-championship.webp",
  17: "17-pga-championship.webp",
  18: "18-charles-schwab-challenge.webp",
  19: "19-memorial-tournament.webp",
  20: "20-rbc-canadian-open.webp",
  21: "21-us-open.webp",
  22: "22-travelers-championship.webp",
  23: "23-john-deere-classic.webp",
  24: "24-genesis-scottish-open.webp",
  25: "25-the-open-championship.webp",
  26: "26-3m-open.webp",
  27: "27-sompo-championship.webp",
  28: "28-go-by-raymond-james.webp",
  29: "29-fedex-st-jude-championship.webp",
  30: "30-bmw-championship.webp",
};

const LAST = SLATE.length, POT_SHARE = 50, YOU = 0;
const PURSE = { 1: 9500000, 2: 20000000, 3: 25000000 };   // sample purses
const CUT = 65;
/* Share of the purse by finish, 1st to 65th. */
const PAY = [18,10.9,6.9,4.9,4.1,3.625,3.375,3.125,2.925,2.725,2.525,2.325,2.125,1.925,1.825,1.725,1.625,1.525,1.425,1.325,
  1.225,1.125,1.045,.965,.885,.805,.775,.745,.715,.685,.655,.625,.595,.57,.545,.52,.495,.475,.455,.435,.415,.395,.375,.355,
  .335,.315,.295,.279,.265,.257,.251,.245,.241,.237,.235,.233,.231,.229,.227,.225,.223,.221,.219,.217,.215];

const TEAMS = ["YOUR TEAM","Two-Putt Posse","Sandbaggers","Fairway Bandits","Range Rats","Bogey Brigade","Mulligan Men",
  "Pin Seekers","Whiskey Slice","Duffer's Delight","Grip It & Rip It","Shankopotamus","The Back Nine","Cart Path Only",
  "Fore Play","Gimme Gang","Bunker Mentality","Lip Out Larrys","Worm Burners","The Yips","Three Jack City","Double Eagles",
  "Hosel Rockets","Breakfast Balls","Dew Sweepers","Chunk & Run","Stymied","Par-Tee Animals","Tee Time Tyrants",
  "Out of Bounds","Provisional Ball","Happy Hookers","Slice of Life","Birdie Juice","The Snowmen","Foot Wedge FC",
  "Greens in Regret","Wedge Issues","Divot Diggers","Skull & Bones","Nineteenth Hole","Putt Pirates","Rough Riders",
  "Albatross Club","Backspin Boys","The Starters","Flop Shots","Club Throwers","Drop Zone","Ball Markers"];
const ENTRIES = TEAMS.length;

const GOLFER = new Map(FIELD.map(g => [g.id, g]));
/* Rough strength, so the picks and finishes look like golf. Everyone else is 1. */
const STRONG = { 9478:6, 3470:5, 10140:4.5, 10592:4, 4375972:4, 4848:3.5, 5539:3.8, 4364873:3.5, 6007:3.4, 5860:3.4, 9780:3.4,
  5553:3, 5409:3.2, 9938:2.8, 8961:2.8, 4425906:2.8, 11378:2.6, 569:2.6, 9037:2.5, 5408:2.4, 11119:2.2, 9126:2.2, 4419142:2.2,
  1225:2, 4602673:2, 4410932:2.2, 7081:2, 10980:2, 388:1.8, 4690755:2, 10166:2, 10364:1.8, 5579:1.8 };
const str = id => STRONG[id] || 1;

/* Your sample history. Week 5 you missed the deadline; week 10 your pick withdrew before teeing off. */
const MINE = { 1:[388,7081], 2:[4419142,9126], 3:[9126,388], 4:[5860,569], 6:[11378,1225], 7:[4425906,4848],
  8:[5539,8961], 9:[9938,5408], 10:[6007,5409] };
/* How many entries had the winner, in the weeks already in the books. Later weeks are drawn at random. */
const HIT_PLAN = { 1:2, 2:0, 3:0, 4:1, 5:0, 6:0, 7:0, 8:2, 9:0, 10:0, 30:0 };
const WD_PLAN = { 10:6007 };

/* ---------- saved state ---------- */
const KEY = "ww27-prototype-v1";
const freshState = () => ({ week: 11, phase: "open", picks: {}, money: {}, unpaid: [17, 33, 46], odds: {} });
let state = freshState();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.week) state = { ...freshState(), ...s }; } catch { /* start fresh */ }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: lasts until you leave the page */ } }

/*
  Sample scores to par for a finishing order: the leader is out in front alone,
  the rest bunch up behind. Equal scores share a place, and share its money.
  `cut` = where the field was cut, or 0 while everyone is still playing.
  `thru` = holes played today (F when done), `today` = this round's score to par. Both null after a missed cut.
*/
function scoreboard(order, seed, best, cut) {
  const q = rng(seed), d = rng(seed + 7), board = new Map(), score = [];
  let x = best - Math.floor(q() * 7);
  order.forEach((id, i) => {
    if (cut && i === cut) x = 1;                                   // missed the cut: two rounds only
    else if (i === 1) x += 1 + Math.floor(q() * 2.4);
    else if (i) x += q() < (i < 12 ? .5 : cut ? .24 : .13) ? 1 : 0;
    score.push(x);
  });
  for (let i = 0; i < order.length;) {
    let j = i + 1;
    while (j < order.length && score[j] === score[i] && j !== cut) j++;
    for (let k = i; k < j; k++) {
      const out = !!cut && i >= cut, swing = cut ? 3 : 1;             // final: round 4 of 4. In play: round 2 of 2
      const today = Math.round(score[k] / (cut ? 4 : 2)) + Math.floor(d() * (2 * swing + 1)) - swing, holes = 10 + Math.floor(d() * 14);
      board.set(order[k], { finish: i + 1, tied: j - i, score: score[k], cut: out,
        today: out ? null : today, thru: out ? null : cut || holes > 17 ? "F" : holes });
    }
    i = j;
  }
  return board;
}

/* ---------- repeatable randomness ---------- */
function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function draw(r, used, boost, not) {
  const pool = FIELD.filter(g => !used.has(g.id) && g.id !== not);
  const w = pool.map(g => Math.pow(str(g.id), boost));
  let x = r() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) if ((x -= w[i]) <= 0) return pool[i].id;
  return pool[pool.length - 1].id;
}

/*
  Plays the season up to the current week, applying the rules as it goes.

  Week phases:  open   picks hidden, changeable
                locked first golfer has teed off, picks public
                final  results in, jackpot paid or rolled
*/
function buildSeason() {
  const entries = TEAMS.map((team, id) => ({ id, team, used: new Map(), weeks: [], money: 0, jackpot: 0, winners: 0, bigMoney: 0, best: 0 }));
  const weeks = [];
  let pot = 0;

  for (const t of SLATE) {
    if (t.wk > state.week) break;
    const phase = t.wk < state.week ? "final" : state.phase;
    const wk = { ...t, phase, rows: [], purse: PURSE[t.tier] };
    const r = rng(t.wk * 977);

    /* 1. the picks */
    for (const e of entries) {
      const er = rng(t.wk * 1009 + e.id * 7919);
      const skip = er() < .02, late = er() < .14;
      const a = draw(er, e.used, t.tier === 1 ? 1.5 : 2.3), b = draw(er, e.used, 1, a);
      const saved = state.picks[t.wk + ":" + e.id];
      let pick = null;
      if (saved) pick = saved;
      else if (e.id === YOU) pick = MINE[t.wk] ? { pick: MINE[t.wk][0], alt: MINE[t.wk][1] } : null;
      else if (!skip && !(phase === "open" && late)) pick = { pick: a, alt: b };
      wk.rows.push({ entry: e.id, ...(pick || { pick: null, alt: null }) });
    }

    if (phase !== "open") {
      /* 2. one golfer a week withdraws before teeing off; his alternates step in */
      const wd = WD_PLAN[t.wk] || FIELD[Math.floor(r() * FIELD.length)].id;
      wk.wd = wd;
      for (const row of wk.rows) {
        if (!row.pick) continue;
        row.altUsed = row.pick === wd;
        row.played = row.altUsed ? (row.alt === wd ? null : row.alt) : row.pick;
        if (row.played) entries[row.entry].used.set(row.played, t.wk);
      }
    }

    if (phase === "locked") {                      // in play: a sample look at the board after two rounds
      const lr = rng(t.wk * 577);
      wk.board = scoreboard(FIELD.filter(g => g.id !== wk.wd).map(g => [g.id, Math.pow(lr(), 1 / str(g.id))]).sort((x, y) => y[1] - x[1]).map(x => x[0]), t.wk * 331, -7, 0);
      for (const row of wk.rows) row.finish = row.played ? wk.board.get(row.played).finish : null;
    }

    const add = t.tier * ENTRIES;
    pot += add;
    wk.add = add; wk.pot = pot; wk.carried = pot - add;

    if (phase === "final") {
      /* 3. the finish */
      const n = new Map();
      for (const row of wk.rows) if (row.played && !(row.entry === YOU && t.wk > 10)) n.set(row.played, (n.get(row.played) || 0) + 1);
      const order = FIELD.filter(g => g.id !== wk.wd).map(g => [g.id, Math.pow(r(), 1 / str(g.id))]).sort((x, y) => y[1] - x[1]).map(x => x[0]);
      const want = t.wk in HIT_PLAN ? HIT_PLAN[t.wk] : (r() < .4 ? 1 + Math.floor(r() * 3) : 0);
      const win = order.find(id => (n.get(id) || 0) === want) ?? order[0];
      order.splice(order.indexOf(win), 1); order.unshift(win);
      wk.order = order;
      const board = wk.board = scoreboard(order, t.wk * 313, -12, CUT);
      wk.moneyOf = id => {
        const b = board.get(id), fixed = state.money[t.wk + ":" + id];
        if (fixed !== undefined) return fixed;
        if (!b || b.cut) return 0;
        const places = PAY.slice(b.finish - 1, b.finish - 1 + b.tied);
        return Math.round(wk.purse * places.reduce((x, y) => x + y, 0) / b.tied / 100);
      };

      for (const row of wk.rows) {
        const e = entries[row.entry];
        row.finish = row.played ? board.get(row.played).finish : null;
        row.money = row.played ? wk.moneyOf(row.played) : 0;
        row.won = row.finish === 1;
        e.money += row.money;
        if (row.won) e.winners++;
        if (t.tier === 3) e.bigMoney += row.money;
        e.best = Math.max(e.best, row.money);
      }

      /* 4. the Champion Jackpot: paid to whoever had the winner, otherwise it rolls */
      let hit = wk.rows.filter(x => x.won);
      if (!hit.length && t.wk === LAST) {          // the finale always pays
        const top = Math.max(...wk.rows.map(x => x.money));
        hit = wk.rows.filter(x => x.money === top && top > 0);
        wk.finale = true;
      }
      wk.hit = hit.map(x => x.entry);
      wk.share = hit.length ? pot / hit.length : 0;
      for (const row of hit) { row.jackpot = wk.share; entries[row.entry].jackpot += wk.share; }
      if (hit.length) pot = 0;
      wk.rows.forEach(x => { entries[x.entry].weeks.push({ wk: t.wk, ...x }); });
    } else {
      wk.rows.forEach(x => { entries[x.entry].weeks.push({ wk: t.wk, ...x }); });
    }
    weeks.push(wk);
  }

  const done = weeks.filter(w => w.phase === "final"), last = done[done.length - 1];
  const season = rank(entries);
  return { entries, season, weeks, now: weeks[weeks.length - 1], last, done };
}

/* Season Pot order, with the launch sheet's tiebreakers. */
function rank(list) {
  const s = [...list].sort((a, b) => b.money - a.money || b.winners - a.winners || b.bigMoney - a.bigMoney || b.best - a.best);
  s.forEach((e, i) => { e.pos = i + 1; });
  return s;
}

/* ---------- betting odds ----------
   Winner odds for a week, American style (+450 means $100 wins $450). The commissioner imports
   a fresh list the day before the tournament; until then every week has sample odds. */
function sampleOdds(wk) {
  const r = rng(wk * 911), o = {};
  for (const g of FIELD) {
    const s = str(g.id), base = g.id in STRONG ? 15000 / (s * s) : 4000 + r() * 30000;
    o[g.id] = Math.max(300, Math.round(base * (0.75 + r() * 0.5) / 50) * 50);
  }
  return o;
}
const oddsFor = wk => (state.odds[wk] && state.odds[wk].list) || sampleOdds(wk);
const oddsText = n => n == null ? "—" : n > 0 ? "+" + n : String(n);
/* Chance the odds imply, so +450 and -120 sort correctly against each other. */
const oddsChance = n => n == null ? -1 : n > 0 ? 100 / (n + 100) : -n / (-n + 100);
/* "+450", "450", "-120", "9/2" or "5.5" (decimal) to American. Null when it isn't odds. */
function parseOdds(t) {
  t = String(t).trim().replace(/^\+/, "");
  let m = t.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (m) { const d = +m[1] / +m[2]; return d >= 1 ? Math.round(d * 100) : Math.round(-100 / d); }
  if (/^-?\d+$/.test(t)) { const n = +t; return Math.abs(n) >= 100 ? n : null; }
  if (/^\d+\.\d+$/.test(t)) { const d = +t - 1; return d >= 1 ? Math.round(d * 100) : Math.round(-100 / d); }
  return null;
}
/* Golfer names as a sportsbook might spell them: no accents, no dots, any case. */
const nameKey = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.'’]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/* Why an entry can't take this pick, or null when it can. The same check runs for you and for the commissioner. */
function pickProblem(entry, pick, alt) {
  if (!pick || !alt) return "Choose a golfer and an alternate.";
  if (pick === alt) return "The alternate has to be a different golfer.";
  for (const id of [pick, alt]) {
    const wk = entry.used.get(id);
    if (wk && wk !== state.week) return GOLFER.get(id).name + " was used in week " + wk + ".";
  }
  return null;
}
