<div align="center">

<picture>
<source media="(prefers-color-scheme: dark)" srcset="opennodes/readme/banner-dark.png">
<img src="opennodes/readme/banner-light.png" alt="OpenNodes UI">
</picture>

# OpenNodes UI frontend

**The interface of [OpenNodes UI](https://github.com/WASasquatch/OpenNodesUI), a local, account-free fork of ComfyUI.**<br>
ComfyUI's frontend with sign-in, accounts, billing, telemetry, cloud and partner features removed

![Licence](https://img.shields.io/badge/Licence-GPL--3.0-lightgrey) ![Status](https://img.shields.io/badge/Status-In_development-lightgrey) [![Discord](https://img.shields.io/badge/Discord-Open_Nodes-lightgrey?logo=discord&logoColor=white)](https://discord.gg/y7FRDaNNun)

<sub>A modified version of the ComfyUI frontend, not affiliated with Comfy Org. See [NOTICE.md](NOTICE.md). It ships inside each [OpenNodes UI release](https://github.com/WASasquatch/OpenNodesUI/releases/latest).</sub>

</div>

---

## Build

Node 26.8.2 or later, below 27, and pnpm 11.3 or later.

```
pnpm install
pnpm build:dist
```

The build lands in `dist/`. Serve it from an OpenNodes UI server:

```
python main.py --front-end-root <path to dist>
```

`pnpm build` runs the type check first, then the same build.

## Documentation

- [opennodes/README.md](opennodes/README.md): how this fork is made from ComfyUI's frontend and how to update it
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) and `docs/`: the developer notes and architecture decisions, kept from ComfyUI's frontend where they still hold

## Licence

GNU General Public License v3.0 only. See [LICENSE](LICENSE), [NOTICE.md](NOTICE.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
