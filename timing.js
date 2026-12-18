(() => {
  const lab = document.getElementById("stm-timing");
  if (!lab) return;

  const scope = lab.querySelector(".stm-scope");
  const plot = scope.querySelector(".stm-plot");
  const bits = plot.querySelector(".stm-bits");
  const axis = plot.querySelector(".stm-axis");
  const inputs = lab.querySelectorAll('input[type="range"]');
  const baud = lab.querySelector("#stm-baud");
  const format = (value) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  let selected = 0;

  function draw(channel, readout, path, duration, unit, caption) {
    scope.querySelector("#stm-channel").textContent = channel;
    scope.querySelector("#stm-readout").textContent = readout;
    plot.querySelector(".stm-line").setAttribute("d", path);
    plot.querySelector(".stm-fill").setAttribute("d", path + "V75H0Z");
    axis.children[1].textContent = format(duration / 2);
    axis.children[2].textContent = format(duration) + " " + unit;
    scope.querySelector("#stm-caption").textContent = caption;
  }

  // The grid spans 100 units. High is at y=25 and low is at y=75.
  function pulse(width, windowSize) {
    return `M0 75V25H${100 * width / windowSize}V75H100`;
  }

  function update() {
    const input = inputs[selected];
    const value = input.valueAsNumber;
    const output = lab.querySelector(`output[for="${input.id}"]`);
    bits.hidden = selected !== 2;
    if (selected === 0) {
      const ticks = Math.round(2 * value / 0.0343);
      output.value = value + " cm";
      draw("TIM2 · Echo width", format(ticks) + " µs", pulse(ticks, 12000), 12, "ms",
        `At 343 m/s, the echo stays high for about ${format(ticks)} timer ticks of 1 µs each. The rising edge sets time zero.`);
    } else if (selected === 1) {
      output.value = value + (value === 1 ? " tick" : " ticks");
      draw("TIM1 · Trigger width", value + " µs", pulse(value, 50), 50, "µs",
        `One illustrative 50 µs window. The output stays high for ${value * 2}% of the window. The driver uses 10 ticks at this clock rate.`);
    } else {
      const data = value.toString(2).padStart(8, "0").split("").reverse();
      const frame = ["0", ...data, "1"];
      const bitTime = 1e6 / Number(baud.value);
      const path = "M0 25" + frame.map((bit, i) => `V${bit === "1" ? 25 : 75}H${(i + 1) * 10}`).join("");
      output.value = value + " · 0x" + value.toString(16).toUpperCase().padStart(2, "0");
      bits.replaceChildren(...["S", ...data, "E"].map((label) => {
        const span = document.createElement("span");
        span.textContent = label;
        return span;
      }));
      draw("USART1 · Frame time", format(bitTime * 10) + " µs", path, bitTime * 10, "µs",
        `Each bit lasts ${format(bitTime)} µs. TX sends ${data.join(" ")} between start (S) and stop (E).`);
    }
    input.setAttribute("aria-valuetext", output.value);
  }

  function sweep() {
    plot.classList.remove("stm-sweep");
    void plot.offsetWidth;
    plot.classList.add("stm-sweep");
  }

  lab.addEventListener("tabchange", ({ detail }) => {
    selected = detail;
    update();
    sweep();
  });
  lab.addEventListener("input", () => {
    plot.classList.remove("stm-sweep");
    update();
  });
  scope.querySelector("#stm-replay").addEventListener("click", sweep);
  lab.querySelectorAll(".stm-inputs").forEach((group) => { group.hidden = false; });
  scope.hidden = false;
  update();
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        sweep();
        observer.disconnect();
      }
    });
    observer.observe(scope);
  }
})();
