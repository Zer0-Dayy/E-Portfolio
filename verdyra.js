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
  const motion = byId("power-motion");
  const state = byId("power-state");
  const windowMs = 12000;
  const samples = [{ time: 0, readings: 10 }];
  let pausedAt = null;
  let visible = true;
  let plotFrame;
  let handover;

  // Keep each handover on the plot until it leaves the 12-second window.
  // Both modes produce three more readings than the number of powered sensors.
  function plotReadings(now) {
    const fixed = reduced.matches || (pausedAt !== null && samples.at(-1).time > pausedAt);
    if (!fixed && pausedAt !== null) now = pausedAt;
    const label = fixed ? "Before" : "12 s ago";
    if (byId("power-window").textContent !== label) byId("power-window").textContent = label;
    const start = now - windowMs;
    while (samples.length > 1 && samples[1].time <= start) samples.shift();
    const points = fixed ? samples.slice(-2) : samples;
    const y = (point) => 20 + (10 - point.readings) * 16;
    let path = `M30 ${y(points[0])}`;
    for (let i = 1; i < points.length; i++) {
      const x = fixed ? 175 : 30 + 291 * (points[i].time - start) / windowMs;
      path += `H${x.toFixed(2)}V${y(points[i])}`;
    }
    path += "H321";
    const end = y(points.at(-1));
    byId("reading-line").setAttribute("d", path);
    byId("reading-area").setAttribute("d", path + "V128H30Z");
    byId("reading-dot").setAttribute("cy", end);
    byId("sensor-line").setAttribute("d", path);
    byId("sensor-dot").setAttribute("cy", end + 48);
    if (lab.classList.contains("flowing") && points.length > 1) plotFrame = requestAnimationFrame(plotReadings);
  }

  function updateMotion() {
    cancelAnimationFrame(plotFrame);
    const paused = pausedAt !== null;
    motion.hidden = reduced.matches;
    const label = paused ? "Resume animation" : "Pause animation";
    motion.setAttribute("aria-label", label);
    motion.title = label;
    lab.classList.toggle("paused", paused);
    lab.classList.toggle("flowing", visible && !paused && !reduced.matches);
    plotReadings(performance.now());
  }
  motion.addEventListener("click", () => {
    const now = performance.now();
    if (pausedAt === null) {
      pausedAt = now;
    } else {
      // Keep the trace still during a pause unless a new handover reset the plot.
      if (samples.at(-1).time <= pausedAt) {
        for (const sample of samples) sample.time += now - pausedAt;
      }
      pausedAt = null;
    }
    updateMotion();
  });
  reduced.addEventListener("change", updateMotion);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateMotion();
    }).observe(lab);
  }
  updateMotion();

  powerSwitch.hidden = false;
  byId("power-hint").hidden = false;
  powerSwitch.addEventListener("click", () => {
    clearTimeout(handover);
    const external = powerSwitch.getAttribute("aria-checked") !== "true";
    powerSwitch.setAttribute("aria-checked", String(external));
    byId("power-value").textContent = external ? "On" : "Off";
    lab.dataset.power = external ? "external" : "battery";
    lab.classList.toggle("checking", external);

    // Firmware waits for 50 ms of loss or 500 ms of stable return.
    handover = setTimeout(() => {
      lab.classList.remove("checking");
      const readings = external ? 10 : 7;
      if (samples.at(-1).readings !== readings) {
        samples.push({ time: performance.now(), readings });
        updateMotion();
      }
      byId("reading-count").textContent = readings;
      byId("sensor-count").textContent = external ? 7 : 4;
      state.textContent = external ? "Normal operation" : "Low-power mode";
      byId("power-summary").textContent = external
        ? "External 5 V is stable. Core 1 resumes sampling all seven sensors for ten readings. The relay has power and Wi-Fi can reconnect."
        : "On battery, core 0 collects seven readings from four sensors. Bluetooth stays on. Wi-Fi shuts down, and pH, TDS, distance and the relay lose power.";
    }, external ? 500 : 50);
  });

  const views = document.querySelector(".firmware-views");
  function selectChart(selected) {
    for (const button of views.querySelectorAll("button")) {
      const active = button === selected;
      button.setAttribute("aria-pressed", String(active));
      byId(button.getAttribute("aria-controls")).setAttribute("aria-hidden", String(!active));
    }
  }
  views.hidden = false;
  for (const button of views.querySelectorAll("button")) {
    button.addEventListener("click", () => selectChart(button));
  }
  selectChart(views.querySelector("button"));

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
    for (const counter of chart.querySelectorAll("[data-counter]")) {
      const value = counter.textContent;
      const decimals = value.split(".")[1]?.length || 0;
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
