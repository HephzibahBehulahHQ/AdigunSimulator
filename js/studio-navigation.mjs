import {mountLandingDivider} from './landing-divider-ui.mjs';
const presets = new Map([
  ["#studio/led", "examples/001-led-current-limiter.adigun.json"],
  ["#studio/rc-low-pass", "examples/012-rc-low-pass.adigun.json"],
  ["#studio/divider", "examples/002-dc-voltage-divider.adigun.json"]
]);

export function studioRoute(hash) {
  const preset = presets.get(hash);
  return { studio: hash === "#studio" || hash === "#workspace" || Boolean(preset), preset };
}

export function mountStudioNavigation(loadPreset, {onEnter=()=>{}} = {}) {
  const overview = document.querySelector("#studio-overview");
  const shell = document.querySelector("#studio-shell");
  const back = document.querySelector("#back-to-overview");
  const study = mountLandingDivider(document.querySelector('#landing-divider-study'));
  let previous;
  let priorPreset;
  const observer = "IntersectionObserver" in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("overview-reveal");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  if (observer) overview.querySelectorAll(".overview-grid > *").forEach(card => observer.observe(card));

  function update() {
    const { studio, preset } = studioRoute(location.hash);
    overview.hidden = studio;
    shell.hidden = !studio;
    document.documentElement.dataset.adigunView = studio ? "studio" : "overview";
    if (studio !== previous) {
      if (studio) onEnter();
      if (!studio) study.paint();
      if (previous !== undefined) (studio ? back : overview.querySelector("h1")).focus({ preventScroll: true });
    }
    if (studio && preset && preset !== priorPreset) void loadPreset(preset);
    previous = studio;
    priorPreset = preset;
  }

  back.addEventListener("click", event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, "", location.pathname + location.search);
    update();
  });
  addEventListener("hashchange", update);
  update();
}
