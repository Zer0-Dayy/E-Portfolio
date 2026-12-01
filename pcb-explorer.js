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
    const { modelUrl, boardPayload, copperUrl, viewerScript, modelLabel } = explorer.dataset;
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

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let autoLoad = Boolean(modelUrl) && !navigator.connection?.saveData;
    let spinning = false;
    let opened = false;
    let labels = false;
    const extra = document.createElement("div");
    extra.className = "model-tools";
    extra.hidden = true;
    toolbar.insertBefore(extra, instructions);

    function action(label, handler, toggle = false) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "board-reset";
      button.textContent = label;
      if (toggle) button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        if (toggle) button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
        handler(button);
      });
      extra.append(button);
      return button;
    }

    const lid = action("Open lid", (button) => {
      opened = !opened;
      stopRotation();
      viewer.openLid(opened);
      button.textContent = opened ? "Close lid" : "Open lid";
    });
    for (const view of ["Top", "Bottom"]) {
      action(view, () => {
        stopRotation();
        viewer.setView(view.toLowerCase());
      });
    }
    const wire = action("Wireframe", (button) => {
      viewer.setWireframe(button.getAttribute("aria-pressed") === "true");
    }, true);
    const pins = action("Labels", (button) => {
      showLabels(button.getAttribute("aria-pressed") === "true");
    }, true);
    const spin = action("Rotate", (button) => {
      spinning = button.getAttribute("aria-pressed") === "true";
      syncRotation();
    }, true);
    for (const control of [wire, pins, spin]) control.hidden = !modelUrl;

    function showLabels(value) {
      labels = value;
      pins.setAttribute("aria-pressed", String(value));
      explorer.toggleAttribute("data-hide-labels", in3D && !labels);
      viewer?.setLabels(labels);
    }

    function syncRotation() {
      viewer?.setSpinning(spinning && in3D && visible && !document.hidden);
    }

    function stopRotation() {
      spinning = false;
      spin.setAttribute("aria-pressed", "false");
      syncRotation();
    }

    function changeView(enabled) {
      in3D = enabled;
      image.hidden = enabled;
      host.hidden = !enabled;
      reset.hidden = !enabled;
      extra.hidden = !enabled;
      lid.hidden = !viewer?.hasLid;
      mode.setAttribute("aria-pressed", String(enabled));
      mode.textContent = modelUrl && enabled ? "2D drawing" : "3D view";
      instructions.textContent = enabled
        ? "Drag to orbit. Pinch or scroll to zoom. Use the arrow keys and + or − on the model."
        : "Select a marker or use the picker below.";
      if (modelUrl) showLabels(labels);
      if (enabled) viewer.resize();
      else {
        stopRotation();
        clearProjectedMarkers();
      }
    }

    function showFallback() {
      const focusInside = host.contains(document.activeElement);
      changeView(false);
      viewer?.dispose();
      viewer = undefined;
      opened = false;
      lid.textContent = "Open lid";
      wire.setAttribute("aria-pressed", "false");
      message.textContent = "3D preview is unavailable on this device. The annotated image and part details are available.";
      message.hidden = false;
      if (focusInside) mode.focus();
    }

    explorer.addEventListener("tabchange", (event) => {
      select.value = markers[event.detail].id;
      if (in3D) {
        if (modelUrl) showLabels(true);
        viewer.draw();
      }
    });
    select.addEventListener("change", () => document.getElementById(select.value).click());
    host.addEventListener("viewer-unavailable", showFallback);
    reset.addEventListener("click", () => {
      stopRotation();
      viewer?.setView();
    });
    host.addEventListener("orbit-input", stopRotation);
    motion.addEventListener("change", stopRotation);
    document.addEventListener("visibilitychange", syncRotation);
    async function enter3D() {
      if (viewer) {
        changeView(true);
        return;
      }
      if (mode.hasAttribute("aria-busy")) return;
      message.hidden = true;
      mode.setAttribute("aria-busy", "true");
      mode.textContent = "Loading 3D…";
      try {
        await Promise.all([loadScript(rendererUrl), boardPayload && loadScript(boardPayload)]);
        viewer = await window.createPortfolioViewer(host, markers, { modelUrl, copperUrl, label: modelLabel });
        changeView(true);
      } catch (error) {
        showFallback();
      } finally {
        mode.removeAttribute("aria-busy");
        if (!in3D) mode.textContent = "3D view";
      }
    }
    mode.addEventListener("click", () => {
      autoLoad = false;
      if (in3D) changeView(false);
      else enter3D();
    });
    if (modelUrl && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && autoLoad) {
          autoLoad = false;
          enter3D();
        }
        syncRotation();
      });
      observer.observe(image.parentElement);
    } else {
      visible = true;
    }
  }

  document.querySelectorAll("[data-board-explorer]").forEach(setUpExplorer);
})();
