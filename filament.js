(() => {
  const page = document.getElementById("filament");
  if (!page) return;

  // Reuse the same image source in the offline edition, including data URLs.
  const dialog = page.querySelector(".part-view");
  if (dialog.showModal) {
    const fullImage = new Image();
    fullImage.alt = "";
    const title = dialog.querySelector("#part-title");
    title.before(fullImage);
    for (const photo of page.querySelectorAll("figure img, .fault-investigation img")) {
      const enlarge = document.createElement("button");
      enlarge.type = "button";
      enlarge.className = "part-zoom";
      enlarge.setAttribute("aria-label", "Enlarge image. " + photo.alt);
      enlarge.setAttribute("aria-haspopup", "dialog");
      photo.replaceWith(enlarge);
      enlarge.append(photo);
      enlarge.addEventListener("click", () => {
        fullImage.src = photo.src;
        title.textContent = photo.alt;
        dialog.showModal();
      });
    }
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    window.addEventListener("hashchange", () => dialog.close());
  }

  if (!("IntersectionObserver" in window)) return;
  const result = page.querySelector(".batch-result");

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const value = result.querySelector(".yield-value span");
  const target = Number(value.textContent);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (reduced.matches) return;

    const start = performance.now();
    function showYield(now) {
      const elapsed = Math.min(1, Math.max(0, (now - start) / 1250));
      const fraction = reduced.matches ? 1 : 1 - (1 - elapsed) ** 3;
      const grams = Math.round(target * fraction);
      value.textContent = grams;
      result.style.setProperty("--yield", grams + "%");
      if (fraction < 1) requestAnimationFrame(showYield);
    }
    requestAnimationFrame(showYield);
  }, { threshold: 0.3 });
  observer.observe(result);
})();
