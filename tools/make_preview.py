#!/usr/bin/env python3
"""Build a self-contained offline copy of the portfolio."""

import argparse
import base64
from functools import cache
from mimetypes import guess_type
from pathlib import Path
import re


SITE = Path(__file__).resolve().parents[1]
PAGES = {
    "index.html": "about",
    "projects.html": "projects",
    "cv.html": "cv",
    **{path.relative_to(SITE).as_posix(): path.stem for path in sorted((SITE / "projects").glob("*.html"))},
}
SCRIPT_TAG = re.compile(r'^  <script src="(?:\.\./)?([\w-]+\.js)" defer></script>\n', re.MULTILINE)
STYLE_TAG = re.compile(r'<link rel="stylesheet" href="(?:\.\./)?([\w-]+\.css)">')
ASSET = re.compile(r'(src|href|data-model-url|data-board-payload|data-copper-url|data-viewer-script)="(assets/[^"]+)"')
PAGE_LINK = re.compile(r'href="([^"#]+\.html)(#[^"]+)?"')
MAIN = re.compile(r"<main\b[\s\S]*?</main>")

ROUTER = """
(() => {
  const pages = [...document.querySelectorAll("main[data-offline-page]")];
  const navLinks = document.querySelectorAll(".site-nav a");
  const skipLink = document.querySelector(".skip-link");
  let activePage;

  function showRoute(moveFocus) {
    const target = document.getElementById(location.hash.slice(1));
    const page = target?.closest("main[data-offline-page]") || pages[0];
    const navPage = page.classList.contains("case-page") ? "projects" : page.id;
    const changedPage = page !== activePage;

    for (const entry of pages) entry.hidden = entry !== page;
    for (const link of navLinks) {
      if (link.hash === "#" + navPage) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    skipLink.hash = page.id;
    document.title = page.dataset.offlinePage;
    activePage = page;

    if (moveFocus && (target || changedPage)) {
      const focus = target || page;
      if (!focus.hasAttribute("tabindex")) focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
    }
    if (target && target !== page) target.scrollIntoView();
    else if (changedPage || moveFocus) window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", () => showRoute(true));
  showRoute(false);
})();
"""


def read(path):
    return (SITE / path).read_text(encoding="utf-8")


@cache
def asset_data_url(reference):
    asset = SITE / reference
    media_type = "application/octet-stream" if reference.endswith(".glb.gz") else guess_type(asset.name)[0]
    if media_type is None:
        raise ValueError(f"Unrecognized media type for {reference}")
    payload = base64.b64encode(asset.read_bytes()).decode("ascii")
    return f"data:{media_type};base64,{payload}"


def main_fragment(path, markup):
    match = MAIN.search(markup)
    title = re.search(r"<title>([^<]+)</title>", markup)
    if match is None or title is None:
        raise ValueError(f"{path} must contain a main element and title")
    fragment = match.group().replace("<main ", f'<main data-offline-page="{title[1]}" ', 1)
    if "/" not in path:
        return fragment
    # Case pages share root assets and link to sibling case studies.
    fragment = re.sub(r'="\.\./', '="', fragment)
    return re.sub(r'href="([a-z][a-z0-9-]*\.html)(#[^"]*)?"',
                  lambda m: f'href="{m[1] if m[1] in PAGES else "projects/" + m[1]}{m[2] or ""}"',
                  fragment)


def create_preview():
    pages = {path: read(path) for path in PAGES}
    combined = "\n\n".join(main_fragment(path, html) for path, html in pages.items())
    markup = MAIN.sub(lambda _: combined, pages["index.html"], count=1)
    markup = SCRIPT_TAG.sub("", markup)
    markup = re.sub(r'^\s*<a [^>]*data-offline-download>[^<]+</a>\n', "\n", markup, flags=re.MULTILINE)
    markup = PAGE_LINK.sub(
        lambda match: f'href="{match[2] or "#" + PAGES[match[1]]}"' if match[1] in PAGES else match[0],
        markup,
    )
    # All five viewers use the same renderer. Store its payload once.
    markup = markup.replace('data-viewer-script="assets/pcb-renderer.js"', 'data-viewer-script="#offline-renderer"')
    markup = ASSET.sub(lambda match: f'{match[1]}="{asset_data_url(match[2])}"', markup)
    # Collect each page's resources once in declaration order.
    styles = dict.fromkeys(name for page in pages.values() for name in STYLE_TAG.findall(page))
    script_paths = dict.fromkeys(name for page in pages.values() for name in SCRIPT_TAG.findall(page)
                                  if not name.startswith("legacy-"))
    stylesheet = re.sub(r'url\("(assets/[^"]+)"\)',
                        lambda match: f'url("{asset_data_url(match[1])}")', "\n".join(map(read, styles)))
    markup = markup.replace('<link rel="stylesheet" href="styles.css">', f"<style>\n{stylesheet}</style>")
    notices = sorted((SITE / "assets/fonts").glob("*.txt"))
    notices += [SITE / "assets/Three-LICENSE.txt", SITE / "assets/KiCad-Model-LICENSE.md"]
    notices += sorted((SITE / "assets/models").glob("*-LICENSE"))
    license_text = "\n\n".join(path.read_text(encoding="utf-8") for path in notices).replace("-->", "--&gt;")
    markup = markup.replace("</head>", f"<!-- Bundled assets license notices\n{license_text}\n-->\n</head>")
    blocks = [read(path) for path in script_paths] + [ROUTER]
    if any(re.search(r"</script", block, re.IGNORECASE) for block in blocks):
        raise ValueError("A script contains an HTML end tag and cannot be inlined")
    scripts = "".join(f"<script>\n{block}\n</script>\n" for block in blocks)
    renderer = f'<template id="offline-renderer">{asset_data_url("assets/pcb-renderer.js")}</template>\n'
    return markup.replace("</body>", renderer + scripts + "</body>")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Path to write the offline edition")
    args = parser.parse_args()
    args.output.write_text(create_preview(), encoding="utf-8")
