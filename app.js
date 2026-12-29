const $ = (id) => document.getElementById(id);
let still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const play = (v) => v.play().catch(() => {});

/* ---------- hero: the video drawn in dots, with a lens onto the real thing ---------- */
const me = $("me"), canvas = $("dots"), ctx = canvas.getContext("2d");
const COLS = 90, ROWS = 120, CELL = canvas.width / COLS;
const small = make("canvas", { width: COLS, height: ROWS }), sctx = small.getContext("2d", { willReadFrequently: true });
const poster = make("img", { src: "media/me.jpg" });
const lens = { x: 360, y: 330, r: 0, tx: 360, ty: 330, tr: 104 };
/* Every dot is copied from a small set drawn once: 3 colours in SIZES sizes. Much faster than drawing 10,800 circles a frame. */
const SIZES = 32, frame = ctx.createImageData(720, 960), out = new Uint32Array(frame.data.buffer);
const DOTS = [[26, 120, 210], [124, 188, 247], [250, 250, 250]].map(([r, g, b]) => Array.from({ length: SIZES + 1 }, (_, n) => {
  const dot = new Uint32Array(CELL * CELL), radius = (n / SIZES) * CELL * 0.5;
  for (let i = 0; n && i < dot.length; i++) {
    const far = Math.hypot((i % CELL) + 0.5 - CELL / 2, Math.floor(i / CELL) + 0.5 - CELL / 2);
    const alpha = Math.round(255 * Math.min(1, Math.max(0, radius - far + 0.5)));
    dot[i] = ((alpha << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }
  return dot;
}));
let touched = false, whole = false, heroSeen = true;

function drawHero(t) {
  const src = me.readyState >= 2 ? me : poster;
  if (src === poster && !poster.complete) return;
  sctx.drawImage(src, 0, 0, COLS, ROWS);
  const px = sctx.getImageData(0, 0, COLS, ROWS).data;
  if (!touched && !still) { lens.tx = 360 + Math.sin(t / 1500) * 150; lens.ty = 380 + Math.cos(t / 2100) * 170; }
  lens.tr = whole ? 1250 : touched || !still ? 104 : 0;
  const k = still ? 1 : 0.14;
  lens.x += (lens.tx - lens.x) * k; lens.y += (lens.ty - lens.y) * k; lens.r += (lens.tr - lens.r) * (still ? 1 : 0.09);
  ctx.clearRect(0, 0, 720, 960);
  if (!whole || lens.r < 1100) {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const i = (y * COLS + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2], light = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
      const size = light < 0.045 ? 0 : Math.round(Math.min(1, Math.max(0.1, light * 1.25)) * SIZES);
      const dot = DOTS[b > r * 1.8 ? 0 : r > b * 1.12 ? 2 : 1][size];
      for (let row = 0, to = y * CELL * 720 + x * CELL; row < CELL; row++, to += 720) for (let k = 0; k < CELL; k++) out[to + k] = dot[row * CELL + k];
    }
    ctx.putImageData(frame, 0, 0);
  }
  if (lens.r > 1) {
    ctx.save(); ctx.beginPath(); ctx.arc(lens.x, lens.y, lens.r, 0, 6.284); ctx.clip();
    ctx.drawImage(src, 0, 0, 720, 960); ctx.restore();
    ctx.strokeStyle = "#7cbcf7"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lens.x, lens.y, lens.r, 0, 6.284); ctx.stroke();
  }
}
canvas.addEventListener("pointermove", (e) => {
  const b = canvas.getBoundingClientRect(); touched = true;
  lens.tx = ((e.clientX - b.left) / b.width) * 720; lens.ty = ((e.clientY - b.top) / b.height) * 960;
  if (still) drawHero(0);
});
canvas.addEventListener("pointerleave", () => { touched = false; if (still) drawHero(0); });
$("reveal").onclick = () => {
  whole = !whole; $("reveal").setAttribute("aria-pressed", whole); $("reveal").textContent = whole ? "Back to dots" : "Show the real me";
  if (still) drawHero(0);
};
poster.onload = () => drawHero(0);

/* ---------- the ring of videos ---------- */
const VIDEOS = [
  ["AI vs the unbreakable lock", "What it means when AI finds a crack in post-quantum encryption."],
  ["Subtitles for real life", "AI glasses that translate what people say, right in your ear."],
  ["The number one skill in the AI era", "What 2,500 US employers say they want from new hires."],
  ["AI is splitting the world in two", "Why countries feel they have to pick an American or Chinese AI stack."],
  ["The AI nobody talks about", "India, Brazil and Indonesia, where AI is changing lives."],
  ["Let AI do the boring work", "The five steps I'd follow to hand a business's routine work to AI."],
  ["How long can AI work without you?", "A better question than how smart it is."],
  ["You speak, Skydive does", "What OpenAI's Skydive is, and one real use for it."],
  ["2045: free or cyberpunk?", "Two versions of the same future."],
  ["Why your AI marketing isn't working", "And three steps to fix it."],
];
const N = VIDEOS.length, STEP = 360 / N, ring = $("ring"), stage = $("stage");
let angle = 0, goal = 0, speed = 0, drag = null, front = -1, ringSeen = false, idleAt = 0;
const cards = VIDEOS.map(([title], i) => {
  const v = make("video", { src: `media/s${i + 1}.mp4`, poster: `media/s${i + 1}.jpg`, muted: true, loop: true, playsInline: true, preload: "none" });
  v.setAttribute("aria-label", title);
  const c = make("div", { className: "card" }, v); c.dataset.i = i; ring.append(c);
  return { c, v };
});
function layout() { const w = ring.offsetWidth, r = (w / 2 / Math.tan(Math.PI / N)) * 1.3; cards.forEach(({ c }, i) => (c.style.transform = `rotateY(${i * STEP}deg) translateZ(${r}px)`)); ring.dataset.r = r; turn(); }
function turn() {
  ring.style.transform = `translateZ(${-ring.dataset.r}px) rotateX(-4deg) rotateY(${angle}deg)`;
  cards.forEach(({ c, v }, i) => {
    const near = Math.cos(((i * STEP + angle) * Math.PI) / 180);
    c.style.setProperty("--dim", Math.min(0.82, Math.max(0, (1 - near) * 0.6)).toFixed(2));
    const on = near > 0.55 && ringSeen && !still;
    if (on && v.paused) play(v); else if (!on && !v.paused) v.pause();
  });
  const f = ((Math.round(-angle / STEP) % N) + N) % N;
  if (f !== front) { front = f; cards.forEach(({ c }, i) => c.classList.toggle("front", i === f)); $("now-title").textContent = VIDEOS[f][0]; $("now-text").textContent = VIDEOS[f][1]; }
}
const snap = (a) => Math.round(a / STEP) * STEP;
function go(n) { goal = snap(goal) - n * STEP; idleAt = performance.now() + 6000; if (still) { angle = goal; turn(); } }
$("prev").onclick = () => go(-1); $("next").onclick = () => go(1);
stage.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); } else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
  else if (e.key === "Enter") view(front);
});
stage.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, from: goal, moved: 0, card: e.target.closest(".card"), last: e.clientX }; stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const d = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(d)); speed = e.clientX - drag.last; drag.last = e.clientX;
  goal = drag.from + d * 0.16; if (still) { angle = goal; turn(); }
});
function drop(e) {
  if (!drag) return; const d = drag; drag = null; idleAt = performance.now() + 6000;
  if (e.type === "pointerup" && d.moved < 6 && d.card) {
    const i = +d.card.dataset.i; if (i === front) return view(i);
    let diff = (((i - front) % N) + N) % N; if (diff > N / 2) diff -= N; return go(diff);
  }
  goal = snap(goal + speed * 1.2); speed = 0; if (still) { angle = goal; turn(); }
}
stage.addEventListener("pointerup", drop); stage.addEventListener("pointercancel", drop);

const viewer = $("viewer"), big = $("v-video");
function view(i) { big.src = `media/s${i + 1}.mp4`; big.poster = `media/s${i + 1}.jpg`; big.controls = still; $("v-title").textContent = VIDEOS[i][0]; $("v-text").textContent = VIDEOS[i][1]; viewer.showModal(); if (!still) play(big); }
$("v-close").onclick = () => viewer.close(); viewer.addEventListener("close", () => big.pause());
viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });

/* ---------- one clock for everything ---------- */
let running = false, lastHero = 0;
function tick(t) {
  if (still) { running = false; return; }
  if (heroSeen && t - lastHero > 32) { lastHero = t; drawHero(t); }
  if (ringSeen && !viewer.open) {
    if (!drag && t > idleAt) goal -= 0.07;
    if (Math.abs(goal - angle) > 0.005) { angle += (goal - angle) * 0.1; turn(); }
  }
  requestAnimationFrame(tick);
}
function setMotion() {
  $("motion").textContent = still ? "Play motion" : "Pause motion"; $("motion").setAttribute("aria-pressed", still);
  if (still) { me.pause(); drawHero(0); } else { if (heroSeen) play(me); if (!running) { running = true; requestAnimationFrame(tick); } }
  turn();
}
$("motion").onclick = () => { still = !still; setMotion(); };
new IntersectionObserver(([e]) => { heroSeen = e.isIntersecting; heroSeen && !still ? play(me) : me.pause(); }).observe(canvas);
new IntersectionObserver(([e]) => { ringSeen = e.isIntersecting; turn(); }).observe(stage);
addEventListener("resize", layout);

/* ---------- projects ---------- */
const PROJECTS = [
  { name: "Back office for flooring stores", result: "At least 40% less operational work", text: "A fleet of agents that runs quote follow-ups, debtor follow-ups and bank reconciliation. The store's CRM had no usable API, so the agents work in it through a browser, like a person would. The client later resold it to other flooring companies.", flow: ["Read the CRM", "Match payments and quotes", "Draft the follow-up", "Write it back"] },
  { name: "11 agents for enterprise", result: "94% less time spent on audits", text: "Agents for procurement, HR and compliance at Diyar United. They audit claims, check certificates in bulk and draft RFPs, on services running across Google Cloud and Azure.", flow: ["Read the documents", "Check every rule", "Show the evidence", "Answer in seconds"] },
  { name: "Voice agents for a clinic", result: "76% fewer no-shows, $108K saved a year", text: "Voice agents that answer day and night for a three-physician practice, built on LiveKit and Twilio to keep pauses short and natural.", flow: ["Answer the call", "Verify the patient", "Book or move the visit", "Send a summary"] },
  { name: "Hiring in minutes", result: "From 21 days to about 15 minutes", text: "EZ MD Connect runs recruitment for virtual medical assistants: screening, intro videos, contracts and onboarding in one place.", flow: ["Collect applicants", "Screen them", "Sign the contract", "Start work"] },
  { name: "Assistant for condo managers", result: "One inbox, sorted and answered with care", text: "A platform for property managers in Ontario. It sorts the shared inbox, answers residents on WhatsApp and finds answers in building documents.", flow: ["Read the message", "Find the building's rules", "Draft a reply", "*A person approves"] },
  { name: "Content agents for a brand", result: "Posts, ads and emails in the brand's own voice", text: "For Talent Dolls, an online store: agents that create ads, posts, stories and videos, and run email campaigns for the sales team.", flow: ["Learn the voice", "Create the post", "*The team signs off", "Publish"] },
];
const list = $("projects"), panel = $("project");
function pick(i, focus) {
  [...list.children].forEach((b, j) => { b.setAttribute("aria-selected", i === j); b.tabIndex = i === j ? 0 : -1; });
  if (focus) list.children[i].focus();
  const p = PROJECTS[i]; panel.setAttribute("aria-labelledby", `p${i}`);
  const flow = make("ol", { className: "flow" });
  p.flow.forEach((s, k) => { const li = make("li", { textContent: s.replace("*", ""), className: s[0] === "*" ? "person" : "" }); li.style.setProperty("--i", k); flow.append(li); });
  panel.replaceChildren(make("h3", { textContent: p.name }), make("p", { className: "result", textContent: p.result }), make("p", { textContent: p.text }), flow);
}
PROJECTS.forEach((p, i) => { const b = make("button", { type: "button", id: `p${i}`, textContent: p.name, onclick: () => pick(i) }); b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "project"); list.append(b); });
list.addEventListener("keydown", (e) => {
  const at = [...list.children].indexOf(document.activeElement), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (d && at >= 0) { e.preventDefault(); pick((at + d + PROJECTS.length) % PROJECTS.length, true); }
});

/* ---------- catch the bug ---------- */
const BUGS = [
  { log: [["Message", "Notice to all residents"], ["Residents", "292"], ["Recipients", "1,165"], ["Status", "Ready to send", 1]], ask: "The notice is ready. What do you do?", options: ["Send it. The status is green.", "Stop. Some people are counted more than once.", "Stop. The message text is missing."], right: 1, why: "Copies left over from deleted buildings were still being counted, so everyone would have received the same message about four times. Opting out would have removed only one copy. I caught it before it was sent." },
  { log: [["Message", "Payment reminder"], ["Channel", "WhatsApp"], ["Accepted by Meta", "Yes", 1], ["Status", "Sent", 1]], ask: "The resident says it never arrived. Why?", options: ["The resident must be mistaken.", "The agent wrote to the wrong number.", "Accepted isn't the same as delivered."], right: 2, why: "Meta can accept a message, fail to deliver it later, and report that separately. Nothing was listening for that report. Now every failed delivery is logged with its reason." },
  { log: [["Resident", "The hallway light outside my unit is broken"], ["Assistant", "Here is your unit profile"], ["Reply time", "Instant", 1], ["Status", "Answered", 1]], ask: "Fast answer, wrong answer. What went wrong?", options: ["A shortcut reacted to the words \"my unit\".", "The AI model was too slow.", "The resident should have rephrased it."], right: 0, why: "A shortcut for profile questions matched \"my unit\" anywhere in a message. Now it only answers when the whole message is that question, and repairs go to the right place." },
];
let round = 0, score = 0;
function ask(focus) {
  const g = $("game");
  if (round === BUGS.length) {
    const again = make("button", { className: "btn", type: "button", textContent: "Play again", onclick: () => { round = score = 0; ask(true); } });
    g.replaceChildren(make("div", { className: "quiz" }, make("h3", { textContent: `You caught ${score} of ${BUGS.length}.` }), make("p", { textContent: "This is most of my job: not getting an agent to say \"done\", but checking whether it is." }), make("div", { className: "row" }, again, make("a", { className: "btn quiet", href: "#contact", textContent: "Work with me" }))));
    if (focus) again.focus({ preventScroll: true }); return;
  }
  const b = BUGS[round], log = make("dl", { className: "log" });
  b.log.forEach(([k, v, ok]) => log.append(make("div", {}, make("dt", { textContent: k }), make("dd", { textContent: v, className: ok ? "ok" : "" }))));
  const quiz = make("div", { className: "quiz" }, make("p", { className: "count", textContent: `${round + 1} of ${BUGS.length}` }), make("h3", { textContent: b.ask }));
  const out = make("div", { className: "quiz" }); out.setAttribute("aria-live", "polite");
  const btns = b.options.map((o, i) => make("button", { className: "btn quiet", type: "button", textContent: o, onclick: () => {
    btns.forEach((x, j) => { x.disabled = true; if (j === b.right) x.classList.add("right"); }); if (i === b.right) score++; else btns[i].classList.add("wrong");
    const next = make("button", { className: "btn", type: "button", textContent: round + 1 < BUGS.length ? "Next one" : "See my score", onclick: () => { round++; ask(true); } });
    out.append(make("p", { textContent: (i === b.right ? "You caught it. " : "Not this time. ") + b.why }), make("div", {}, next)); next.focus({ preventScroll: true });
  } }));
  quiz.append(...btns, out); g.replaceChildren(log, quiz); if (focus) btns[0].focus({ preventScroll: true });
}

layout(); pick(0); ask(); setMotion();
