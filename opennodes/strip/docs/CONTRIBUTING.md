# Contributing

The OpenNodes UI frontend is ComfyUI's frontend with a set of changes applied on top. Where a change belongs depends on what it touches.

| Change | Where it goes |
|---|---|
| The graph editor, a widget, a core extension | ComfyUI's frontend. OpenNodes UI keeps those files as upstream wrote them |
| Something OpenNodes UI removes, replaces or adds | This repository, in `opennodes/` |
| The server | The OpenNodes UI repository |
| The manager, the desktop, OM Nodes | Open Manager |

Rules for this repository:

- New code lives in `opennodes/`.
- A commercial module is removed by adding its path to `delete` in `opennodes/strip/manifest.json`. Kept files that import it are not edited; a generated stand-in takes its place.
- An edit to a kept file is kept as a patch in `opennodes/strip/pieces/`. Two pieces never touch the same file.
- A replaced file lives in `opennodes/strip/brand/` or `opennodes/strip/docs/`.
- After a change, apply, build and run `node opennodes/strip/check.mjs`.

[opennodes/README.md](opennodes/README.md) explains the strip and how to carry it onto a newer ComfyUI frontend.

Contributions are accepted under the GNU General Public License v3.0 only.
