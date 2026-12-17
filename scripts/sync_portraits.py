#!/usr/bin/env python3
"""Scan assets/generals and assets/skills and auto-map matching PNG/WebP portraits into JSON."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GEN_JSON = ROOT / "data" / "generals.json"
SKL_JSON = ROOT / "data" / "skills.json"

def find_asset(folder: Path, name: str):
    for ext in (".png", ".webp", ".jpg", ".jpeg"):
        cand = folder / f"{name}{ext}"
        if cand.exists():
            return f"assets/{folder.name}/{cand.name}"
    return None

def main():
    g_data = json.loads(GEN_JSON.read_text(encoding="utf-8"))
    g_hits = 0
    for g in g_data["generals"]:
        asset = find_asset(ROOT / "assets" / "generals", g["name"])
        g["portrait"] = asset
        if asset:
            g_hits += 1
    GEN_JSON.write_text(json.dumps(g_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    s_data = json.loads(SKL_JSON.read_text(encoding="utf-8"))
    s_hits = 0
    for s in s_data["skills"]:
        asset = find_asset(ROOT / "assets" / "skills", s["name"])
        s["icon"] = asset
        if asset:
            s_hits += 1
    SKL_JSON.write_text(json.dumps(s_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Synced portraits: {g_hits}/{len(g_data['generals'])} generals, {s_hits}/{len(s_data['skills'])} skills.")

if __name__ == "__main__":
    main()
