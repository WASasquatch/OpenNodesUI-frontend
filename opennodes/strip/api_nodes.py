import json
import os
import subprocess
import sys
from pathlib import Path

if not os.environ.get("BACKEND_DIR"):
    sys.exit("set BACKEND_DIR to a ComfyUI checkout")
BACKEND = Path(os.environ["BACKEND_DIR"])
FRONTEND = Path(os.environ.get("FRONTEND_DIR") or Path(__file__).resolve().parents[2])
OUT = FRONTEND / "opennodes/strip/api-nodes.txt"


def upstream_api_text(ref, *paths):
    names = subprocess.run(
        ["git", "ls-tree", "-r", "--name-only", ref, "--", *paths],
        cwd=BACKEND, capture_output=True, text=True, check=True,
    ).stdout.split()
    return "\n".join(
        subprocess.run(["git", "show", f"{ref}:{name}"], cwd=BACKEND, capture_output=True, text=True).stdout
        for name in names if name.endswith(".py")
    )


def main():
    ref = sys.argv[1] if len(sys.argv) > 1 else "HEAD"
    text = upstream_api_text(ref, "comfy_api_nodes")
    core = upstream_api_text(ref, "nodes.py", "comfy_extras")
    defs = json.loads(subprocess.run(
        ["git", "show", "HEAD:src/locales/en/nodeDefs.json"],
        cwd=FRONTEND, capture_output=True, text=True, check=True,
    ).stdout)
    import re
    found = sorted(
        key for key in defs
        if re.search(rf"\b{re.escape(key)}\b", text) and not re.search(rf"\b{re.escape(key)}\b", core)
    )
    OUT.write_text("\n".join(found) + "\n", encoding="utf-8")
    print(f"{len(found)} API node ids written to {OUT}")


main()
