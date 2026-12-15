from pathlib import Path
import json
import re
import sys
from datetime import datetime

root = Path(__file__).resolve().parents[1]
date_name = re.compile(r"^(\d{4}-\d{2}-\d{2})\.md$")
files = []
warnings = []

for p in sorted((root / "daily").rglob("*.md")):
    if p.name.lower() == "index.md":
        continue
    rel = p.relative_to(root).as_posix()
    files.append(rel)
    m = date_name.match(p.name)
    if not m:
        warnings.append(f"Warning: {rel} does not match YYYY-MM-DD.md filename format.")
        continue
    try:
        datetime.strptime(m.group(1), "%Y-%m-%d")
        year, month = m.group(1).split("-")[:2]
        if p.parent.name != month or p.parent.parent.name != year:
            warnings.append(f"Warning: {rel} is not under daily/{year}/{month}/.")
    except ValueError:
        warnings.append(f"Warning: {rel} has an invalid calendar date.")

(root / "daily" / "manifest.json").write_text(
    json.dumps({"files": files}, ensure_ascii=False, indent=2) + "\n",
    encoding="utf-8",
)

print(f"Indexed {len(files)} daily Markdown files.")
for warning in warnings:
    print(warning, file=sys.stderr)
if warnings:
    sys.exit(1)
