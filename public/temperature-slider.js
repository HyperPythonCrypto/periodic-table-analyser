(() => {
  "use strict";

  const ROOT_ID = "pta-temperature-slider";
  const STYLE_ID = "pta-temperature-slider-style";
  const MIN = 0;
  const MAX = 6000;
  const TARGET_TITLE = "State at Temperature (K)";

  function installStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${ROOT_ID}{width:min(100%,390px);margin:14px 0 4px;padding:12px 13px;border:1px solid rgba(148,163,184,.22);border-radius:12px;background:rgba(12,15,22,.72);color:inherit;font:inherit;box-sizing:border-box}
      #${ROOT_ID} .pta-temp-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:9px}
      #${ROOT_ID} .pta-temp-title{font-size:11px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;opacity:.72}
      #${ROOT_ID} output{font-variant-numeric:tabular-nums;font-size:15px;font-weight:750;white-space:nowrap}
      #${ROOT_ID} input[type=range]{display:block;width:100%;height:22px;margin:0;accent-color:#8ab4f8;cursor:ew-resize;touch-action:pan-y}
      #${ROOT_ID} .pta-temp-scale{display:flex;justify-content:space-between;margin-top:2px;font-size:10px;opacity:.58;font-variant-numeric:tabular-nums}
      #${ROOT_ID} .pta-temp-hint{margin-top:7px;font-size:10px;opacity:.58}
    `;
    document.head.appendChild(style);
  }

  function sync() {
    const host = document.getElementById("heatmap-legend");
    if (!host) return;

    const title = host.querySelector(".heatmap-title")?.textContent.trim();
    const existing = document.getElementById(ROOT_ID);

    if (title !== TARGET_TITLE) {
      existing?.remove();
      return;
    }
    if (existing) return;

    installStyle();
    const panel = document.createElement("section");
    panel.id = ROOT_ID;
    panel.setAttribute("aria-label", "Temperature control");
    panel.innerHTML = `
      <div class="pta-temp-head">
        <span class="pta-temp-title">Temperature</span>
        <output id="pta-temperature-value" for="pta-temperature-range">298.15 K</output>
      </div>
      <input id="pta-temperature-range" type="range" min="0" max="6000" step="1" value="298" aria-label="Temperature in kelvin" />
      <div class="pta-temp-scale"><span>0 K</span><span>6000 K</span></div>
      <div class="pta-temp-hint">Hover and scroll to adjust · drag to set a value</div>
    `;
    host.appendChild(panel);

    const range = panel.querySelector("#pta-temperature-range");
    const output = panel.querySelector("#pta-temperature-value");

    function publish(value) {
      const temperature = Math.max(MIN, Math.min(MAX, Number(value)));
      range.value = String(temperature);
      output.textContent = temperature + " K";
      document.dispatchEvent(new CustomEvent("pta:temperature-change", {
        detail: { temperatureK: temperature }
      }));
    }

    range.addEventListener("input", () => publish(range.value));

    // Scrolling anywhere over the temperature control adjusts the value;
    // the user does not need to place the pointer precisely on the track.
    panel.addEventListener("wheel", event => {
      event.preventDefault();
      if (event.deltaY === 0) return;
      const direction = event.deltaY < 0 ? 1 : -1;
      publish(Number(range.value) + direction);
    }, { passive: false });
  }

  function start() {
    const host = document.getElementById("heatmap-legend");
    if (host) {
      new MutationObserver(sync).observe(host, { childList: true, subtree: true });
      sync();
      return;
    }
    const wait = new MutationObserver(() => {
      const readyHost = document.getElementById("heatmap-legend");
      if (!readyHost) return;
      wait.disconnect();
      new MutationObserver(sync).observe(readyHost, { childList: true, subtree: true });
      sync();
    });
    wait.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();