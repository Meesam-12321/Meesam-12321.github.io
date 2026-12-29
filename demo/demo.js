/* A small, honest simulation. The link can carry a job and a company name: /demo/?job=leads&for=Acme */
const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Each step: what it does, what it found, and "odd" when it caught something. */
const JOBS = {
  leads: { tab: "New leads", at: "handling new leads", who: "Website form, 21:14", in: ["Hi, we have 3 offices and our front desk can't keep up with calls and emails. Can someone show us what you do? This week if possible.", "Dana, office manager"],
    steps: [["Reads the message", "3 offices, wants a demo, this week."], ["Checks the CRM", "Dana's company wrote in 8 months ago. Nobody replied.", "odd"], ["Scores the fit", "Strong. Right size, clear need, has a deadline."], ["Finds free times", "Thursday 10:00 or 14:30."], ["Drafts the reply", "Owns the missed message instead of hiding it."]],
    draft: "Hi Dana,\nYou wrote to us before and we missed it. I'm sorry about that. We'd love to show you how this works for 3 offices. Does Thursday at 10:00 or 14:30 suit you?", yes: "Sent at 21:15, one minute after Dana wrote. The CRM is updated too.", no: "Nothing was sent. It asks what to change, and remembers for next time.",
    proof: "At MyZone AI, my agents save clients up to 7 hours of manual work a day." },
  support: { tab: "Support inbox", at: "answering customers", who: "Email, 07:52", in: ["The lamp arrived cracked and it's a present for Saturday. Your site says returns take 10 days. What am I supposed to do?", "Order 1042"],
    steps: [["Reads the email", "Damaged item, needed by Saturday, upset."], ["Finds the order", "Delivered yesterday. One left in stock."], ["Reads the returns policy", "Damaged items can be replaced without a return."], ["Stops itself", "Express delivery costs extra. That's a person's call.", "odd"], ["Drafts the reply", "One answer, no policy lecture."]],
    draft: "I'm so sorry about the lamp. A new one can go out today by express and reach you by Friday. You don't need to send the broken one back.\n\nExtra cost: $18", yes: "Sent. The replacement is booked and the $18 is logged.", no: "Nothing was sent and nothing was spent. It asks what you'd offer instead.",
    proof: "I built an inbox like this for property managers in Ontario. Anything that affects a resident waits for a person." },
  quotes: { tab: "Quote follow-ups", at: "chasing quotes", who: "Monday, 08:00", in: ["14 open quotes. Nobody has had time to follow up since last week.", "Total value: $61,300"],
    steps: [["Opens all 14 quotes", "9 have had no contact for 5 days or more."], ["Reads past emails", "2 customers already said no. It leaves them alone.", "odd"], ["Checks prices", "1 quote uses an old price. It's held back for you.", "odd"], ["Picks the best 6", "Sorted by value and how recently they replied."], ["Drafts 6 follow-ups", "Each one mentions what that customer asked for."]],
    draft: "6 follow-ups are ready.\n1 old price needs you.\n2 customers left in peace.\n\nFirst one: \"Hi Sam, you asked if the oak suits a kitchen. It does, and I can hold the price until Friday.\"", yes: "6 sent, each at a sensible hour. Replies will come back to you.", no: "Nothing was sent. You can edit one, or all six.",
    proof: "My agents cut a flooring company's back-office work by at least 40%. The client went on to resell the system." },
  hiring: { tab: "Hiring", at: "screening applicants", who: "Job board, overnight", in: ["37 new applications for one support role.", "The manager has 20 minutes today."],
    steps: [["Reads all 37", "Against the must-haves you wrote, nothing else."], ["Hides names and photos", "They don't help anyone decide well."], ["Checks the claims", "1 CV has dates that don't add up. Flagged, not rejected.", "odd"], ["Groups them", "8 meet everything, 11 are close, 18 miss a must-have."], ["Writes the reasons", "One line each, with the part of the CV it came from."]],
    draft: "8 people to look at first, with a reason for each.\n1 question to ask about dates.\n\nNobody has been rejected. That's your decision.", yes: "8 interview invites are out, with times from your calendar.", no: "Nobody was contacted. Change a must-have and it reads all 37 again.",
    proof: "I built a hiring system that took a 21-day process down to about 15 minutes." },
  documents: { tab: "Document checks", at: "checking documents", who: "Shared folder, 16:40", in: ["42 supplier certificates to check before Friday's deadline.", "Scans, photos and PDFs"],
    steps: [["Reads every page", "Even the crooked phone photos."], ["Pulls out the facts", "Supplier, scope, issue date, expiry date."], ["Compares with your rules", "38 pass."], ["Finds the problems", "3 expired. 1 has a name that doesn't match.", "odd"], ["Shows its evidence", "Every answer links to the exact page."]],
    draft: "38 ready to sign off.\n4 need you, with the page and the reason for each.\n\nEmails asking for the 3 new certificates are drafted.", yes: "Signed off, and the 3 emails are on their way.", no: "Nothing was signed off. Open any certificate to check it yourself.",
    proof: "I led the team that built 11 agents for enterprise clients. Audit time fell by 94%." },
  calls: { tab: "Phone calls", at: "picking up the phone", who: "Incoming call, 18:47", in: ["\"Hi, I can't make it tomorrow. Can I move it? And is it normal that my knee is still swollen?\"", "The clinic closed at 18:00"],
    steps: [["Answers on the first ring", "The office is closed. The phone isn't."], ["Confirms who's calling", "Name and date of birth match."], ["Finds a new time", "Thursday 09:20, same doctor."], ["Won't guess about the knee", "Medical question. It goes to a nurse.", "odd"], ["Writes the summary", "Four lines, ready for the morning."]],
    draft: "Move the visit to Thursday 09:20.\nAsk a nurse to call back about the swelling first thing.\n\nIf it sounded urgent, the caller would have been put through to the on-call line straight away.", yes: "Visit moved, and the nurse has the note at the top of the list.", no: "The visit stays where it was. Reception calls back in the morning.",
    proof: "Voice agents I built for a three-doctor clinic cut no-shows by 76% and saved $108K a year." },
  checks: { tab: "Checking the AI", at: "checking its own work", who: "Agent run, finished", in: ["Task: message all residents about the water shut-off.", "Status: ready to send. 1,165 recipients."],
    steps: [["Reads the result", "The agent says it's ready."], ["Counts the people", "The building has 292 residents, not 1,165.", "odd"], ["Finds the cause", "Copies from deleted buildings are still in the list.", "odd"], ["Fixes the list", "One row per person. 292 left."], ["Adds a test", "So this can't come back quietly."]],
    draft: "1,165 recipients corrected to 292.\n\nWithout this check, each person would have got the same message about four times.", yes: "Sent once to each of the 292 residents.", no: "Still on hold. Nobody was messaged.",
    proof: "The 1,165 is real. It happened in a system I built, and I caught it before anything was sent." },
};
const q = new URLSearchParams(location.search);
const company = (q.get("for") || "").replace(/[^\p{L}\p{N} .&'!+-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);
let key = Object.hasOwn(JOBS, q.get("job") || "") ? q.get("job") : "leads", run = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
const tabs = Object.entries(JOBS).map(([k, j]) => make("button", { type: "button", textContent: j.tab, onclick: () => start(k) }));
$("jobs").append(...tabs);
async function start(k) {
  key = k; const me = ++run, j = JOBS[k];
  tabs.forEach((b, i) => b.setAttribute("aria-pressed", Object.keys(JOBS)[i] === k));
  $("title").textContent = company ? `An agent at ${company}, ${j.at}` : `An agent ${j.at}`;
  $("in").replaceChildren(make("p", { className: "who", textContent: j.who }), ...j.in.map((t) => make("p", { textContent: t })));
  $("proof").textContent = j.proof; $("steps").replaceChildren(); $("draft").textContent = "The agent is still working."; $("after").textContent = "";
  $("mail").href = `mailto:meesamimran1042@gmail.com?subject=${encodeURIComponent(company ? `A job at ${company} for an agent` : "A job for an agent")}`;
  $("choice").hidden = true; $("out").classList.add("wait");
  await wait(500);
  for (const [what, found, odd] of j.steps) {
    if (me !== run) return;
    const li = make("li", { className: "busy" }, make("div", {}, make("b", { textContent: what }))); $("steps").append(li);
    await wait(750); if (me !== run) return;
    li.className = odd || ""; li.firstChild.append(make("span", { textContent: found })); await wait(350);
  }
  if (me !== run) return;
  $("draft").textContent = j.draft; $("choice").hidden = false; $("yes").disabled = $("no").disabled = false; $("out").classList.remove("wait");
}
function decide(ok) { $("yes").disabled = $("no").disabled = true; $("choice").hidden = true; $("after").textContent = JOBS[key][ok ? "yes" : "no"]; }
$("yes").onclick = () => decide(true); $("no").onclick = () => decide(false);
start(key);
