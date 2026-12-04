import os
import re
import subprocess
from pathlib import Path

REPO = Path(os.environ.get("FRONTEND_DIR") or Path(__file__).resolve().parents[2])
MARK = (REPO / "opennodes/strip/brand/public/assets/images/comfy-logo-single.svg").read_text(encoding="utf-8")


def edit(rel, pairs):
    path = REPO / rel
    text = path.read_text(encoding="utf-8")
    for old, new in pairs:
        if isinstance(old, re.Pattern):
            if len(old.findall(text)) != 1:
                raise SystemExit(f"{rel}: expected one match for {old.pattern[:60]!r}, found {len(old.findall(text))}")
            text = old.sub(lambda _: new, text)
        else:
            if text.count(old) != 1:
                raise SystemExit(f"{rel}: expected one match for {old[:60]!r}, found {text.count(old)}")
            text = text.replace(old, new)
    path.write_text(text, encoding="utf-8", newline="\n")
    print("edited", rel)


mark = MARK.replace('id="opennodes-mark"', 'id="opennodes-splash"').replace("url(#opennodes-mark)", "url(#opennodes-splash)")
mark = "\n".join("      " + line for line in mark.strip().split("\n"))
HERE = Path(__file__).resolve().parent


def indented(name, spaces):
    lines = (HERE / name).read_text(encoding="utf-8").strip().split("\n")
    return "\n".join((" " * spaces + line) if line else line for line in lines)


edit("index.html", [
    (
        '    <link rel="manifest" href="manifest.json" crossorigin="use-credentials" />\n  </head>',
        '    <link rel="manifest" href="manifest.json" crossorigin="use-credentials" />\n'
        "    <style>\n" + indented("splash.css", 6) + "\n    </style>\n  </head>",
    ),
    (
        "    <script>\n      ;(function () {\n        var bg, fg\n",
        "    <script>\n      window.__OPENNODES__ = { product: 'OpenNodes UI' }\n      ;(function () {\n        var bg, fg\n",
    ),
    (
        "        if (el) {\n          el.style.background = bg\n          el.style.color = fg\n        }",
        "        if (el) {\n          el.style.background = bg\n          el.style.color = fg\n" + indented("splash.js", 10) + "\n        }",
    ),
    (re.compile(r'      <svg viewBox="0 0 879 284".*?</svg>', re.S), mark),
    ('aria-label="Loading ComfyUI"', 'aria-label="Loading OpenNodes UI"'),
    (
        '    <link rel="icon" type="image/x-icon" href="/assets/favicon.ico" />',
        '    <link rel="icon" type="image/svg+xml" href="/assets/opennodes/favicon.svg" />\n'
        '    <link rel="alternate icon" type="image/x-icon" href="/assets/opennodes/favicon.ico" />',
    ),
])
edit("src/composables/useProgressFavicon.ts", [
    (
        "const defaultFavicon = '/assets/images/favicon_progress_16x16/frame_9.png'",
        "const defaultFavicon = '/assets/opennodes/favicon.svg'",
    ),
    (
        "favicon.value = `/assets/images/favicon_progress_16x16/frame_${frame}.png`",
        "favicon.value = `/assets/opennodes/progress/frame_${frame}.png`",
    ),
])
edit("src/views/layouts/LayoutDefault.vue", [("useFavicon('/assets/favicon.ico')", "useFavicon('/assets/opennodes/favicon.ico')")])
edit("src/renderer/extensions/firstRunTour/nudge/FirstRunTourNudge.vue", [
    ("const NUDGE_IMAGE = '/assets/images/og-image.png'", "const NUDGE_IMAGE = '/assets/opennodes/og-image.png'"),
])
edit("vite.config.mts", [("tags: [{ tag: 'title', children: 'ComfyUI', injectTo: 'head' }]", "tags: [{ tag: 'title', children: 'OpenNodes UI', injectTo: 'head' }]")])
edit("src/composables/useBrowserTabTitle.ts", [
    ("const TITLE_SUFFIX = ' - ComfyUI'", "const TITLE_SUFFIX = ' - OpenNodes UI'"),
    ("const defaultTitle = document.title || 'ComfyUI'", "const defaultTitle = document.title || 'OpenNodes UI'"),
])
edit("src/config.ts", [("app_title: 'ComfyUI'", "app_title: 'OpenNodes UI'")])

files = [
    "index.html",
    "vite.config.mts",
    "src/composables/useBrowserTabTitle.ts",
    "src/config.ts",
    "src/composables/useProgressFavicon.ts",
    "src/views/layouts/LayoutDefault.vue",
    "src/renderer/extensions/firstRunTour/nudge/FirstRunTourNudge.vue",
]
diff = subprocess.run(["git", "diff", "--", *files], cwd=REPO, capture_output=True, text=True, check=True).stdout
target = REPO / "opennodes/strip/pieces/01-brand.patch"
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text(diff, encoding="utf-8", newline="\n")
print("piece", len(diff.split("\n")), "lines")
