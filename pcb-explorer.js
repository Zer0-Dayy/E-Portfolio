(() => {
  const scripts = new Map();

  function loadScript(url) {
    if (!scripts.has(url)) {
      scripts.set(url, new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = url;
        script.onload = resolve;
        script.onerror = () => {
          script.remove();
          scripts.delete(url);
          reject(new Error("The 3D viewer could not be loaded."));
        };
        document.head.append(script);
      }));
    }
    return scripts.get(url);
  }

  function setUpExplorer(explorer) {
    const markers = [...explorer.querySelectorAll(".board-marker")];
    const toolbar = explorer.querySelector("[data-board-toolbar]");
    const chooser = explorer.querySelector("[data-board-chooser]");
    const select = chooser.querySelector("select");
    const mode = explorer.querySelector("[data-board-mode]");
    const reset = explorer.querySelector("[data-board-reset]");
    const instructions = explorer.querySelector("[data-board-instructions]");
    const image = explorer.querySelector("[data-board-image] img");
    const host = explorer.querySelector("[data-board-canvas]");
    const message = explorer.querySelector("[data-board-message]");
    const { modelUrl, boardPayload, viewerScript, modelLabel } = explorer.dataset;
    const rendererUrl = viewerScript.startsWith("#")
      ? document.querySelector(viewerScript).content.textContent
      : viewerScript;
    let viewer;
    let in3D = false;

    const groups = modelUrl
      ? [["Parts", 0, markers.length]]
      : [["Controller", 0, 1], ["Sensor inputs", 1, 8], ["Power, outputs, and service", 8, markers.length]];
    for (const [name, first, end] of groups) {
      const group = document.createElement("optgroup");
      group.label = name;
      for (const marker of markers.slice(first, end)) {
        group.append(new Option(marker.getAttribute("aria-label"), marker.id));
      }
      select.append(group);
    }
    select.value = markers.find((marker) => marker.getAttribute("aria-selected") === "true").id;
    chooser.hidden = false;
    toolbar.hidden = false;

    function clearProjectedMarkers() {
      for (const marker of markers) {
        marker.style.removeProperty("--projected-x");
        marker.style.removeProperty("--projected-y");
        marker.removeAttribute("data-out-of-view");
      }
    }

    function changeView(enabled) {
      in3D = enabled;
      image.hidden = enabled;
      host.hidden = !enabled;
      reset.hidden = !enabled;
      mode.setAttribute("aria-pressed", String(enabled));
      instructions.textContent = enabled
        ? "Drag or use arrow keys to rotate. Pinch, scroll, or use + and − to zoom."
        : "Select a marker or use the picker below.";
      if (enabled) viewer.resize();
      else clearProjectedMarkers();
    }

    function showFallback() {
      const focusInside = host.contains(document.activeElement);
      changeView(false);
      viewer?.dispose();
      viewer = undefined;
      message.textContent = "3D preview is unavailable on this device. The annotated image and part details are available.";
      message.hidden = false;
      if (focusInside) mode.focus();
    }

    explorer.addEventListener("tabchange", (event) => {
      select.value = markers[event.detail].id;
      if (in3D) viewer.draw();
    });
    select.addEventListener("change", () => document.getElementById(select.value).click());
    host.addEventListener("viewer-unavailable", showFallback);
    reset.addEventListener("click", () => viewer?.reset());

    mode.addEventListener("click", async () => {
      if (in3D || viewer) {
        changeView(!in3D);
        return;
      }
      if (mode.hasAttribute("aria-busy")) return;
      message.hidden = true;
      mode.setAttribute("aria-busy", "true");
      mode.textContent = "Loading 3D…";
      try {
        await Promise.all([loadScript(rendererUrl), boardPayload && loadScript(boardPayload)]);
        viewer = await window.createPortfolioViewer(host, markers, { modelUrl, label: modelLabel });
        changeView(true);
      } catch (error) {
        showFallback();
      } finally {
        mode.removeAttribute("aria-busy");
        mode.textContent = "3D view";
      }
    });
  }

  document.querySelectorAll("[data-board-explorer]").forEach(setUpExplorer);
})();
