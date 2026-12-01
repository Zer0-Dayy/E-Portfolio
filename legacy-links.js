// Resolve bookmarks from the former single-page portfolio to case studies.
(() => {
  const list = document.querySelector("[data-project-index]");
  if (!list) return;

  const boardAnchors = new Set(["pcb-explorer", "pcb-revision"]);
  const anchor = location.hash.slice(1);
  const card = document.getElementById("card-" + anchor);
  let target = card?.closest("[data-project-card]")?.querySelector("a[data-case-link]")?.href;
  if (boardAnchors.has(anchor) || anchor.startsWith("step-hydro-")) {
    target = list.querySelector("#card-hydroponics [data-case-link]").href + location.hash;
  } else if (anchor.startsWith("step-locker-")) {
    target = list.querySelector("#card-droplock [data-case-link]").href + location.hash;
  } else if (anchor === "other-work") {
    target = list.querySelector("#card-stm-open-library [data-case-link]").href;
  }
  if (target) location.replace(target);
})();
