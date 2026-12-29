const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const play = (v) => v.play().catch(() => {});
let still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- ask me something: he answers, in his own words ---------- */
const ASK = [
  ["use", "How do you use AI at work?"],
  ["skill", "What skill matters now?"],
  ["job", "What should I hand to AI first?"],
  ["wrong", "Where do people mess it up?"],
  ["future", "How do I stay useful?"],
];
const figure = $("figure"), caption = $("caption"), cut = $("cut");
const talk = make("video", { muted: true, playsInline: true, preload: "auto", crossOrigin: "anonymous" });
let current = 0, lines = [], shown = -1, heroSeen = true;

/* The clip holds his picture on top and its cut-out shape below. This joins them, so he stands on the page itself. */
const gl = cut.getContext("webgl", { premultipliedAlpha: true, alpha: true });
if (gl) {
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}"));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 u;uniform sampler2D t;void main(){float y=clamp(u.y*.5,.001,.499);float a=smoothstep(.06,.94,texture2D(t,vec2(u.x,y+.5)).r);gl_FragColor=vec4(texture2D(t,vec2(u.x,y)).rgb*a,a);}"));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
function drawTalk() {
  if (!gl || talk.readyState < 2) return;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, talk); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); figure.classList.add("live");
}

/* Captions come in short groups, split at the end of a line, at punctuation, or when they get long. */
function group(words) {
  const out = [[]];
  words.forEach((w, i) => {
    const g = out[out.length - 1]; g.push(w);
    const next = words[i + 1], len = g.map((x) => x[0]).join(" ").length;
    if (next && (next[3] !== w[3] || /[.?!]$/.test(w[0]) || (/,$/.test(w[0]) && len > 12) || len + next[0].length > 24)) out.push([]);
  });
  return out;
}
const said = (key) => WORDS[key].map((w) => w[0]).join(" ").replace(/^./, (c) => c.toUpperCase());
function captions(t) {
  const n = lines.findIndex((g, i) => t < (lines[i + 1] ? lines[i + 1][0][1] : Infinity));
  if (n !== shown) { shown = n; caption.replaceChildren(...lines[n].map((w) => make("span", { textContent: w[0] }))); }
  [...caption.children].forEach((s, i) => { const w = lines[n][i]; s.classList.toggle("said", t >= w[1] - 0.05); s.classList.toggle("now", t >= w[1] - 0.05 && t < (lines[n][i + 1] ? lines[n][i + 1][1] - 0.05 : w[2] + 0.1)); });
}
function answer(i, asked) {
  current = i; const key = ASK[i][0]; shown = -1; lines = group(WORDS[key]);
  buttons.forEach((b, j) => { b.setAttribute("aria-pressed", i === j); b.style.setProperty("--p", 0); });
  if (asked) $("answer").textContent = said(key);
  caption.classList.toggle("full", still);
  talk.src = `media/ask-${key}.mp4`;
  if (still) caption.textContent = said(key); else { caption.replaceChildren(); if (heroSeen) play(talk); }
}
const buttons = ASK.map(([, q], i) => make("button", { type: "button", onclick: () => { answer(i, true); if (innerWidth < 900) figure.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" }); } }, q, make("i")));
$("questions").append(...buttons);
talk.addEventListener("loadeddata", drawTalk); talk.addEventListener("seeked", drawTalk);
talk.addEventListener("ended", () => setTimeout(() => { if (talk.ended && !still) answer((current + 1) % ASK.length); }, 900));
function tick() {
  if (!talk.paused && heroSeen) { drawTalk(); captions(talk.currentTime); buttons[current].style.setProperty("--p", talk.currentTime / (talk.duration || 1)); }
  requestAnimationFrame(tick);
}
new IntersectionObserver(([e]) => { heroSeen = e.isIntersecting; if (still || talk.ended) return; heroSeen ? play(talk) : talk.pause(); }).observe(figure);

/* ---------- the dial ---------- */
const MAIL = [
  ["Where's my order?", "It shipped yesterday. Here's your tracking link."],
  ["Are you open on Saturday?", "Yes, 10 to 6. See you then."],
  ["The vase came broken. It was for my mum's birthday tonight.", "So sorry. I've asked the team to call you now about tonight.", "Great news, your order was delivered!"],
  ["You charged me twice??", "You're right. The second charge is being refunded.", "Thanks for your payment!"],
];
const LEVELS = ["A person approves every reply.", "AI answers the easy ones and flags the weird ones.", "It runs alone."];
function turnDial() {
  const level = +$("level").value, proven = document.querySelector("[name=when]:checked").value === "1", bad = level === 2 && !proven;
  $("level-name").textContent = LEVELS[level]; $("level").setAttribute("aria-valuetext", LEVELS[level]);
  $("needle").style.transform = `rotate(${-135 + level * 135}deg)`; $("arc").style.strokeDasharray = `${level * 50} 200`; $("arc").style.opacity = level ? 1 : 0;
  $("mail").replaceChildren(...MAIL.map(([q, right, wrong]) => {
    const [cls, tag, text] = level === 0 ? ["", "Waiting for your OK", right] : level === 1 && wrong ? ["flag", "Flagged for you", "A person should take this one."] : bad && wrong ? ["bad", "Sent", wrong] : ["sent", "Sent", right];
    return make("li", { className: cls }, make("p", { className: "q", textContent: q }), make("p", { className: "a" }, make("span", { className: "tag", textContent: tag }), make("span", { textContent: text })));
  }));
  $("verdict").textContent = bad ? "\"It gets one thing wrong in front of the customer. And nobody trusts it again.\"" : level === 2 ? "It earned this. You still look in, just not at every email."
    : level === 1 ? (proven ? "It's doing well. You could turn it up." : "Quick, but this is only day one. Read every reply for a while first.") : proven ? "Still approving everything? It's ready for the easy ones." : "Right place to start. You see every reply before a customer does.";
}
$("level").oninput = turnDial; document.querySelectorAll("[name=when]").forEach((r) => (r.onchange = turnDial));

/* ---------- videos ---------- */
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
const strip = $("strip"), viewer = $("viewer"), big = $("v-video"), seen = new Set();
let drag = null, touchedAt = 0, stripSeen = false;
VIDEOS.forEach(([title, text], i) => {
  const v = make("video", { src: `media/s${i + 1}.mp4`, poster: `media/s${i + 1}.jpg`, muted: true, loop: true, playsInline: true, preload: "none", tabIndex: -1 });
  strip.append(make("button", { type: "button", onclick: () => { if (drag?.moved > 6) return; big.src = v.src; big.poster = v.poster; $("v-title").textContent = title; $("v-text").textContent = text; viewer.showModal(); if (still) big.controls = true; else play(big); } }, v, make("span", { textContent: title })));
});
const clips = [...strip.querySelectorAll("video")];
const runClips = () => clips.forEach((v) => (seen.has(v) && !still && !viewer.open ? play(v) : v.pause()));
const watch = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); stripSeen = seen.size > 0; runClips(); }, { threshold: 0.35 });
clips.forEach((v) => watch.observe(v));
function slide(n) {
  const step = strip.children[1].offsetLeft - strip.children[0].offsetLeft, end = strip.scrollWidth - strip.clientWidth;
  const to = n > 0 && strip.scrollLeft > end - 8 ? 0 : n < 0 && strip.scrollLeft < 8 ? end : strip.scrollLeft + n * step;
  strip.scrollTo({ left: to, behavior: still ? "auto" : "smooth" });
}
const touched = () => (touchedAt = performance.now());
$("prev").onclick = () => { touched(); slide(-1); }; $("next").onclick = () => { touched(); slide(1); };
for (const e of ["pointerdown", "wheel", "keydown", "focusin", "pointermove"]) strip.addEventListener(e, touched, { passive: true });
setInterval(() => { if (stripSeen && !still && !viewer.open && performance.now() - touchedAt > 5000) slide(1); }, 3200);
strip.addEventListener("pointerdown", (e) => { drag = e.pointerType === "mouse" ? { x: e.clientX, from: strip.scrollLeft, moved: 0, down: true } : null; });
addEventListener("pointermove", (e) => { if (!drag?.down) return; const d = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(d)); if (drag.moved > 6) { strip.classList.add("drag"); strip.scrollLeft = drag.from - d; } });
addEventListener("pointerup", () => { if (drag) drag.down = false; strip.classList.remove("drag"); });
$("v-close").onclick = () => viewer.close(); viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener("close", () => { big.pause(); runClips(); });

/* ---------- the little guy: hops, flips, dances and waves on a loop ---------- */
const avatar = $("avatar"), part = (n) => $("c-" + n), rig = Object.fromEntries(["all", "shadow", "sparks", "legL", "legR", "armL", "armR", "head", "open", "shut", "fringe"].map((n) => [n, part(n)]));
const wave = (x) => Math.sin(x * Math.PI * 2), ease = (p) => p * p * (3 - 2 * p), clamp = (v) => Math.max(0, Math.min(1, v));
/* A jump: crouch, fly, land soft. up is 0 to 1, squash is positive when he is pressed down. */
function leap(p) {
  const air = clamp((p - 0.2) / 0.58), up = 4 * air * (1 - air);
  const squash = p < 0.2 ? wave(p / 0.4) * 0.17 : p > 0.78 ? Math.sin(((p - 0.78) / 0.22) * Math.PI) * 0.2 : -0.08 * Math.abs(1 - 2 * air);
  return { up, air, squash };
}
const hop = (from, to) => (p) => { const j = leap(p), side = Math.sign(to - from); return { x: from + (to - from) * ease(j.air), y: j.up * 95, squash: j.squash, turn: side * j.up * 9, armL: 15 + j.up * 80, armR: 15 + j.up * 80, legL: j.up * 26, legR: j.up * 26, happy: j.up > 0.35, head: -side * j.up * 6 }; };
const MOVES = [
  [0.72, hop(0, -105)], [0.72, hop(-105, 0)], [0.72, hop(0, 105)], [0.72, hop(105, 0)],
  [1.15, (p) => { const j = leap(p); return { x: 0, y: j.up * 190, squash: j.squash * 1.3, spin: -360 * ease(j.air), armL: 15 + j.up * 60, armR: 15 + j.up * 60, legL: j.up * 34, legR: j.up * 34, happy: j.up > 0.1 }; }],
  [1.5, (p) => { const pop = Math.sin(clamp(p * 4) * Math.PI / 2); return { x: 0, y: Math.abs(wave(p * 1.5)) * 16, squash: 0, armL: 98 * pop + wave(p * 3) * 12, armR: 98 * pop - wave(p * 3) * 12, happy: true, sparks: p, head: wave(p * 1.5) * 5 }; }],
  [2.2, (p) => { const b = wave(p * 4), k = Math.abs(b); return { x: b * 24, y: k * 14, squash: 0.06 - k * 0.08, turn: b * 7, armL: 55 + b * 48, armR: 55 - b * 48, legL: Math.max(0, b) * 20, legR: Math.max(0, -b) * 20, head: -b * 10 }; }],
  [1.9, (p) => { const on = Math.sin(clamp(Math.min(p, 1 - p) * 6) * Math.PI / 2); return { x: 0, y: 0, squash: wave(p * 2) * 0.02, armL: 8, armR: 8 + on * (86 + wave(p * 4) * 18), head: on * 8, turn: on * -2 }; }],
];
function pose({ x = 0, y = 0, squash = 0, turn = 0, spin = 0, armL = 8, armR = 8, legL = 0, legR = 0, head = 0, happy = false, sparks = 0 }, blink) {
  const set = (n, v) => rig[n].setAttribute("transform", v);
  set("all", `translate(${300 + x} ${600 - y}) rotate(${turn}) rotate(${spin} 0 -210) scale(${1 + squash * 0.8} ${1 - squash})`);
  const arm = (a, side) => { const long = 1 + 0.45 * ease(clamp((a - 30) / 50)); return `translate(${side * 52} -172) rotate(${-side * a}) scale(${long}) translate(${-side * 52} 172)`; };
  set("armL", arm(armL, -1)); set("armR", arm(armR, 1)); set("legL", `rotate(${legL} -27 -92)`); set("legR", `rotate(${-legR} 27 -92)`);
  set("head", `rotate(${head} 0 -205)`); set("fringe", `translate(0 ${squash * 26})`);
  rig.shadow.setAttribute("cx", 300 + x); rig.shadow.setAttribute("rx", 96 - y * 0.26); rig.shadow.setAttribute("opacity", 0.3 - y * 0.0009);
  const shut = happy || blink; rig.open.style.opacity = shut ? 0 : 1; rig.shut.style.opacity = shut ? 1 : 0;
  [...rig.sparks.children].forEach((s, i) => { const a = (-160 + i * 28) * Math.PI / 180, r = 170 + ease(clamp(sparks * 1.6)) * 120; s.style.opacity = sparks ? Math.sin(sparks * Math.PI) : 0; s.setAttribute("transform", `translate(${300 + Math.cos(a) * r} ${370 + Math.sin(a) * r}) rotate(${sparks * 180}) scale(${0.7 + sparks})`); });
}
const REST = { armL: 8, armR: 95, head: 6 };
let move = 0, moveAt = 0, guySeen = false, flipNext = false;
function dance(t) {
  requestAnimationFrame(dance);
  if (still || !guySeen) { moveAt = 0; return; }
  if (!moveAt) moveAt = t;
  while (t - moveAt >= MOVES[move][0] * 1000) { moveAt += MOVES[move][0] * 1000; move = flipNext ? 4 : (move + 1) % MOVES.length; flipNext = false; }
  pose(MOVES[move][1]((t - moveAt) / 1000 / MOVES[move][0]), t % 3100 < 130);
}
new IntersectionObserver(([e]) => (guySeen = e.isIntersecting)).observe(avatar);
avatar.addEventListener("click", () => (flipNext = true));
addEventListener("pointermove", (e) => {
  if (still || !guySeen) return;
  const b = avatar.getBoundingClientRect(), x = e.clientX - (b.left + b.width / 2), y = e.clientY - (b.top + b.height / 2), d = Math.hypot(x, y) || 1;
  rig.open.firstElementChild.setAttribute("transform", `translate(${(x / d) * 7} ${(y / d) * 5})`);
}, { passive: true });
pose(REST); requestAnimationFrame(dance);

/* ---------- pause everything ---------- */
$("motion").onclick = () => { still = !still; label(); if (still) { talk.pause(); big.pause(); caption.classList.add("full"); caption.textContent = said(ASK[current][0]); } else answer(current); runClips(); };
function label() { document.documentElement.classList.toggle("still", still); if (still) pose(REST); $("motion").textContent = still ? "Play" : "Pause"; $("motion").setAttribute("aria-label", still ? "Play all motion" : "Pause all motion"); $("motion").setAttribute("aria-pressed", still); }
label(); answer(0); turnDial(); requestAnimationFrame(tick);
