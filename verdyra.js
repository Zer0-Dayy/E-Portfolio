(() => {
  const lab = document.querySelector(".power-lab");
  if (!lab) return;

  const byId = (id) => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const frames = new WeakMap();

  // A new selection takes over immediately, including mid-animation.
  function animate(element, duration, update) {
    cancelAnimationFrame(frames.get(element));
    const start = performance.now();
    function step(now) {
      const t = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - start) / duration));
      update(1 - (1 - t) ** 3);
      if (t < 1) frames.set(element, requestAnimationFrame(step));
    }
    step(start);
  }

  const powerSwitch = byId("power-switch");
  const line = byId("reading-line");
  const state = byId("power-state");
  let handover;

  function plotReadings(before, after) {
    const y = (count) => 20 + (10 - count) * 16;
    animate(line, 850, (progress) => {
      const count = before + (after - before) * progress;
      const end = y(count);
      const corner = 321 - 155 * progress;
      const path = `M30 ${y(before)}H${corner}V${end}H321`;
      line.setAttribute("d", path);
      byId("reading-area").setAttribute("d", path + "V128H30Z");
      byId("reading-dot").setAttribute("cy", end);
      // Three more readings than sensors in either mode (BME280 and SGP30).
      byId("sensor-line").setAttribute("d", `M30 ${y(before - 3)}H${corner}V${y(count - 3)}H321`);
      byId("sensor-dot").setAttribute("cy", y(count - 3));
    });
  }

  powerSwitch.hidden = false;
  byId("power-hint").hidden = false;
  powerSwitch.addEventListener("click", () => {
    clearTimeout(handover);
    const external = powerSwitch.getAttribute("aria-checked") !== "true";
    powerSwitch.setAttribute("aria-checked", String(external));
    byId("power-value").textContent = external ? "On" : "Off";
    lab.dataset.power = external ? "external" : "battery";
    state.textContent = external ? "Checking supply…" : "Switching to battery…";

    // Firmware waits for 50 ms of loss or 500 ms of stable return.
    handover = setTimeout(() => {
      const readings = external ? 10 : 7;
      plotReadings(Number(byId("reading-count").textContent), readings);
      byId("reading-count").textContent = readings;
      byId("sensor-count").textContent = external ? 7 : 4;
      state.textContent = external ? "Normal operation" : "Low-power mode";
      byId("power-summary").textContent = external
        ? "External 5 V is stable. Core 1 resumes sampling all seven sensors for ten readings. The relay has power and Wi-Fi can reconnect."
        : "On battery, core 0 collects seven readings from four sensors. Bluetooth stays on. Wi-Fi shuts down, and pH, TDS, distance and the relay lose power.";
    }, reduced.matches ? 0 : external ? 500 : 50);
  });

  const replay = byId("retry-replay");
  replay.hidden = reduced.matches;
  reduced.addEventListener("change", () => { replay.hidden = reduced.matches; });
  replay.addEventListener("click", () => {
    const chart = replay.closest("figure");
    chart.classList.remove("in-view");
    void chart.offsetWidth;
    chart.classList.add("in-view");
  });

  const bars = [...document.querySelectorAll(".energy-bars button")];
  const baseline = Number(bars[0].dataset.ma);
  const percent = byId("energy-percent");
  const annual = byId("energy-year");
  function selectCurrent(button) {
    const target = Number(button.dataset.ma);
    const previous = parseFloat(annual.textContent);
    const previousPercent = parseFloat(percent.textContent);
    const kWh = target * 5 * 8760 / 1e6;
    const saving = 100 * (1 - target / baseline);
    for (const bar of bars) bar.setAttribute("aria-pressed", String(bar === button));
    byId("energy-name").textContent = button.querySelector("span").textContent;
    byId("energy-summary").textContent = `${saving.toFixed(0)}% projected savings, ${kWh.toFixed(2)} kWh per year.`;
    animate(annual, 700, (progress) => {
      annual.textContent = (previous + (kWh - previous) * progress).toFixed(2);
      percent.textContent = Math.round(previousPercent + (saving - previousPercent) * progress) + "%";
    });
  }
  for (const bar of bars) {
    bar.disabled = false;
    bar.addEventListener("click", () => selectCurrent(bar));
  }

  function reveal(chart) {
    chart.classList.add("in-view");
    const counter = chart.querySelector("[data-counter]");
    if (counter) {
      const value = counter.textContent;
      const decimals = value.split(".")[1].length;
      animate(counter, 1450, (progress) => {
        counter.textContent = (Number(value) * progress).toFixed(decimals);
      });
    }
  }

  // Offline pages start hidden. Only play each chart once it scrolls into view.
  const observer = "IntersectionObserver" in window && new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      reveal(entry.target);
    }
  }, { threshold: 0.25 });
  for (const chart of document.querySelectorAll("#hydroponics [data-animate]")) {
    if (observer) observer.observe(chart);
    else reveal(chart);
  }
})();
