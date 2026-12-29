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

/* ---------- the cartoon me: eyes follow the pointer, a tap makes him hop ---------- */
const avatar = $("avatar"), pupils = avatar.querySelectorAll(".av-pupil");
addEventListener("pointermove", (e) => {
  if (still) return;
  const b = avatar.getBoundingClientRect(); if (b.top > innerHeight || b.bottom < 0) return;
  const x = e.clientX - (b.left + b.width * 0.47), y = e.clientY - (b.top + b.height * 0.41), d = Math.hypot(x, y) || 1, r = Math.min(1, d / 160);
  pupils.forEach((p) => p.setAttribute("transform", `translate(${(x / d) * 8 * r} ${(y / d) * 5 * r})`));
}, { passive: true });
avatar.addEventListener("click", () => { if (!still) avatar.classList.add("hey"); });
avatar.addEventListener("animationend", (e) => { if (e.animationName === "hop") avatar.classList.remove("hey"); });

/* ---------- pause everything ---------- */
$("motion").onclick = () => { still = !still; label(); if (still) { talk.pause(); big.pause(); caption.classList.add("full"); caption.textContent = said(ASK[current][0]); } else answer(current); runClips(); };
function label() { document.documentElement.classList.toggle("still", still); $("motion").textContent = still ? "Play" : "Pause"; $("motion").setAttribute("aria-label", still ? "Play all motion" : "Pause all motion"); $("motion").setAttribute("aria-pressed", still); }
label(); answer(0); turnDial(); requestAnimationFrame(tick);
