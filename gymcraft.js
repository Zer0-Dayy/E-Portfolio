(() => {
  const page = document.getElementById("gymcraft");
  if (!page) return;
  const get = (selector) => page.querySelector(selector);

  // Full body A movement order and catalog fields from Gymcraft 5454215.
  // Each preset lists the compatible exercises in the order build_routine considers them.
  const routines = [
    ["Bodyweight squat", "Push-up", "Glute bridge", "Plank", "Quadriped Arm and Leg Raise", "Double Leg Calf Raise"],
    ["Dumbbell goblet squat", "Incline push-up", "Single-arm dumbbell row", "Dumbbell Romanian deadlift", "Plank", "Bent-over dumbbell row", "Seated Dumbbell Calf Raise", "Hammer Curls", "Dumbbell Triceps Extension"],
    ["Leg press", "Machine chest press", "Lat pulldown", "Seated leg curl", "Plank", "Seated cable row", "Seated Dumbbell Calf Raise", "Hammer Curls", "Triceps Pushdown"]
  ];
  const catalog = [
    ["Alternating bicep curls", "Arms", "Dumbbells", "weighted"],
    ["Alternating Biceps Curls With Dumbbell", "Arms", "Dumbbells", "weighted"],
    ["Alternating dumbbell hammer curl", "Arms", "Dumbbells", "weighted"],
    ["ankle dorsiflexion rocks", "Legs", "Bodyweight", "reps"],
    ["Ankle Roll", "Legs", "Other machine", "weighted"],
    ["Arabesque", "Legs", "Bodyweight", "reps"],
    ["Band Terminal Knee extension", "Legs", "Resistance band", "band"],
    ["Band-assisted pull-up", "Back", "Pull-up bar + Resistance band", "band"],
    ["Banded Ankle Mobility", "Legs", "Other machine", "weighted"],
    ["Barbell Clean and press", "Shoulders", "Dumbbells", "weighted"],
    ["Barbell Lunges Standing", "Legs", "Barbell", "weighted"],
    ["Barbell Step Back Lunge", "Legs", "Barbell", "weighted"],
    ["Barbell Triceps Extension", "Arms", "Barbell", "weighted"],
    ["Bench Press", "Chest", "Barbell + Bench", "weighted"],
    ["Bench Press Narrow Grip", "Arms", "Barbell + Bench", "weighted"],
    ["Benchpress Dumbbells", "Chest", "Bench + Dumbbells", "weighted"],
    ["Bent Over Rowing", "Back", "Barbell", "weighted"],
    ["Bent Over Rowing Reverse", "Back", "Barbell", "weighted"],
    ["Bent-over dumbbell row", "Back", "Dumbbells", "weighted"],
    ["Bent-over Lateral Raises", "Shoulders", "Bench + Dumbbells", "weighted"],
    ["Biceps Curl With Cable", "Arms", "Cable machine", "weighted"],
    ["Biceps Curls With Barbell", "Arms", "Barbell", "weighted"],
    ["Biceps Curls With Dumbbell", "Arms", "Dumbbells", "weighted"],
    ["Biceps Curls With SZ-bar", "Arms", "EZ bar", "weighted"],
    ["Biceps with TRX", "Arms", "Bodyweight", "reps"],
    ["Bird Dog", "Abs", "Bodyweight", "reps"],
    ["Bodyweight split squat", "Legs", "Bodyweight", "reps"],
    ["Bodyweight squat", "Legs", "Bodyweight", "reps"],
    ["Bulgarian split squats left", "Legs", "Bodyweight", "reps"],
    ["Bulgarian Squat with Dumbbells", "Legs", "Dumbbells", "weighted"],
    ["Butterfly", "Chest", "Other machine", "weighted"],
    ["Cable Chest Press - Incline", "Chest", "Cable machine", "weighted"],
    ["Cable Concentration Curl", "Arms", "Cable machine", "weighted"],
    ["Cable Cross-over", "Chest", "Cable machine", "weighted"],
    ["Cable External Rotation", "Shoulders", "Cable machine", "weighted"],
    ["Cable Fly Lower Chest", "Chest", "Cable machine", "weighted"],
    ["Cable Fly Upper Chest", "Chest", "Cable machine", "weighted"],
    ["Cable glute extension", "Legs", "Cable machine", "weighted"],
    ["Cable Lateral Raises (Single Arm)", "Shoulders", "Cable machine", "weighted"],
    ["Cable Rear Delt Fly", "Shoulders", "Cable machine", "weighted"],
    ["Cable Tricep Kickback", "Arms", "Cable machine", "weighted"],
    ["Calves foam roller", "Legs", "Bodyweight", "reps"],
    ["Chin Up", "Back", "Pull-up bar", "reps"],
    ["Clap Push-UP", "Chest", "Bodyweight", "reps"],
    ["Claps over the head", "Arms", "Bodyweight", "reps"],
    ["Clean and Press", "Shoulders", "Barbell", "weighted"],
    ["Close-grip Lat Pull Down", "Back", "Lat pulldown machine", "weighted"],
    ["Close-grip Press-ups", "Chest", "Bodyweight", "reps"],
    ["Close-grip supinated lat pulldown", "Back", "Cable machine", "weighted"],
    ["Cross-Bench Dumbbell Pullovers", "Chest", "Dumbbells", "weighted"],
    ["Crunches", "Abs", "Bodyweight", "reps"],
    ["Dead bug", "Abs", "Bodyweight", "reps"],
    ["Deadlifts", "Back", "Barbell", "weighted"],
    ["Decline Bench Leg Raise", "Abs", "Incline bench", "reps"],
    ["Decline Bench Press Barbell", "Chest", "Barbell + Bench", "weighted"],
    ["Devil’s Press", "Shoulders", "Dumbbells", "weighted"],
    ["Dips", "Chest", "Bodyweight", "reps"],
    ["Dips Between Two Benches", "Arms", "Bench", "reps"],
    ["Double Leg Calf Raise", "Legs", "Bodyweight", "reps"],
    ["Dumbbell Bent Over Face Pull", "Back", "Dumbbells", "weighted"],
    ["Dumbbell bicep curl to press", "Arms", "Dumbbells", "weighted"],
    ["Dumbbell Front Squat", "Legs", "Dumbbells", "weighted"],
    ["Dumbbell goblet squat", "Legs", "Dumbbells", "weighted"],
    ["Dumbbell Hang Power Cleans", "Back", "Dumbbells", "weighted"],
    ["Dumbbell Hip Thrust", "Legs", "Dumbbells", "weighted"],
    ["Dumbbell Incline Curl", "Arms", "Dumbbells", "weighted"],
    ["Dumbbell Lunges Standing", "Legs", "Dumbbells", "weighted"],
    ["Dumbbell Lunges Walking", "Legs", "Dumbbells", "weighted"],
    ["Dumbbell rear delt row", "Shoulders", "Dumbbells", "weighted"],
    ["Dumbbell Rear Lunge", "Legs", "Dumbbells", "weighted"],
    ["Dumbbell Romanian deadlift", "Legs", "Dumbbells", "weighted"],
    ["Dumbbell shoulder press", "Shoulders", "Dumbbells", "weighted"],
    ["Dumbbell Side Bend", "Abs", "Dumbbells", "weighted"],
    ["Dumbbell Side Squat", "Legs", "Other machine", "weighted"],
    ["Dumbbell sumo deadlift", "Legs", "Dumbbells", "weighted"],
    ["Dumbbell Triceps Extension", "Arms", "Dumbbells", "weighted"],
    ["Dumbbell wide bicep curls", "Arms", "Dumbbells", "weighted"],
    ["Dumbell Tate Press", "Arms", "Bench + Dumbbells", "weighted"],
    ["Explosive Push-Ups", "Chest", "Bodyweight", "reps"],
    ["External Rotation Stretch", "Shoulders", "Barbell", "weighted"],
    ["Face pulls with yellow/green band", "Back", "Resistance band", "band"],
    ["Facepull", "Shoulders", "Cable machine", "weighted"],
    ["Flat Machine Press", "Chest", "Bench", "reps"],
    ["Floor dips", "Arms", "Bodyweight", "reps"],
    ["Fly With Cable", "Chest", "Cable machine", "weighted"],
    ["Fly With Dumbbells", "Chest", "Dumbbells", "weighted"],
    ["Foam Roller Adductors", "Legs", "Bodyweight", "reps"],
    ["Foam Roller Anterior tibialis", "Legs", "Bodyweight", "reps"],
    ["Foam Roller Gluteus", "Legs", "Bodyweight", "reps"],
    ["Foam Roller Iliotibial band", "Legs", "Bodyweight", "reps"],
    ["Foam Roller quadriceps", "Legs", "Bodyweight", "reps"],
    ["Front Raise (Cable)", "Shoulders", "Cable machine", "weighted"],
    ["Front Raises", "Shoulders", "Barbell + Dumbbells", "weighted"],
    ["Front Squats", "Legs", "Barbell", "weighted"],
    ["Glute bridge", "Legs", "Bodyweight", "reps"],
    ["Good Morning", "Legs", "Bodyweight", "reps"],
    ["Hack Squats", "Legs", "Other machine", "weighted"],
    ["Hammer Curls", "Arms", "Dumbbells", "weighted"],
    ["Hammercurls on Cable", "Arms", "Cable machine", "weighted"],
    ["Hammerstrength Decline Chest Press", "Chest", "Chest press machine", "weighted"],
    ["Hamstring Foam roller", "Legs", "Bodyweight", "reps"],
    ["Hamstring Kicks", "Legs", "Bodyweight", "reps"],
    ["High-Cable Cross Tricep Extention - NB", "Arms", "Cable machine", "weighted"],
    ["High-pulley pullover", "Back", "Cable machine", "weighted"],
    ["Hindu Pushups", "Shoulders", "Bodyweight", "reps"],
    ["Hip Circles", "Legs", "Other machine", "weighted"],
    ["Hip Crossover", "Legs", "Other machine", "weighted"],
    ["Hip Flexor Stretch", "Legs", "Bodyweight", "reps"],
    ["Hip Thrust", "Legs", "Barbell + Bench", "weighted"],
    ["Hyperextensions", "Back", "Other machine", "weighted"],
    ["Incline Bench Press - Barbell", "Chest", "Barbell + Incline bench", "weighted"],
    ["Incline bench pulldown", "Back", "Cable machine", "weighted"],
    ["Incline Bench Reverse Fly", "Back", "Dumbbells + Incline bench", "weighted"],
    ["Incline Chest-Supported Dumbbell Row", "Back", "Bench + Dumbbells", "weighted"],
    ["Incline Crunches", "Abs", "Incline bench", "reps"],
    ["Incline Dumbbell Fly", "Chest", "Dumbbells + Incline bench", "weighted"],
    ["Incline dumbbell press", "Chest", "Dumbbells + Incline bench", "weighted"],
    ["Incline push-up", "Chest", "Bench", "reps"],
    ["Inverted Rows", "Chest", "Bodyweight", "reps"],
    ["Isometric Squat to Failure", "Legs", "Bodyweight", "reps"],
    ["Kettlebell One Legged Deadlift", "Legs", "Dumbbells + Kettlebell", "weighted"],
    ["Knee to Chest Stretch", "Legs", "Bodyweight", "reps"],
    ["Lat pulldown", "Back", "Lat pulldown machine", "weighted"],
    ["Lateral Push Off", "Legs", "Bodyweight", "reps"],
    ["Lateral Raises", "Shoulders", "Dumbbells", "weighted"],
    ["Lateral Rows on Cable, One Armed", "Shoulders", "Cable machine", "weighted"],
    ["Leg Curl", "Legs", "Leg curl machine", "weighted"],
    ["Leg Curls (laying)", "Legs", "Leg curl machine", "weighted"],
    ["Leg press", "Legs", "Leg press machine", "weighted"],
    ["Leg Presses (narrow)", "Legs", "Leg press machine", "weighted"],
    ["Leg Presses (wide)", "Legs", "Leg press machine", "weighted"],
    ["Leg Raises, Lying", "Abs", "Bodyweight", "reps"],
    ["Legend Incline Bench Press", "Chest", "Other machine", "weighted"],
    ["Leverage Machine Chest Press", "Chest", "Chest press machine", "weighted"],
    ["Leverage Machine Iso Row", "Back", "Other machine", "weighted"],
    ["Long-Pulley (low Row)", "Back", "Cable machine", "weighted"],
    ["Low Pulley Cable Fly", "Chest", "Cable machine", "weighted"],
    ["Low-Cable Cross-Over - NB", "Chest", "Cable machine", "weighted"],
    ["Lunge with Twist Stretch", "Legs", "Bodyweight", "reps"],
    ["Lunges", "Legs", "Bodyweight", "reps"],
    ["Lying Figure Four Stretch", "Legs", "Bodyweight", "reps"],
    ["Lying Hamstring Stretch with Band", "Legs", "Resistance band", "band"],
    ["Lying Triceps Extensions", "Arms", "Barbell + Dumbbells", "weighted"],
    ["Machine chest press", "Chest", "Chest press machine", "weighted"],
    ["Machine Hip Abduction", "Legs", "Other machine", "weighted"],
    ["Machine Lateral Raise", "Shoulders", "Bodyweight", "reps"],
    ["Machine leg extension", "Legs", "Leg extension machine", "weighted"],
    ["Machine shoulder press", "Shoulders", "Shoulder press machine", "weighted"],
    ["Machine Side Lateral Raises", "Shoulders", "Other machine", "weighted"],
    ["Meadows Row", "Back", "Barbell", "weighted"],
    ["Medicine ball twist", "Abs", "Stability ball", "reps"],
    ["Military Press mit SZ-Bar", "Shoulders", "EZ bar", "weighted"],
    ["Modified pulldown", "Back", "Cable machine + Incline bench", "weighted"],
    ["Neutral-grip chest pulldown", "Back", "Cable machine", "weighted"],
    ["One Arm Bent Row", "Back", "Cable machine", "weighted"],
    ["Overhead Barbell Press", "Shoulders", "Barbell", "weighted"],
    ["Overhead Cable Tricep Extension", "Arms", "Cable machine", "weighted"],
    ["Overhead Triceps Extension", "Arms", "EZ bar", "weighted"],
    ["Pallof Press", "Abs", "Cable machine", "weighted"],
    ["Pec deck rear delt fly", "Shoulders", "Other machine", "weighted"],
    ["Pendelay Rows", "Back", "Barbell", "weighted"],
    ["Pendular hack", "Legs", "Other machine", "weighted"],
    ["Pigeon Stretch", "Legs", "Bodyweight", "reps"],
    ["Pistol Squat", "Legs", "Other machine", "weighted"],
    ["Plank", "Abs", "Bodyweight", "timed"],
    ["Plank Shoulder Taps", "Abs", "Bodyweight", "timed"],
    ["Plantarflexion Stretch with Band", "Legs", "Resistance band", "band"],
    ["Plate-loaded lat pulldown", "Back", "Lat pulldown machine", "weighted"],
    ["Preacher Curls", "Arms", "EZ bar", "weighted"],
    ["Pull-up", "Back", "Pull-up bar", "reps"],
    ["Push Press", "Shoulders", "Other machine", "weighted"],
    ["Push-up", "Chest", "Bodyweight", "reps"],
    ["Push-Ups | Decline", "Chest", "Bench + Incline bench", "reps"],
    ["Quadriceps Stretch", "Legs", "Bodyweight", "reps"],
    ["Quadriped Arm and Leg Raise", "Back", "Bodyweight", "reps"],
    ["Rack Deadlift", "Back", "Other machine", "weighted"],
    ["Rear Delt Raises", "Shoulders", "Dumbbells", "weighted"],
    ["Remo maquina agarre estrecho", "Back", "Other machine", "weighted"],
    ["Remo maquina agarre estrecho supino", "Back", "Other machine", "weighted"],
    ["Reverse Grip Barbell Curls", "Arms", "Barbell", "weighted"],
    ["Reverse lunges", "Legs", "Bodyweight", "reps"],
    ["Reverse Nordic Curl", "Legs", "Other machine", "weighted"],
    ["Romanian Deadlift", "Legs", "Barbell", "weighted"],
    ["Rope Pullover/row", "Back", "Cable machine + Incline bench", "weighted"],
    ["Rowing seated, narrow grip", "Back", "Other machine", "weighted"],
    ["Rowing, T-bar", "Back", "Other machine", "weighted"],
    ["Runners Lunge Stretch", "Legs", "Bodyweight", "reps"],
    ["Russian Push Ups", "Chest", "Bodyweight", "reps"],
    ["Russian Twist", "Abs", "Dumbbells + Bodyweight + Stability ball", "weighted"],
    ["Seated Back Extension Machine", "Back", "Other machine", "weighted"],
    ["Seated Cable chest fly", "Chest", "Cable machine", "weighted"],
    ["Seated cable row", "Back", "Cable machine", "weighted"],
    ["Seated Dumbbell Calf Raise", "Calves", "Dumbbells", "weighted"],
    ["Seated Hip Adduction", "Legs", "Other machine", "weighted"],
    ["Seated Knee Tuck", "Abs", "Bodyweight", "reps"],
    ["Seated leg curl", "Legs", "Leg curl machine", "weighted"],
    ["Seated rear delt rise", "Back", "Dumbbells", "weighted"],
    ["Seated Row (Machine)", "Back", "Other machine", "weighted"],
    ["Seated V-Grip Row", "Back", "Cable machine", "weighted"],
    ["Shoulder Press, Barbell", "Shoulders", "Barbell", "weighted"],
    ["Shoulder Shrug", "Shoulders", "Bodyweight", "reps"],
    ["Shrugs, Barbells", "Shoulders", "Barbell", "weighted"],
    ["Shrugs, Dumbbells", "Shoulders", "Dumbbells", "weighted"],
    ["Side Crunch", "Abs", "Bodyweight", "reps"],
    ["Side stretch", "Back", "Bodyweight", "reps"],
    ["Single arm row", "Back", "Cable machine + Incline bench", "weighted"],
    ["Single-Arm Backpack Row", "Back", "Bodyweight", "reps"],
    ["Single-arm cable pushdown", "Arms", "Cable machine", "weighted"],
    ["Single-arm dumbbell row", "Back", "Dumbbells + Bench", "weighted"],
    ["Single-arm Preacher Curl", "Arms", "Dumbbells", "weighted"],
    ["Single-Leg Deadlift with Dumbbell", "Legs", "Dumbbells", "weighted"],
    ["Single-Leg Lunge with Kettlebell:", "Legs", "Kettlebell", "weighted"],
    ["Single-leg side glute press", "Legs", "Incline bench", "reps"],
    ["Sitting Calf Raises", "Calves", "Other machine", "weighted"],
    ["Sitting Calf Stretch (Dorsiflexion)", "Legs", "Bodyweight", "reps"],
    ["Skullcrusher Dumbbells", "Arms", "Bench + Dumbbells", "weighted"],
    ["Skullcrusher SZ-bar", "Arms", "Bench + EZ bar", "weighted"],
    ["Sliding Lateral Lunge", "Legs", "Barbell", "weighted"],
    ["Smith Machine Split Squat", "Legs", "Barbell", "weighted"],
    ["Smith machine squat", "Legs", "Other machine", "weighted"],
    ["Squats", "Legs", "Barbell", "weighted"],
    ["Standing biceps stretch left", "Arms", "Bodyweight", "reps"],
    ["Standing biceps stretch right", "Arms", "Bodyweight", "reps"],
    ["Standing Calf Raises", "Calves", "Other machine", "weighted"],
    ["Standing Calf Stretch", "Legs", "Bodyweight", "reps"],
    ["Standing IT Band Stretch", "Legs", "Bodyweight", "reps"],
    ["Stomach Vacuum", "Abs", "Bodyweight", "reps"],
    ["Straight-Arm Pulldown (Cable)", "Back", "Cable machine", "weighted"],
    ["Sumo Deadlift", "Legs", "Other machine", "weighted"],
    ["Supported Calf Stretch", "Calves", "Bodyweight", "reps"],
    ["Talons fesses", "Cardio", "Bodyweight", "reps"],
    ["Torso Twist", "Abs", "Bodyweight", "reps"],
    ["Tricep Dumbbell Kickback", "Arms", "Dumbbells", "weighted"],
    ["Tricep Rope Pushdowns", "Arms", "Cable machine", "weighted"],
    ["Triceps Extensions on Cable", "Arms", "Cable machine", "weighted"],
    ["Triceps Extensions on Cable With Bar", "Arms", "Cable machine", "weighted"],
    ["Triceps Pushdown", "Arms", "Cable machine", "weighted"],
    ["Triceps stretch left", "Arms", "Bodyweight", "reps"],
    ["Triceps stretch right", "Arms", "Bodyweight", "reps"],
    ["TRX Rows", "Back", "Bodyweight", "reps"],
    ["TRX/Rings Chest Fly", "Chest", "Bodyweight", "reps"],
    ["TRX/Rings Dip", "Chest", "Other machine", "weighted"],
    ["TRX/Rings Face Pull", "Shoulders", "Bodyweight", "reps"],
    ["TRX/Rings Push-Up", "Chest", "Bodyweight", "reps"],
    ["TRX/Rings Y Raise", "Shoulders", "Bodyweight", "reps"],
    ["Tuck planche", "Shoulders", "Bodyweight", "reps"],
    ["Two-hand kettlebell swing", "Legs", "Kettlebell", "weighted"],
    ["Unilateral Cable row", "Back", "Bench + Cable machine", "weighted"],
    ["Upright Row w/ Dumbbells", "Shoulders", "Dumbbells", "weighted"],
    ["Upright Row, on Multi Press", "Shoulders", "Other machine", "weighted"],
    ["Upright Row, SZ-bar", "Shoulders", "EZ bar", "weighted"],
    ["Wall balls", "Legs", "Stability ball", "reps"],
    ["Wall push-up", "Chest", "Bodyweight", "reps"],
    ["Weighted Crunch", "Abs", "Dumbbells", "weighted"],
    ["Weighted push-ups", "Chest", "Bodyweight", "reps"]
  ];

  const time = get("#gym-time");
  const gear = get("#gym-gear");
  function plan() {
    const budget = Number(time.value);
    const items = [];
    let seconds = 5 * 60;
    function addSet(index, duration) {
      if (seconds + duration > budget * 60) return;
      seconds += duration;
      items[index]++;
    }
    // Reserve two sets for all three core movements before adding extra sets.
    const routine = routines[gear.selectedIndex];
    for (const index of routine.keys()) {
      if (seconds + 300 > budget * 60) break;
      seconds += 120 + 2 * 45 + 90;
      items.push(2);
      if (index === 2) items.forEach((_, i) => addSet(i, 45 + 90));
      if (index > 2) addSet(index, 45 + 90);
    }
    const minutes = Math.ceil(seconds / 60);
    get("#gym-budget").textContent = budget + " min";
    get(".gym-total strong").textContent = minutes + " min";
    get(".gym-total").lastChild.textContent = " of " + budget + " min available";
    get(".gym-meter i").style.width = (minutes / budget) * 100 + "%";
    get("#gym-routine").replaceChildren(...items.map((sets, i) => {
      const row = document.createElement("li");
      const amount = document.createElement("b");
      amount.textContent = sets + " × " + (routine[i] === "Plank" ? "20–30 s" : "8–12");
      row.append(routine[i], amount);
      return row;
    }));
  }
  get(".gym-controls").hidden = false;
  gear.addEventListener("change", plan);
  time.addEventListener("input", plan);
  plan();

  const query = get("#gym-search");
  const area = get("#gym-area");
  const units = { weighted: "kg + reps", reps: "Reps", timed: "Seconds", band: "Band + reps" };
  for (const region of [...new Set(catalog.map(item => item[1]))].sort()) {
    area.add(new Option(region, region));
  }
  function search() {
    const term = query.value.trim().toLowerCase();
    const matches = catalog.filter(([name, region, equipment]) =>
      (!area.value || area.value === region) && (name + " " + equipment).toLowerCase().includes(term));
    get("#gym-count").textContent = matches.length + " of " + catalog.length;
    const results = get("#gym-matches");
    results.replaceChildren(...matches.map(([name, region, equipment, tracking]) => {
      const li = document.createElement("li");
      const title = document.createElement("strong");
      const details = document.createElement("span");
      title.textContent = name;
      details.textContent = region + " · " + equipment + " · " + units[tracking];
      li.append(title, details);
      return li;
    }));
    if (!matches.length) {
      const message = document.createElement("li");
      message.textContent = "No exercises found. Try another search or select all areas.";
      results.append(message);
    }
    results.scrollTop = 0;
  }
  get(".gym-fallback").hidden = true;
  get(".gym-browser").hidden = false;
  query.addEventListener("input", search);
  area.addEventListener("change", search);
  search();

  const chart = get(".gym-chart");
  const measure = get("#gym-measure");
  const svg = chart.querySelector("svg");
  function draw() {
    const reps = measure.selectedIndex === 1;
    const values = reps ? [8, 10, 9, 10, 11, 12] : [70, 75, 75, 80, 85, 80];
    const units = reps ? " reps" : " kg";
    const group = svg.querySelector("g");
    group.replaceChildren();
    const points = values.map((value, i) => {
      const x = 24 + 72 * i;
      const y = 128 - (value - Math.min(...values)) * 90 / (Math.max(...values) - Math.min(...values));
      const label = document.createElementNS(svg.namespaceURI, "text");
      label.setAttribute("x", x);
      label.setAttribute("y", y - 13);
      label.textContent = value;
      const point = document.createElementNS(svg.namespaceURI, "circle");
      point.setAttribute("cx", x);
      point.setAttribute("cy", y);
      point.setAttribute("r", 5);
      group.append(label, point);
      return x + "," + y;
    });
    const line = svg.querySelector("polyline");
    line.setAttribute("points", points.join(" "));
    const title = reps ? "Most reps" : "Heaviest set";
    svg.setAttribute("aria-label", title + " across six sessions, " + values.join(", ") + units);
    chart.querySelector("figcaption").textContent = "Example data · Six sessions, left to right · " +
      "Personal best of " + Math.max(...values) + units;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && line.animate) {
      line.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 900, easing: "ease-out" });
    }
  }
  measure.hidden = false;
  measure.addEventListener("change", draw);
  draw();
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        draw();
      }
    });
    observer.observe(chart);
  }
})();
