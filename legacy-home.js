// The previous hosted home was a standalone HTML file with hash routes.
(() => {
  const cases = new Set(["hydroponics", "droplock", "homeguard", "stm-open-library", "lockx"]);
  function routeLegacyBookmark() {
    const anchor = location.hash.slice(1);
    let target;
    if (anchor === "projects") target = "projects.html";
    else if (anchor === "cv") target = "cv.html";
    else if (cases.has(anchor) || anchor === "other-work" || anchor.startsWith("pcb-") ||
        anchor.startsWith("step-hydro-") || anchor.startsWith("step-locker-")) {
      target = "projects.html" + location.hash;
    } else if (anchor === "practice") {
      target = "#featured";
    }
    if (target) location.replace(target);
  }

  routeLegacyBookmark();
  window.addEventListener("hashchange", routeLegacyBookmark);
})();
