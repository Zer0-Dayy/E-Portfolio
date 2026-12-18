(() => {
  const byId = (id) => document.getElementById(id);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function setupRover(bench) {
    const body = byId("rover-body");
    const move = byId("rover-move");
    const motors = [...bench.querySelectorAll(".rover-steps i")];
    const left = byId("rover-left");
    const right = byId("rover-right");
    let turn, frame;

    function range(side, distance) {
      byId("rover-" + side + "-value").textContent = distance + " cm";
      byId("rover-" + side).setAttribute("aria-valuetext", distance + " centimeters");
      const ray = byId("rover-" + side + "-ray");
      const top = 102 - 1.4 * distance;
      ray.classList.toggle("near", distance < 20);
      ray.setAttribute("transform", "translate(0 " + top + ")");
      ray.querySelector("text").textContent = distance + " cm";
      ray.querySelector("path").setAttribute("d", side === "left"
        ? "M95 12L199 " + (205 - top) : "M344 12L241 " + (205 - top));
    }

    function reset() {
      cancelAnimationFrame(frame);
      const l = left.valueAsNumber;
      const r = right.valueAsNumber;
      range("left", l);
      range("right", r);
      // Same threshold and tie-break as StepperUltrasonic_Process.
      turn = Math.min(l, r) >= 20 ? 0 : r >= l ? 1 : -1;
      byId("rover-command").textContent = !turn ? "Go straight" : turn > 0 ? "Turn right" : "Turn left";
      byId("rover-left-steps").textContent = turn < 0 ? 256 : 512;
      byId("rover-right-steps").textContent = turn > 0 ? 256 : 512;
      move.textContent = "Run move";
      bench.classList.remove("moving");
      draw(0);
    }

    function draw(progress) {
      // The inside wheel stops halfway through the timer ticks.
      const leftTicks = Math.min(progress, turn < 0 ? 0.5 : 1);
      const rightTicks = Math.min(progress, turn > 0 ? 0.5 : 1);
      motors[0].style.transform = "scaleX(" + leftTicks + ")";
      motors[1].style.transform = "scaleX(" + rightTicks + ")";
      const y = 247 - Math.min(leftTicks, rightTicks) * 126;
      const angle = (leftTicks - rightTicks) * 126 / 74 * 180 / Math.PI;
      body.setAttribute("transform", `translate(220 ${y}) rotate(${angle} ${turn * 37} 0)`);
    }

    move.addEventListener("click", () => {
      reset();
      bench.classList.add("moving");
      const start = performance.now();
      function tick(now) {
        const progress = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 2350));
        draw(progress);
        if (progress < 1) frame = requestAnimationFrame(tick);
        else move.textContent = "Replay move";
      }
      tick(start);
    });
    left.addEventListener("input", reset);
    right.addEventListener("input", reset);
    reset();
    bench.hidden = false;
  }

  const bench = document.querySelector(".rover-bench");
  if (bench) setupRover(bench);

  const parcel = document.querySelector(".parcel-demo");
  if (parcel) {
    const stages = [
      ["book", "Courier QR issued", "Locked", "Awaiting delivery"],
      ["scan", "Courier verified", "Open", "Ready to load"],
      ["verify", "Pickup QR issued", "Locked", "Weight matched"],
      ["pickup", "Recipient verified", "Open", "Collected"]
    ];
    parcel.closest("[data-tabs]").addEventListener("tabchange", ({ detail }) => {
      const [stage, access, door, load] = stages[detail];
      parcel.dataset.stage = stage;
      byId("parcel-access").textContent = access;
      byId("parcel-door-state").textContent = door;
      byId("parcel-load").textContent = load;
    });
    parcel.hidden = false;
  }
})();
