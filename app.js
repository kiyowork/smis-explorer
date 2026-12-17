const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const day = $(".day"),
  ink = $(".ink"),
  dialog = $("dialog");
const systems = new Map(
  all(".ink .node").map((el) => [ids[el.dataset.index], el]),
);
const connection = (id) => flows.find((f) => f[0] === id);
const label = (id) => names[ids.indexOf(id)];
let journey = 0,
  step = 0,
  timer;
function fit() {
  const scale = Math.min(innerWidth / 1440, innerHeight / 810);
  for (const el of [day, ink]) {
    el.style.transform = "scale(" + scale + ")";
    el.style.left = (innerWidth - 1440 * scale) / 2 + "px";
    el.style.top = (innerHeight - 810 * scale) / 2 + "px";
  }
}
window.onresize = fit;
fit();
async function full() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    show(
      "Full screen unavailable",
      "Use your browser’s full screen menu to expand the presentation.",
    );
  }
}
document.onfullscreenchange = () =>
  all(".push").forEach(
    (b) =>
      (b.lastChild.textContent = document.fullscreenElement
        ? " Exit full screen"
        : " Full screen"),
  );
function home() {
  history.replaceState(null, "", location.pathname + location.search);
  pause();
  ink.hidden = true;
  day.hidden = false;
  document.body.classList.remove("presenting");
  scrollTo(0, 0);
  $(".day header button").focus();
}
function show(title, body) {
  pause();
  $("#content").innerHTML = '<h2 id="heading">' + title + "</h2>" + body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $(".close").focus();
}
function library(title, rows) {
  show(
    title,
    '<input aria-label="Search" placeholder="Search ' +
      rows.length +
      ' entries"><div id="results">' +
      rows.join("") +
      '</div><p id="empty" hidden>No matches. Try another search.</p>',
  );
  const input = $("dialog input");
  input.oninput = () => {
    const rows = all("#results>article");
    rows.forEach(
      (r) =>
        (r.hidden = !r.textContent
          .toLowerCase()
          .includes(input.value.trim().toLowerCase())),
    );
    $("#empty").hidden = rows.some((r) => !r.hidden);
  };
  input.focus();
}
function detail(i) {
  if (i === 9) return paths(9);
  library(
    names[i] || "All modules",
    mods
      .filter((m) => i < 0 || m[2] === ids[i])
      .map(
        ([key, name, system, text]) =>
          '<article><div class="flex"><img loading="lazy" alt="" src="icons/' +
          key +
          '.png"><b>' +
          name +
          "</b></div>" +
          label(system) +
          "<p>" +
          text +
          "</p></article>",
      ),
  );
  $("dialog input").insertAdjacentHTML(
    "beforebegin",
    '<button onclick="relatedFlows(' + i + ')">View connections →</button>',
  );
}
function relatedFlows(i) {
  const query = $("dialog input").value;
  paths(i);
  const back = document.createElement("button");
  back.textContent = "← Back to modules";
  back.onclick = () => {
    detail(i);
    const input = $("dialog input");
    input.value = query;
    input.oninput();
  };
  $("dialog input").before(back);
  back.focus();
}
function paths(i = -1) {
  library(
    i < 0 ? "Data flows" : names[i] + " connections",
    flows
      .filter((f) => i < 0 || f.slice(1, 3).includes(ids[i]))
      .map(
        ([id, a, b, name, text]) =>
          "<article><b>" +
          id +
          " · " +
          name +
          "</b><p>" +
          label(a) +
          (a === b ? "" : " → " + label(b)) +
          "</p><p>" +
          text +
          "</p></article>",
      ),
  );
}
function stories() {
  show(
    "Follow the student journey",
    titles
      .map(
        (name, i) =>
          '<button class="choice" onclick="start(' +
          i +
          ')"><strong>0' +
          (i + 1) +
          "</strong>" +
          name +
          "<small>" +
          journeys[i].length +
          " steps →</small></button>",
      )
      .join(""),
  );
}
function start(i, initialStep = 0) {
  dialog.close();
  journey = i;
  day.hidden = true;
  ink.hidden = false;
  document.body.classList.add("presenting");
  $("#title").textContent = titles[i];
  $("#steps").innerHTML = journeys[i]
    .map(
      (id, j) =>
        '<button class="step" onclick="pause();render(' +
        j +
        ')"><em>' +
        (j + 1) +
        "</em>" +
        captions[i][j] +
        "</button>",
    )
    .join("");
  render(initialStep);
  scrollTo(0, 0);
  $("#next").focus({ preventScroll: true });
}
function render(n) {
  step = n;
  const hash = `#journey-${journey}-${step}`;
  $(".ink a").href = "explorer.html" + hash;
  history.replaceState(null, "", hash);
  const chain = journeys[journey],
    [id, a, b] = connection(chain[n]);
  all(".step").forEach((el, i) =>
    el.setAttribute("aria-current", i === step ? "step" : "false"),
  );
  $("#route").textContent = label(a) + (a === b ? "" : " → " + label(b));
  $("#note").textContent = notes[journey][step];
  $("#back").disabled = !step;
  $("#next").textContent = step === chain.length - 1 ? "Finish" : "Next →";
  for (const [key, el] of systems)
    el.classList.toggle("lit", key === a || key === b);
  const map = $(".ink .map");
  map.querySelector("#signal")?.remove();
  const center = (el) => [
    el.offsetLeft + el.offsetWidth / 2,
    el.offsetTop + el.offsetHeight / 2,
  ];
  const [x, y] = center(systems.get(a)),
    [u, v] = center(systems.get(b));
  const path =
    a === b
      ? "M" + (x - 64) + " " + y + "a65 54 0 1 0 130 0a65 54 0 1 0 -130 0"
      : "M" + x + " " + y + "L" + u + " " + v;
  map.insertAdjacentHTML(
    "beforeend",
    '<g id="signal"><path d="' +
      path +
      '" stroke="#61efda" stroke-width="4" fill="none"/><circle r="8" fill="#fff" stroke="#2cd8c4" stroke-width="3"><animateMotion dur="2.2s" repeatCount="indefinite" path="' +
      path +
      '"/></circle></g>',
  );
  if (step === chain.length - 1) pause();
}
function pause() {
  clearInterval(timer);
  timer = null;
  $("#play").textContent = "Play";
}
function move(delta) {
  pause();
  if (step + delta >= journeys[journey].length) return home();
  render(Math.max(0, step + delta));
}
function toggle() {
  if (timer) return pause();
  if (step === journeys[journey].length - 1) render(0);
  $("#play").textContent = "Pause";
  timer = setInterval(
    () => render(step + 1),
    parseInt($("select").value) * 1000,
  );
}
document.onvisibilitychange = () => {
  if (document.hidden) pause();
};
document.onkeydown = (e) => {
  if (
    dialog.open ||
    ink.hidden ||
    e.target.matches("select,input") ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey
  )
    return;
  const action = {
    ArrowRight: () => move(1),
    ArrowLeft: () => move(-1),
    Escape: home,
    p: toggle,
  }[e.key];
  if (action) {
    e.preventDefault();
    action();
  }
};

const resume = location.hash.match(/^#journey-([0-4])-([0-5])$/);
if (resume && journeys[resume[1]][resume[2]]) {
  start(Number(resume[1]), Number(resume[2]));
}
