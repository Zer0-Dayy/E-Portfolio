(() => {
  const sample = document.getElementById("daycraft-sample");
  if (!sample) return;

  const week = document.getElementById("daycraft-week");
  const edit = document.getElementById("daycraft-edit");
  const {session, weekday, start, duration} = edit.elements;
  const feedback = document.getElementById("daycraft-feedback");
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const hours = (n) => String(n).padStart(2, "0") + ":00";
  const original = [
    ["Study", 0, 8, 2, "lime"], ["PCB layout", 0, 14, 3, "violet"],
    ["Embedded lab", 1, 9, 3, "violet"], ["Circuits", 1, 13, 2, "sky"],
    ["Control", 2, 10, 2, "sky"], ["Firmware", 2, 13, 3, "violet"], ["Gym", 2, 18, 2, "amber"],
    ["Signals", 3, 9, 2, "sky"], ["Team sync", 3, 12, 2, "coral"], ["Bench tests", 3, 15, 3, "violet"],
    ["Lab report", 4, 14, 3, "violet"], ["Side projects", 5, 10, 3, "coral"],
    ["Review", 5, 14, 2, "lime"], ["Long run", 6, 8, 2, "amber"], ["Plan week", 6, 16, 2, "lime"],
  ].map(([title, day, from, length, color]) => ({title, day, from, length, color}));
  let sessions = original.slice();

  days.forEach((day, i) => weekday.add(new Option(day, i)));
  for (let i = 8; i < 20; i++) start.add(new Option(hours(i), i));
  for (let i = 1; i <= 4; i++) duration.add(new Option(i + " h", i));

  const cell = (label, column, row) => {
    const node = document.createElement("span");
    node.textContent = label;
    node.style.gridColumn = column;
    node.style.gridRow = row;
    week.append(node);
  };
  for (let i = 0; i < 12; i++) cell(hours(i + 8), i + 2, 1);
  days.forEach((day, i) => cell(day.slice(0, 3), 1, i + 2));

  const blocks = original.map(({title, color}, i) => {
    session.add(new Option(title, i));
    const block = document.createElement("button");
    block.className = "day-slot";
    block.dataset.color = color;
    block.textContent = title;
    block.type = "button";
    block.addEventListener("click", () => select(i));
    week.append(block);
    return block;
  });

  function select(index) {
    const {day, from, length, title} = sessions[index];
    session.value = index;
    weekday.value = day;
    start.value = from;
    duration.value = length;
    blocks.forEach((block, i) => {
      const item = sessions[i];
      block.style.gridColumn = (item.from - 6) + " / span " + item.length;
      block.style.gridRow = item.day + 2;
      block.setAttribute("aria-pressed", String(i === index));
      block.setAttribute("aria-label", `${item.title}, ${days[item.day]} ${hours(item.from)} to ${hours(item.from + item.length)}`);
    });
    feedback.textContent = `${title} · ${days[day]} · ${hours(from)}–${hours(from + length)}`;
  }

  session.addEventListener("change", () => {
    select(Number(session.value));
    blocks[Number(session.value)].scrollIntoView({block: "nearest", inline: "center"});
  });
  document.getElementById("daycraft-reset").addEventListener("click", () => {
    sessions = original.slice();
    select(0);
    week.parentElement.scrollLeft = 0;
  });
  edit.addEventListener("submit", (event) => {
    event.preventDefault();
    const index = Number(session.value);
    const day = Number(weekday.value);
    const from = Number(start.value);
    const length = Number(duration.value);
    const clash = sessions.find((s, i) =>
      i !== index && s.day === day && s.from < from + length && s.from + s.length > from);
    if (from + length > 20) {
      feedback.textContent = "Choose an earlier start or shorten the session to finish by 20:00.";
    } else if (clash) {
      feedback.textContent = `This overlaps with ${clash.title}. Choose another time.`;
    } else {
      sessions[index] = {...sessions[index], day, from, length};
      select(index);
      blocks[index].scrollIntoView({block: "nearest", inline: "center"});
    }
  });
  select(0);
  sample.hidden = false;

  // The same synthetic daily counts as the local Daycraft screenshot, oldest first.
  const counts = "85068742810045718341477451161467231205148110000000013266762081626628353134811776202416738681563776648607765800630350568722231854457074002857681003153161485018131643082681130737436516776445388602268273600000000526826026644533831460665610035055503623452712622735572122781331517652542681264671766662846638026457245124372452041542835823272457665272261526388874346781142";
  const calendar = document.getElementById("daycraft-calendar");
  const detail = document.getElementById("daycraft-date");
  const format = new Intl.DateTimeFormat("en-GB", {dateStyle: "full", timeZone: "UTC"});
  let current;
  function viewDay(button) {
    if (current) {
      current.tabIndex = -1;
      current.setAttribute("aria-pressed", "false");
    }
    current = button;
    button.tabIndex = 0;
    button.setAttribute("aria-pressed", "true");
    detail.textContent = button.getAttribute("aria-label");
  }
  const cells = Array.from(counts, (digit, i) => {
    const date = new Date(Date.UTC(2025, 11, 19 + i));
    const col = Math.floor((i + 4) / 7) + 1; // First date is a Friday.
    if (date.getUTCDate() === 1) {
      const month = document.createElement("span");
      month.style.gridColumn = col;
      month.style.gridRow = 1;
      month.textContent = date.toLocaleString("en-GB", {month: "short", timeZone: "UTC"});
      calendar.append(month);
    }
    const count = Number(digit);
    const button = document.createElement("button");
    button.type = "button";
    button.tabIndex = -1;
    button.style.gridColumn = col;
    button.style.gridRow = (i + 4) % 7 + 2;
    button.dataset.level = count >= 8 ? 4 : count >= 5 ? 3 : count >= 3 ? 2 : count > 0 ? 1 : 0;
    button.setAttribute("aria-label", `${format.format(date)} · ${count} habit${count === 1 ? "" : "s"} completed`);
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => viewDay(button));
    calendar.append(button);
    return button;
  });
  const step = {ArrowLeft: -7, ArrowRight: 7, ArrowDown: 1, ArrowUp: -1};
  calendar.addEventListener("keydown", (event) => {
    if (!Object.hasOwn(step, event.key)) return;
    event.preventDefault();
    const next = cells[cells.indexOf(current) + step[event.key]];
    if (next) {
      viewDay(next);
      next.focus();
    }
  });
  viewDay(cells[0]);
  document.getElementById("daycraft-static").hidden = true;
  document.getElementById("daycraft-history").hidden = false;
})();
