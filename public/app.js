/* The Weekend Warrior 2027 — prototype pages. Each HTML file names its page in <body data-page>. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const usd = n => "$" + (Number.isInteger(+n) ? (+n).toLocaleString("en-US") : (+n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
const nm = id => esc(GOLFER.get(id).name);
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th","st","nd","rd"][n % 10] || "th");
const dash = '<span class="dim">—</span>';
/* ESPN's resizer: a 176px photo instead of the full-size file. The pick card asks for a larger one. */
const photo = (g, w = 176, h = 128) => g.headshot.startsWith("/") ? g.headshot : g.headshot.replace("espncdn.com/i/", "espncdn.com/combiner/i?img=/i/") + "&w=" + w + "&h=" + h;
const team = id => '<a class="tm" href="/team?id=' + id + '">' + esc(TEAMS[id]) + '</a>';
const page = document.body.dataset.page;
const params = new URLSearchParams(location.search);
let S = buildSeason();

/* ---------- shell ---------- */
const ICON = {
  home:'<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  picks:'<path d="M6 21V3l11 4.5L6 12"/><path d="M3 21h9"/>',
  week:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  season:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM12 14v4M8 21h8M7 6H3v1a4 4 0 0 0 4 4M17 6h4v1a4 4 0 0 1-4 4"/>',
  jackpot:'<circle cx="12" cy="12" r="9"/><path d="M15 9c-.5-1-1.600-1.500-3-1.500-1.700 0-3 .8-3 2.200 0 3.200 6 1.400 6 4.600 0 1.400-1.300 2.200-3 2.200-1.500 0-2.700-.6-3.200-1.700M12 5.500v13"/>',
  admin:'<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>',
};
const TABS = [["home","/","Home"],["picks","/picks","Picks"],["week","/week","Leaderboard"],["season","/season","Season"],["jackpot","/jackpot","Purse"],["admin","/admin","Admin"]];
const TOP = [["popular","/popular","Popular"],["schedule","/schedule","Schedule"],["rules","/rules","Rules"]];
function shell() {
  const cur = k => k === page ? ' aria-current="page"' : "";
  document.body.insertAdjacentHTML("afterbegin",
    '<div class="sample">Prototype · <b>sample data, nothing is wired up</b></div>'
    + (page === "home" ? '<header class="mark"><img src="/logo.webp" width="860" height="574" alt="The Weekend Warrior 2027"></header>' : "")
    + '<div class="bar"><a class="bar-logo" href="/" aria-label="Home"><img src="/logo-sm.webp" alt="" height="40" width="60"></a><nav aria-label="More pages">'
    + TOP.map(([k,h,l]) => '<a href="'+h+'"'+cur(k)+'>'+l+'</a>').join("") + '<a href="/signin">Sign out</a></nav></div>');
  document.body.insertAdjacentHTML("beforeend",
    '<nav class="tabs" aria-label="Main"><ul>' + TABS.map(([k,h,l]) => '<li><a href="'+h+'"'+cur(k)+'><svg viewBox="0 0 24 24" aria-hidden="true">'+ICON[k]+'</svg>'+l+'</a></li>').join("") + '</ul></nav>'
    + '<div id="toast" role="status" aria-live="polite"></div>');
}
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("up"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("up"), 3200); }
const title = (h, sub) => '<div class="pagehead"><h1>' + h + '</h1>' + (sub ? '<p>' + sub + '</p>' : "") + '</div>';
const eyebrow = (l, r) => '<h2 class="eyebrow">' + l + ' <span class="rule"></span>' + (r ? ' <span class="n">' + r + '</span>' : "") + '</h2>';
const table = (cls, heads, rows) => '<div class="scroller"><table class="tbl ' + cls + '"><thead><tr>' + heads.map(h => Array.isArray(h) ? '<th class="'+h[1]+'">'+h[0]+'</th>' : '<th>'+h+'</th>').join("") + '</tr></thead><tbody>' + rows.join("") + '</tbody></table></div>';
const tier = t => '<span class="tier t' + t.tier + '">' + t.tierName + '</span>';
const render = html => { $("#app").innerHTML = html; };
/* All 30, in order, whichever weeks have been played. */
const weekSelect = sel => '<label class="wksel"><span class="sr">Tournament</span><select id="wk">' + SLATE.map(t => '<option value="'+t.wk+'"'+(t.wk===sel?" selected":"")+'>'+esc(t.name)+' · '+t.dates+'</option>').join("") + '</select></label>';
/* The top of a week's page: its logo, or its name when there isn't one yet. */
const weekHead = t => (LOGOS[t.wk] ? '<h1 class="sr">' + esc(t.name) + '</h1><img class="tlogo" src="/tournaments/' + LOGOS[t.wk] + '" alt="">' : title(esc(t.name))) + weekSelect(t.wk);
const askedWeek = n => { const k = n || +params.get("wk"); return k >= 1 && k <= LAST ? k : 0; };
const onWeek = fn => { $("#wk").onchange = e => { history.replaceState(null, "", "?wk=" + e.target.value); fn(+e.target.value); $("#wk").focus(); }; };

/* Sample deadline, held for the visit so the clock doesn't restart on every page. */
function startClock() {
  if (!$("#clock")) return;
  let end = +sessionStorage.getItem("ww-deadline");
  if (!end || end < Date.now()) { end = Date.now() + 224527000; sessionStorage.setItem("ww-deadline", end); }
  const p = n => String(n).padStart(2, "0");
  const tick = () => { const el = $("#clock"); if (!el) return; let s = Math.max(0, Math.floor((end - Date.now()) / 1000));
    el.textContent = Math.floor(s/86400) + "d " + p(Math.floor(s/3600)%24) + ":" + p(Math.floor(s/60)%60) + ":" + p(s%60); };
  tick(); clearInterval(startClock.t); startClock.t = setInterval(tick, 1000);
}
const deadline = () => {
  const ph = S.now.phase;
  if (ph === "locked") return liveCard();
  return '<div class="deadline">' + (ph === "open"
    ? '<p class="lbl">Picks close at the first tee</p><p class="clock" id="clock"></p><p class="sub">Every pick stays hidden until then. Miss it and you get $0 this week, but nobody gets burned.</p>'
    : ph === "locked" ? ""
    : '<p class="lbl">Season complete</p><p class="clock">Final</p><p class="sub">The last putt has dropped. See the <a href="/season">season standings</a>.</p>') + '</div>';
};
const live = () => S.now;

/* Once the first golfer tees off, the countdown's spot shows your golfer, live. */
function liveCard() {
  const w = S.now, me = w.rows[YOU], g = me.played && GOLFER.get(me.played), b = g && w.board.get(me.played);
  if (!b) return '<div class="deadline mine"><p class="lbl">Your Pick</p><p class="who">No pick this week</p><p class="sub">$0 this week, nobody burned.</p></div>';
  const stat = (k, v) => '<div><span class="k">' + k + '</span><b>' + v + '</b></div>';
  return '<a class="deadline mine" href="/week?wk=' + w.wk + '"><p class="lbl">Your Pick</p>'
    + (g.headshot ? '<img src="' + photo(g, 280, 204) + '" alt="" width="120" height="120">' : "")
    + '<p class="who">' + esc(g.name) + '</p>' + (me.altUsed ? '<p class="sub">Your alternate. ' + nm(me.pick) + ' withdrew before teeing off.</p>' : "")
    + '<div class="stats">' + stat("Score", par(b.score)) + stat("Thru", b.cut ? "MC" : esc(b.thru ?? "—")) + stat("Place", place(b)) + '</div></a>';
}
/* A golfer's score to par, and his place. */
const toPar = n => n === 0 ? "E" : n > 0 ? "+" + n : "−" + -n;
const par = n => '<b class="money' + (n < 0 ? " red" : "") + '">' + toPar(n) + '</b>';
const place = b => b.cut ? "MC" : (b.tied > 1 ? "T" + b.finish : ord(b.finish));
const payout = e => e.jackpot + (S.done.length === LAST && e.pos === 1 ? ENTRIES * POT_SHARE : 0);

function jackpotSentence(w) {
  const next = SLATE[w.wk], rolled = [];
  for (let i = w.wk - 2; i >= 0 && !S.weeks[i].hit?.length; i--) rolled.unshift(S.weeks[i].wk);
  return (w.carried ? usd(w.carried) + " rolled over from " + plural(rolled.length, "week") + ", plus " : "")
    + usd(w.add) + " added this week ($" + w.tier + " × " + ENTRIES + " entries). "
    + (next ? "If nobody has the winner, it rolls to the next event, " + esc(next.name) + ", which adds " + usd(next.tier * ENTRIES) + "."
            : "This is the finale, so it pays no matter what.");
}
function jackpotResult(w) {
  if (w.phase !== "final") return '<span class="res hit">Live · ' + usd(w.pot) + '</span>';
  if (!w.hit.length) return '<span class="res">Rolled over · ' + usd(w.pot) + '</span>';
  return '<span class="res hit">' + usd(w.pot) + (w.hit.length > 1 ? " split " + w.hit.length + " ways" : " to " + team(w.hit[0])) + '</span>';
}

/* ---------- HOME ---------- */
function home() {
  const w = live(), you = S.entries[YOU], mine = w.rows[YOU], set = !!mine.pick;
  /* A short leaderboard card. Each row: [team, amount, is you, place]. */
  const mini = (t, href, rows) => '<a class="card mini" href="'+href+'">' + (t ? '<h3>'+t+'</h3>' : "") + (rows.length ? '<ol>'+rows.map((r, i) => '<li data-pos="'+(r[3] || i + 1)+'" class="'+(r[2]?"me":"")+(r[3] && r[3] > rows.length ? " gap" : "")+'"><span>'+esc(r[0])+'</span><b class="money">'+r[1]+'</b></li>').join("")+'</ol>' : '<p>Nothing yet.</p>') + '</a>';
  const top5 = S.season.slice(0, 5).map(e => [e.team, usd(e.money), e.id === YOU, e.pos]);
  if (you.pos > 5) top5.push([you.team, usd(you.money), true, you.pos]);
  const lastRows = S.last ? [...S.last.rows].sort((a,b) => b.money - a.money).slice(0,5) : [];
  render('<section class="hero">'
    + '<p class="kick"><span class="n">WK ' + w.wk + ' / ' + LAST + '</span> ' + w.dates + '</p><h1 class="big">' + esc(w.name) + '</h1>'
    + '<ul class="facts"><li>' + w.tierName + ' event</li><li>Sample prize money <span class="money">' + usd(w.purse) + '</span></li></ul>'
    + '<div class="state ' + (set ? "locked" : "") + '"><div class="who"><strong>' + (set ? nm(mine.pick) : w.phase === "open" ? "You haven't picked yet" : "No pick this week") + '</strong><em>'
    + (w.board && mine.played ? (mine.altUsed ? nm(mine.played) + " is in for him. " : "") + toPar(w.board.get(mine.played).score) + ", " + place(w.board.get(mine.played)) : set ? "Alternate: " + nm(mine.alt) : w.phase === "open" ? "Choose a golfer and an alternate." : "$0 this week, nobody burned.") + '</em></div>'
    + (w.phase === "open" ? '<a class="btn" href="/picks">' + (set ? "Change pick" : "Make your pick") + '</a>' : '<a class="btn" href="/week?wk=' + w.wk + '">See the board</a>') + '</div></section>'
    + '<section class="duo"><a class="jp-main" href="/jackpot"><h2>Purse</h2><span class="tip">Pick the winner, take the pot</span><span class="jp-amt money">' + usd(w.pot) + '</span><span class="sub">' + jackpotSentence(w) + '</span></a>'
    + deadline() + '</section>'
    + '<section>' + eyebrow("Leaderboards")
    + '<div class="two">' + mini(S.last ? "Week " + S.last.wk + " · " + esc(S.last.name) : "Last week", "/week", lastRows.map(r => [TEAMS[r.entry], usd(r.money), r.entry === YOU]))
    + mini("", "/season", top5) + '</div></section>');
  startClock();
}

/* ---------- PICKS ---------- */
let sel = null, slot = "pick", filter = "all", editing = false, order = "az";
/* When a list of odds came in, in words. */
const stamp = X => new Date(X.at).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
function picks() {
  const w = live(), saved = w.rows[YOU], you = S.entries[YOU];
  if (!sel) { sel = { pick: saved.pick, alt: saved.alt }; editing = !saved.pick; }
  const open = w.phase === "open", burned = [...you.used].filter(([,k]) => k <= w.wk).length;
  render('<div class="center">' + title("Your Pick") + '</div>'
    + '<div class="state pickcard" id="state"><div class="slots" role="group" aria-label="Your pick and alternate">'
    + '<button class="slot" data-slot="pick" type="button"><span class="k">Your Pick</span><span class="face" id="f-pick"></span><strong id="s-pick"></strong></button>'
    + '<button class="slot" data-slot="alt" type="button"><span class="k">Alternate</span><span class="face" id="f-alt"></span><strong id="s-alt"></strong></button></div>'
    + '<p class="sub" id="state-sub"></p><div class="acts"><button class="btn ghost" id="change" type="button">Change</button><button class="btn" id="lock" type="button">Lock in</button></div></div>'
    + (open ? '<section>' + '<div class="center fieldhead"><h2>' + esc((/^the /i.test(w.name) ? "" : "The ") + w.name) + ' Field</h2><p id="hdr-count"></p></div>'
    + '<div class="sheet-head"><input class="search" id="q" type="search" placeholder="Search the field" aria-label="Search the field"><span class="count"><b id="c-live"></b> you can still use · <b id="c-used"></b> burned</span>'
    + '<div class="chips" role="group" aria-label="Filter the field">' + [["all","All"],["live","Available"],["used","Burned"]].map(([f,l]) => '<button class="chip" type="button" data-f="'+f+'">'+l+'</button>').join("") + '</div>'
    + '<div class="chips sort" role="group" aria-label="Sort the field"><span>Sort</span>' + [["az","A to Z"],["odds","Betting odds"]].map(([f,l]) => '<button class="chip" type="button" data-o="'+f+'">'+l+'</button>').join("") + '</div></div><ul class="field" id="field"></ul>'
    + '<p class="note" id="odds-note"></p></section>' : "")
    + '<section>' + eyebrow("Your burn card", burned + " burned · " + usd(you.money) + " banked") + burnCard(you) + '</section>');
  paint();
  $$(".slot").forEach(b => b.onclick = () => { slot = b.dataset.slot; paint(); });
  $("#change").onclick = () => { editing = true; slot = "pick"; paint(); };
  $("#lock").onclick = () => {
    const bad = pickProblem(S.entries[YOU], sel.pick, sel.alt); if (bad) return toast(bad);
    state.picks[state.week + ":" + YOU] = { ...sel }; save(); S = buildSeason(); editing = false; paint();
    toast(GOLFER.get(sel.pick).name + " is in for week " + state.week + ".");
  };
  if (open) { $("#q").oninput = paintField; $$("[data-f]").forEach(c => c.onclick = () => { filter = c.dataset.f; paintField(); }); $$("[data-o]").forEach(c => c.onclick = () => { order = c.dataset.o; paintField(); }); }
}
function paint() {
  const open = live().phase === "open", edit = open && editing;
  for (const k of ["pick","alt"]) { const el = $("#s-" + k); el.textContent = sel[k] ? GOLFER.get(sel[k]).name : !open ? "None" : k === "pick" ? "Choose a golfer" : "Choose a backup"; el.classList.toggle("empty", !sel[k]);
    const g = GOLFER.get(sel[k]); $("#f-" + k).innerHTML = g && g.headshot ? '<img src="' + photo(g, 420, 305) + '" alt="">' : ""; }
  $$(".slot").forEach(b => { b.disabled = !edit; b.classList.toggle("on", edit && b.dataset.slot === slot); b.setAttribute("aria-pressed", edit && b.dataset.slot === slot); });
  $("#state").classList.toggle("locked", !edit && !!sel.pick);
  $("#lock").hidden = !edit; $("#change").hidden = !open || edit; $("#lock").disabled = !(sel.pick && sel.alt);
  $("#state-sub").textContent = !open ? "The first golfer has teed off, so picks can't change."
    : !edit ? "You're in. Nobody sees it until the first tee, and you can change it until then."
    : !sel.pick ? "Choose your golfer from the field below." : !sel.alt ? "Now choose an alternate. He plays only if your pick withdraws before teeing off, and he's burned only if he plays."
    : "Both set. Lock it in.";
  if (open) paintField();
}
function paintField() {
  const q = $("#q").value.trim().toLowerCase(), used = S.entries[YOU].used, edit = editing;
  const odds = oddsFor(state.week);
  const rows = FIELD.filter(g => g.name.toLowerCase().includes(q) && (filter === "all" || (filter === "used") === used.has(g.id)));
  if (order === "odds") rows.sort((a, b) => oddsChance(odds[b.id]) - oddsChance(odds[a.id]) || a.name.localeCompare(b.name));
  $("#field").innerHTML = rows.map(g => {
    const wk = used.get(g.id), role = sel.pick === g.id ? "pick" : sel.alt === g.id ? "alt" : "";
    return '<li><button type="button" class="g' + (wk ? " used" : "") + (role ? " sel" : "") + '" data-id="' + g.id + '"' + (wk ? ' aria-disabled="true"' : "") + '>'
      + (g.headshot ? '<img class="pic" src="' + photo(g) + '" alt="" width="64" height="64" loading="lazy">' : '<span class="pic"></span>') + '<span class="nm">' + esc(g.name) + '</span>'
      + (wk ? '<span class="stamp">WK ' + wk + '</span>' : role ? '<span class="tag ' + role + '">' + role.toUpperCase() + '</span>' : order === "odds" ? '<span class="odds">' + oddsText(odds[g.id]) + '</span>' : '<span class="ctry">' + esc(g.flag || "") + '</span>') + '</button></li>';
  }).join("") || '<li class="none">No golfers match.</li>';
  $("#c-used").textContent = used.size; $("#c-live").textContent = FIELD.length - used.size; $("#hdr-count").textContent = rows.length + " shown";
  $$("[data-f]").forEach(c => { c.classList.toggle("on", c.dataset.f === filter); c.setAttribute("aria-pressed", c.dataset.f === filter); });
  $$("[data-o]").forEach(c => { c.classList.toggle("on", c.dataset.o === order); c.setAttribute("aria-pressed", c.dataset.o === order); });
  const imp = state.odds[state.week];
  $("#odds-note").textContent = order !== "odds" ? "" : imp ? "Odds to win, updated " + stamp(imp) + "." : "Sample odds to win. The real odds go up the day before the tournament.";
  $("#field").onclick = e => {
    const b = e.target.closest(".g"); if (!b) return; const id = +b.dataset.id;
    if (used.has(id)) return toast("You used " + GOLFER.get(id).name + " in week " + used.get(id) + ".");
    if (!edit) return toast("Hit Change to pick someone else.");
    const other = slot === "pick" ? "alt" : "pick"; if (sel[other] === id) sel[other] = sel[slot];
    sel[slot] = id; if (slot === "pick" && !sel.alt) slot = "alt"; paint();
    $('.g[data-id="' + id + '"]')?.focus({ preventScroll: true });
  };
}
function burnCard(e) {
  const rows = e.weeks.filter(w => S.weeks[w.wk - 1].phase !== "open");
  return '<ul class="burn-grid">' + rows.map(w => {
    const fin = S.weeks[w.wk - 1].phase === "final", n = '<span class="wk">' + String(w.wk).padStart(2,"0") + '</span>';
    if (!w.played) return '<li class="plate skip">' + n + '<span class="nm">No pick, nobody burned</span><span class="amt">$0</span></li>';
    return '<li class="plate' + (fin && !w.money ? " zero" : "") + '">' + n + '<span class="nm">' + nm(w.played) + '</span>' + (w.altUsed ? '<span class="alt" title="' + nm(w.pick) + ' withdrew before teeing off">alt</span>' : "")
      + '<span class="amt">' + (!fin ? "in play" : w.money ? usd(w.money) : "missed cut") + '</span></li>'; }).join("") + '</ul>';
}

/* ---------- THIS WEEK ---------- */
function week(n) {
  const def = S.now.phase === "open" ? (S.last || S.now) : S.now, k = askedWeek(n) || def.wk, w = S.weeks[k - 1];
  if (!w) {                                      // a week that hasn't opened
    const t = SLATE[k - 1];
    render('<div class="center">' + weekHead(t) + '</div><div class="two wkcards"><div class="card"><h3>Picks</h3><p class="holder">Not open yet</p><p class="detail">The pool is on week ' + S.now.wk + ", " + esc(S.now.name) + '</p></div><div class="card"><h3>Adds to the Purse</h3><p class="holder money">' + usd(t.tier * ENTRIES) + '</p><p class="detail">' + t.tierName + " event, $" + t.tier + " × " + ENTRIES + ' entries, plus anything rolled over</p></div></div>');
    return onWeek(week);
  }
  let body;
  if (w.phase === "open") {
    const inN = w.rows.filter(r => r.pick).length;
    body = '<div class="notice"><b>' + inN + ' of ' + ENTRIES + ' picks are in.</b> Golfers stay hidden until the first tee. Then every pick shows up here.</div>'
      + '<ul class="pickstat">' + w.rows.map(r => '<li class="' + (r.pick ? "in" : "") + '">' + team(r.entry) + '<span>' + (r.pick ? "Picked" : "No pick yet") + '</span></li>').join("") + '</ul>';
  } else {
    const fin = w.phase === "final", rows = [...w.rows].sort((a,b) => b.money - a.money || (a.finish||999) - (b.finish||999) || a.entry - b.entry), key = r => fin ? r.money : r.finish || 999;
    let pos = 0, prev = null;
    const trs = rows.map((r,i) => { const b = r.played && w.board.get(r.played); if (key(r) !== prev) { pos = i + 1; prev = key(r); }
      const who = name => r.played ? '<b>' + name + '</b>' + (r.altUsed ? ' <span class="alt">alt</span>' : "") : "No pick";
      return '<tr class="' + (r.entry === YOU ? "you" : "") + '"><td class="pos">' + (r.played ? pos : "") + '</td><td>' + team(r.entry) + '<span class="pick under">' + who(r.played && esc(GOLFER.get(r.played).short)) + '</span></td><td class="pick">' + who(r.played && nm(r.played)) + '</td>'
        + '<td class="num score">' + (b ? par(b.score) : dash) + '</td><td class="num">' + (b?.thru ?? dash) + '</td><td class="num score today">' + (b && !b.cut ? par(b.today) : dash) + '</td><td class="num">' + (b ? place(b) : dash) + '</td><td class="amt money">' + (fin ? usd(r.money) : dash) + '</td></tr>'; });
    body = (fin ? '<div class="two wkcards"><div class="card"><h3>Tournament winner</h3><p class="holder">' + nm(w.order[0]) + '</p><p class="detail">' + (w.hit.length && !w.finale ? "Picked by " + w.hit.map(team).join(", ") : "Nobody picked him") + '</p></div>'
      + '<div class="card"><h3>Purse</h3><p class="holder money">' + usd(w.pot) + '</p><p class="detail">' + (w.finale ? "Finale rule: to the top-earning BMW pick, " + w.hit.map(team).join(", ") : w.hit.length ? (w.hit.length > 1 ? "Split " + w.hit.length + " ways, " + usd(w.share) + " each" : "Won outright") : "Rolled over to the next tournament") + '</p></div></div>'
      : '<div class="notice"><b>In play, round 2.</b> Sample scores. Money posts when the tournament is final.</div>')
      + table("weekb", ["", "Team", "Golfer", ["Total","num"], ["Thru","num"], ["Today","num"], ["Place","num"], ["Money","amt"]], trs)
      + '<p class="note">' + nm(w.wd) + ' withdrew before teeing off, so anyone who had him got their alternate. MC = missed the cut.</p>';
  }
  render('<div class="center">' + weekHead(w) + '</div>' + body); onWeek(week);
}

/* ---------- SEASON ---------- */
function season() {
  const lead = S.season[0];
  render('<div class="center seasonhead"><img class="tlogo" src="/bushwood.webp" alt="Bushwood Country Club">' + title("Season Leaderboard")
    + '<div class="card potcard"><img src="/caddyshack.webp" alt="" width="420" height="401"><div><h3 class="sr">Season Pot</h3><p class="holder money">' + usd(ENTRIES * POT_SHARE) + '</p></div><img class="flip" src="/caddyshack.webp" alt="" width="420" height="401"></div></div>'
    + table("board seasont", ["", "Team", ["Player Earnings","amt"], ["Wins","num"], ["Payout Earnings","amt"]],
      S.season.map(e => '<tr class="' + (e.id === YOU ? "you" : "") + '"><td class="pos">' + e.pos + '</td><td>' + team(e.id) + '</td><td class="amt money">' + usd(e.money) + '</td><td class="num">' + (e.winners || dash) + '</td><td class="amt money paid">' + (payout(e) ? usd(payout(e)) : dash) + '</td></tr>'))
    + '<p class="note">Player Earnings is the prize money your golfers have won, and it decides the Season Pot. Payout Earnings is what you\'ve won from the pool. Ties break on wins, then money at the majors and THE PLAYERS, then best single tournament. Tap a team to see its season.</p>');
}

/* ---------- JACKPOT ---------- */
function jackpot() {
  const w = live(), paid = S.done.reduce((s,x) => s + (x.hit.length ? x.pot : 0), 0), won = S.entries.filter(e => e.jackpot).sort((a,b) => b.jackpot - a.jackpot);
  render(title("Purse", "Pick the tournament winner and take the pot. Nobody has him? It rolls over and grows.")
    + '<div class="jp"><div class="jp-main"><p class="lbl">' + (w.phase === "final" ? "Final purse" : "Live this week") + ' · ' + esc(w.name) + '</p><p class="jp-amt money">' + usd(w.pot) + '</p><p class="sub">' + (w.phase === "final" ? "Paid to " + w.hit.map(team).join(", ") + "." : jackpotSentence(w)) + '</p></div>'
    + '<div class="fund"><h3>How it\'s funded, per entry</h3><ul><li><span>15 regular events × $1</span><span class="money">$15</span></li><li><span>8 Signature + 2 playoff events × $2</span><span class="money">$20</span></li><li><span>THE PLAYERS + 4 majors × $3</span><span class="money">$15</span></li><li><span>Total</span><span class="money">$50</span></li></ul></div></div>'
    + '<section>' + eyebrow("Purse history", usd(paid) + " paid so far")
    + table("jph", [["Wk","pos"], "Tournament", "Winner", ["Pot","amt"], "Result"], [...S.done].reverse().map(x => '<tr><td class="pos">' + x.wk + '</td><td>' + esc(x.name) + '</td><td>' + nm(x.order[0]) + '</td><td class="amt money">' + usd(x.pot) + '</td><td>' + (x.hit.length ? '<span class="paid">' + x.hit.map(team).join(", ") + (x.hit.length > 1 ? " · " + usd(x.share) + " each" : "") + '</span>' + (x.finale ? " (finale rule)" : "") : '<span class="dim2">Rolled over</span>') + '</td></tr>')) + '</section>'
    + '<section>' + eyebrow("Purse winners", plural(won.length, "team")) + '<ul class="pickstat">' + won.map(e => '<li class="in">' + team(e.id) + '<span class="money">' + usd(e.jackpot) + '</span></li>').join("") + '</ul></section>');
}

/* ---------- POPULAR ---------- */
function popular(n) {
  const weeks = S.weeks.filter(w => w.phase !== "open"), k = askedWeek(n) || weeks[weeks.length - 1].wk, w = weeks.find(x => x.wk === k);
  const head = '<div class="center">' + title("Popular Picks") + weekSelect(k) + '</div>';
  if (!w) { render(head + '<div class="notice"><b>Nothing to show yet.</b> Picks stay hidden until the first tee of ' + esc(SLATE[k - 1].name) + ", " + SLATE[k - 1].dates + '.</div>'); return onWeek(popular); }
  const by = new Map(); w.rows.forEach(r => { if (r.played) by.set(r.played, [...(by.get(r.played) || []), r.entry]); });
  const list = [...by].sort((a,b) => b[1].length - a[1].length);
  const burned = new Map(); S.entries.forEach(e => e.used.forEach((_, id) => burned.set(id, (burned.get(id) || 0) + 1)));
  const top = [...burned].sort((a,b) => b[1] - a[1]).slice(0, 12);
  render(head
    + '<ul class="popg">' + list.map(([id, t]) => { const g = GOLFER.get(id);
      return '<li>' + (g.headshot ? '<img src="' + photo(g, 280, 204) + '" alt="" width="120" height="120" loading="lazy">' : '<span class="nopic"></span>') + '<b class="nm">' + nm(id) + '</b>'
        + '<span class="n money">' + t.length + '</span><span class="k">' + (t.length === 1 ? "pick" : "picks") + '</span>'
        + (w.phase === "final" ? '<span class="won">' + (w.moneyOf(id) ? usd(w.moneyOf(id)) : "missed cut") + '</span>' : "") + '</li>'; }).join("") + '</ul>'
    + '<section>' + eyebrow("Most burned this season", "Teams who can't use him again") + '<ul class="pickstat">' + top.map(([id,c]) => '<li><span class="gn">' + nm(id) + '</span><span class="money">' + c + ' of ' + ENTRIES + '</span></li>').join("") + '</ul></section>'); onWeek(popular);
}

/* ---------- SCHEDULE ---------- */
function schedule() {
  render(title("Schedule", "30 tournaments, January 21 to August 22, 2027.")
    + table("slate", [["Wk","pos"], "Dates", "Tournament", "Tier", ["Purse add","amt"], "Purse"], SLATE.map(t => { const w = S.weeks[t.wk - 1];
      return '<tr class="' + (!w ? "" : w === S.now && w.phase !== "final" ? "now" : "done") + '"><td class="pos">' + t.wk + '</td><td>' + t.dates + '</td><td>' + (w ? '<a class="tm" href="/week?wk=' + t.wk + '">' + esc(t.name) + '</a>' : esc(t.name)) + (t.wk === LAST ? " (finale)" : "") + '</td><td>' + tier(t) + '</td><td class="amt money">' + usd(t.tier * ENTRIES) + '</td><td>' + (w ? jackpotResult(w) : "") + '</td></tr>'; }))
    + '<p class="note">Opposite-field events, the Zurich Classic team event and the TOUR Championship aren\'t on the slate. Purse adds are shown at ' + ENTRIES + ' entries.</p>');
}

/* ---------- TEAM ---------- */
function teamPage() {
  const e = S.entries[+params.get("id") || 0] || S.entries[0];
  render('<p class="back"><a href="/season">← Season Leaderboard</a></p>' + title(esc(e.team), ord(e.pos) + " of " + ENTRIES)
    + '<div class="two three"><div class="card"><h3>Player Earnings</h3><p class="holder money">' + usd(e.money) + '</p></div><div class="card"><h3>Wins</h3><p class="holder money">' + e.winners + '</p></div><div class="card"><h3>Payout Earnings</h3><p class="holder money">' + usd(payout(e)) + '</p></div></div>'
    + table("teamt", [["Wk","pos"], "Tournament", "Golfer", ["Place","num"], ["Money","amt"], ["Purse","amt"]], [...e.weeks].reverse().map(r => { const w = S.weeks[r.wk - 1], fin = w.phase === "final";
      return '<tr><td class="pos">' + r.wk + '</td><td><a class="tm" href="/week?wk=' + r.wk + '">' + esc(w.name) + '</a></td><td class="pick">' + (w.phase === "open" ? (r.pick ? "Picked, hidden until the first tee" : "No pick yet") : r.played ? '<b>' + nm(r.played) + '</b>' + (r.altUsed ? ' <span class="alt">alt for ' + nm(r.pick) + '</span>' : "") : "No pick") + '</td><td class="num">' + (w.board && r.played ? place(w.board.get(r.played)) : dash) + '</td><td class="amt money">' + (fin ? usd(r.money) : dash) + '</td><td class="amt money paid">' + (r.jackpot ? usd(r.jackpot) : "") + '</td></tr>'; }))
    + '<section>' + eyebrow("Burn card", e.used.size + " burned") + burnCard(e) + '</section>');
}

/* ---------- ADMIN ---------- */
let who = null;
function admin() {
  const w = live(), missing = w.rows.filter(r => !r.pick), paidN = ENTRIES - state.unpaid.length, over = w.phase === "final";
  const step = { open: ["Lock the week", "Stands in for the first tee time: every pick goes public and can't be changed by players."], locked: ["Post results", "Stands in for official money coming in. Scores the week, then pays the Purse or rolls it over."], final: w.wk < LAST ? ["Open week " + (w.wk + 1), esc((SLATE[w.wk] || {}).name || "") + " opens for picks."] : null }[w.phase];
  const opt = (id, s) => '<option value="' + id + '"' + (id === s ? " selected" : "") + '>' + nm(id) + '</option>';
  const ent = who ?? (missing[0] || w.rows[0]).entry, E = S.entries[ent], row = w.rows[ent], free = FIELD.filter(g => !E.used.has(g.id) || E.used.get(g.id) === w.wk);
  const showPick = w.phase !== "open";
  const graded = S.last;
  render(title("Commissioner", "Only you would see this page. Buttons here change the sample season on this device only.")
    + '<section>' + eyebrow("This week", "Week " + w.wk + " · " + esc(w.name)) + '<ol class="steps">' + [["open","Picks open"],["locked","Locked"],["final","Final"]].map(([k,l]) => '<li class="' + (k === w.phase ? "on" : "") + '">' + l + '</li>').join("") + '</ol>'
    + (step ? '<div class="state"><p class="sub">' + step[1] + '</p><button class="btn" id="step" type="button">' + step[0] + '</button></div>' : '<div class="notice"><b>The season is over.</b> ' + esc(S.season[0].team) + ' wins the Season Pot.</div>') + '</section>'
    + '<section>' + eyebrow(w.phase === "open" ? "Still need a pick" : "No pick this week", plural(missing.length, "team"))
    + (missing.length ? '<ul class="pickstat">' + missing.map(r => '<li>' + team(r.entry) + (over ? "<span>$0</span>" : '<button class="lnk" type="button" data-who="' + r.entry + '" aria-label="Enter pick for ' + esc(TEAMS[r.entry]) + '">Enter pick</button>') + '</li>').join("") + '</ul>' : '<p class="note">Everyone is in.</p>') + '</section>'
    + (over ? "" : '<section id="enter">' + eyebrow("Enter a pick for a team") + '<p class="note top">For a pick that came in by text or email. The no-repeat rule still applies, so burned golfers aren\'t listed.' + (showPick ? "" : " Existing picks stay hidden from you too until the first tee.") + '</p><form class="form" id="pf"><label>Team<select id="f-team">' + TEAMS.map((t,i) => '<option value="'+i+'"'+(i===ent?" selected":"")+'>'+esc(t)+(w.rows[i].pick ? " (picked)" : "")+'</option>').join("") + '</select></label><label>Golfer<select id="f-pick"><option value="">Choose</option>' + free.map(g => opt(g.id, showPick ? row.pick : 0)).join("") + '</select></label><label>Alternate<select id="f-alt"><option value="">Choose</option>' + free.map(g => opt(g.id, showPick ? row.alt : 0)).join("") + '</select></label><button class="btn">Save pick</button></form></section>')
    + (graded ? '<section>' + eyebrow("Correct official money", "Week " + graded.wk + " · " + esc(graded.name)) + '<p class="note top">If the feed is wrong, type the right number. Every leaderboard updates.</p><form class="form" id="mf"><label>Golfer<select id="m-g">' + graded.order.slice(0, CUT).map(id => '<option value="'+id+'">'+nm(id)+' · '+usd(graded.moneyOf(id))+'</option>').join("") + '</select></label><label>Official money ($)<input id="m-v" type="number" min="0" step="1" required></label><button class="btn">Save</button></form></section>' : "")
    + (w.phase === "open" ? '<section id="odds">' + eyebrow("Betting odds", "Week " + w.wk + " · " + esc(w.name)) + '<p class="note top">' + (state.odds[w.wk] ? "Imported " + stamp(state.odds[w.wk]) + ", " + plural(Object.keys(state.odds[w.wk].list).length, "golfer") + ". Players can sort the field by these." : "Showing sample odds. Paste the sportsbook's winner odds the day before the tournament, one golfer per line, like <b>Scottie Scheffler +450</b> or <b>Rory McIlroy, 9/1</b>.") + '</p>'
    + '<form id="of"><textarea id="o-txt" rows="6" aria-label="Odds, one golfer per line" placeholder="Scottie Scheffler +450&#10;Rory McIlroy +900&#10;Xander Schauffele 12/1"></textarea><div class="acts"><button class="btn" type="submit">Import odds</button>' + (state.odds[w.wk] ? '<button class="btn ghost" type="button" id="o-clear">Back to sample odds</button>' : "") + '</div></form><p class="note" id="o-miss"></p></section>' : "")
    + '<section>' + eyebrow("Entries and payments", paidN + " of " + ENTRIES + " paid · " + usd(paidN * 100) + " of " + usd(ENTRIES * 100)) + '<input class="search" id="pq" type="search" placeholder="Find a team" aria-label="Find a team"><ul class="pickstat pay" id="pay"></ul></section>'
    + '<section>' + eyebrow("Prototype") + '<div class="state"><p class="sub">Puts the sample season back to week 11 and clears your changes on this device.</p><button class="btn ghost" id="reset" type="button">Reset sample season</button></div></section>');

  const redo = msg => { save(); S = buildSeason(); admin(); if (msg) toast(msg); };
  if (step) $("#step").onclick = () => {
    if (w.phase === "open") { state.phase = "locked"; redo("Week " + w.wk + " is locked. Picks are public."); }
    else if (w.phase === "locked") { state.phase = "final"; save(); S = buildSeason(); const f = S.now; admin(); toast(GOLFER.get(f.order[0]).name + " won. " + (f.hit.length ? usd(f.pot) + " purse paid to " + plural(f.hit.length, "team") + "." : usd(f.pot) + " rolls over.")); }
    else { state.week++; state.phase = "open"; who = null; redo("Week " + state.week + " is open for picks."); }
    $("#step")?.focus();
  };
  $$("[data-who]").forEach(b => b.onclick = () => { who = +b.dataset.who; admin(); $("#enter").scrollIntoView({ block: "center" }); $("#f-pick").focus(); });
  if (!over) { $("#f-team").onchange = e => { who = +e.target.value; admin(); $("#f-team").focus(); };
    $("#pf").onsubmit = e => { e.preventDefault(); const p = +$("#f-pick").value, a = +$("#f-alt").value, bad = pickProblem(E, p, a); if (bad) return toast(bad);
      state.picks[w.wk + ":" + ent] = { pick: p, alt: a }; who = null; redo("Pick saved for " + TEAMS[ent] + "."); }; }
  if (graded) $("#mf").onsubmit = e => { e.preventDefault(); const id = +$("#m-g").value, v = Math.max(0, Math.round(+$("#m-v").value)); state.money[graded.wk + ":" + id] = v; redo(GOLFER.get(id).name + " set to " + usd(v) + "."); };
  const pay = () => { const q = $("#pq").value.trim().toLowerCase(); $("#pay").innerHTML = TEAMS.map((t,i) => [t,i]).filter(([t]) => t.toLowerCase().includes(q)).sort((a,b) => state.unpaid.includes(b[1]) - state.unpaid.includes(a[1])).map(([t,i]) => { const u = state.unpaid.includes(i); return '<li class="' + (u ? "" : "in") + '">' + team(i) + '<button class="lnk" type="button" data-pay="' + i + '" aria-label="' + esc(t) + (u ? ': mark paid' : ': mark unpaid') + '">' + (u ? "Mark paid" : "Paid ✓") + '</button></li>'; }).join("") || '<li>No team matches.</li>'; };
  pay(); $("#pq").oninput = pay;
  $("#pay").onclick = e => { const b = e.target.closest("[data-pay]"); if (!b) return; const i = +b.dataset.pay, u = state.unpaid.includes(i); state.unpaid = u ? state.unpaid.filter(x => x !== i) : [...state.unpaid, i]; redo(TEAMS[i] + (u ? " marked paid." : " marked unpaid.")); };
  if ($("#of")) {
    $("#of").onsubmit = e => { e.preventDefault();
      const byName = new Map(FIELD.map(g => [nameKey(g.name), g.id])), list = {}, miss = [];
      for (const line of $("#o-txt").value.split("\n")) { const t = line.trim(); if (!t) continue;
        const m = t.match(/^(.*?)[\s,\t]+([+-]?\d+(?:\.\d+)?(?:\s*\/\s*\d+)?)\s*$/), id = m && byName.get(nameKey(m[1].replace(/[,\t\s]+$/, ""))), o = m && parseOdds(m[2]);
        if (id && o != null) list[id] = o; else miss.push(t); }
      if (!Object.keys(list).length) return toast("No golfers matched. Use one line per golfer: name, then odds.");
      state.odds[w.wk] = { at: Date.now(), list }; redo(plural(Object.keys(list).length, "golfer") + " imported for week " + w.wk + ".");
      if (miss.length) $("#o-miss").textContent = "Not matched (" + miss.length + "): " + miss.slice(0, 12).join(" · ") + (miss.length > 12 ? " …" : "") + ". Golfers with no odds sort last.";
      $("#odds").scrollIntoView({ block: "center" }); };
    if ($("#o-clear")) $("#o-clear").onclick = () => { delete state.odds[w.wk]; redo("Back to sample odds for week " + w.wk + "."); };
  }
  $("#reset").onclick = () => { state = freshState(); who = null; redo("Back to week 11."); scrollTo(0, 0); };
}

shell();
({ home, picks, week, season, jackpot, popular, schedule, team: teamPage, admin, rules() {} })[page]();
