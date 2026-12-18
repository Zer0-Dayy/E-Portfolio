(() => {
  const list = document.querySelector("[data-project-index]");
  if (!list) return;

  const controls = list.querySelector(".project-filters");
  const filters = controls.querySelectorAll("[data-field]");
  const groups = list.querySelector("#project-groups");
  const apps = list.querySelector("#catalog-apps");
  const status = list.querySelector("#project-count");

  function filterBy(field) {
    for (const button of filters) {
      button.setAttribute("aria-pressed", String(field === button.dataset.field));
    }

    let total = 0;
    for (const section of groups.children) {
      let matches = 0;
      for (const card of section.querySelectorAll("[data-project-card]")) {
        card.hidden = field !== "all" && !card.dataset.projectCard.split(" ").includes(field);
        if (!card.hidden) matches++;
      }
      section.hidden = matches === 0;
      section.dataset.matches = matches;
      total += matches;
    }
    // Put standalone apps ahead of projects with a software component.
    if (field === "software") groups.prepend(apps);
    else groups.append(apps);
    status.textContent = total + (total === 1 ? " project" : " projects");
  }

  controls.hidden = false;
  for (const button of filters) button.addEventListener("click", () => filterBy(button.dataset.field));
  filterBy("all");
})();
