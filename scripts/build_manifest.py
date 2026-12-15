from pathlib import Path
import json

root = Path(__file__).resolve().parents[1]
files = sorted(
    p.relative_to(root).as_posix()
    for p in (root / "daily").rglob("*.md")
    if p.name.lower() != "index.md"
)
(root / "daily" / "manifest.json").write_text(
    json.dumps({"files": files}, ensure_ascii=False, indent=2) + "\n",
    encoding="utf-8"
)
print(f"Indexed {len(files)} daily Markdown files.")
