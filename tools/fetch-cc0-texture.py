#!/usr/bin/env python3
"""Search and download seamless CC0 PBR textures from Poly Haven or ambientCG.

Converts downloaded diffuse and roughness (and optional normal) maps into
seamless WebP tiles under tools/texture-sources/ matching tools/build-art.py:
  <name>_diffuse.webp
  <name>_rough.webp
  (<name>_normal.webp if --include-normal is set)

Both Poly Haven and ambientCG provide public, keyless CC0 1.0 APIs.

Examples:
  python3 tools/fetch-cc0-texture.py --source polyhaven --search terracotta
  python3 tools/fetch-cc0-texture.py --source polyhaven --id terracotta_wall_01 --size 512
  python3 tools/fetch-cc0-texture.py --source ambientcg --search moss
  python3 tools/fetch-cc0-texture.py --source ambientcg --id Moss003 --name moss_stone --size 512
"""
from __future__ import annotations

import argparse
import io
import json
import sys
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TEX_DIR = ROOT / "tools" / "texture-sources"
USER_AGENT = "Lanternfolk-AssetPipeline/1.0 (+https://github.com/Anton037/Lanternfolk)"


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def save_webp(raw: bytes, out_path: Path, size: int, grayscale: bool = False) -> None:
    im = Image.open(io.BytesIO(raw))
    im = im.convert("L" if grayscale else "RGB")
    if im.size != (size, size):
        im = im.resize((size, size), Image.Resampling.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    im.save(out_path, format="WEBP", quality=90, method=6)


def search_polyhaven(query: str, limit: int) -> None:
    assets = fetch_json("https://api.polyhaven.com/assets?t=textures")
    q = query.lower().strip()
    matches = []
    for asset_id, meta in assets.items():
        haystack = " ".join(
            [asset_id, meta.get("name", ""), *meta.get("categories", []), *meta.get("tags", [])]
        ).lower()
        if q in haystack:
            matches.append((asset_id, meta.get("name", asset_id), meta.get("categories", [])))
    matches.sort(key=lambda item: item[0])
    if not matches:
        print(f"No Poly Haven textures matched '{query}'.")
        return
    print(f"Poly Haven matches ({len(matches)} total, showing up to {limit}):")
    for asset_id, name, cats in matches[:limit]:
        cat_str = ", ".join(cats[:3])
        print(f"  {asset_id:<32} {name} [{cat_str}]")


def _pick_polyhaven_map(files: dict, keys: tuple[str, ...]) -> str | None:
    for key in keys:
        entry = files.get(key)
        if not isinstance(entry, dict):
            continue
        for res in ("1k", "2k", "4k"):
            res_entry = entry.get(res)
            if not isinstance(res_entry, dict):
                continue
            for fmt in ("png", "jpg", "webp"):
                fmt_entry = res_entry.get(fmt)
                if isinstance(fmt_entry, dict) and fmt_entry.get("url"):
                    return fmt_entry["url"]
    return None


def download_polyhaven(asset_id: str, out_name: str, size: int, include_normal: bool) -> None:
    files = fetch_json(f"https://api.polyhaven.com/files/{urllib.parse.quote(asset_id)}")
    diff_url = _pick_polyhaven_map(files, ("Diffuse", "diff", "albedo"))
    rough_url = _pick_polyhaven_map(files, ("Rough", "rough", "Roughness"))
    norm_url = _pick_polyhaven_map(files, ("nor_gl", "Nor_GL", "Normal")) if include_normal else None

    if not diff_url:
        raise SystemExit(f"Could not find diffuse map for Poly Haven asset '{asset_id}'.")

    diff_path = TEX_DIR / f"{out_name}_diffuse.webp"
    save_webp(fetch_bytes(diff_url), diff_path, size, grayscale=False)
    print(f"Saved {diff_path.relative_to(ROOT)}")

    if rough_url:
        rough_path = TEX_DIR / f"{out_name}_rough.webp"
        save_webp(fetch_bytes(rough_url), rough_path, size, grayscale=True)
        print(f"Saved {rough_path.relative_to(ROOT)}")
    else:
        print("Warning: no roughness map found for this asset.")

    if norm_url:
        norm_path = TEX_DIR / f"{out_name}_normal.webp"
        save_webp(fetch_bytes(norm_url), norm_path, size, grayscale=False)
        print(f"Saved {norm_path.relative_to(ROOT)}")

    print(
        f"\nCC0 credit reminder (public/THIRD-PARTY-NOTICES.txt):\n"
        f"  Poly Haven texture '{asset_id}' (https://polyhaven.com/a/{asset_id}) — CC0 1.0 Universal"
    )


def search_ambientcg(query: str, limit: int) -> None:
    params = urllib.parse.urlencode({"q": query, "type": "Material", "limit": str(limit), "include": "tagData"})
    data = fetch_json(f"https://ambientcg.com/api/v2/full_json?{params}")
    found = data.get("foundAssets", [])
    if not found:
        print(f"No ambientCG materials matched '{query}'.")
        return
    print(f"ambientCG matches (showing {len(found)}):")
    for item in found:
        asset_id = item.get("assetId", "")
        display = item.get("displayName", asset_id)
        tags = ", ".join(item.get("tags", [])[:4])
        print(f"  {asset_id:<24} {display} [{tags}]")


def download_ambientcg(asset_id: str, out_name: str, size: int, include_normal: bool) -> None:
    params = urllib.parse.urlencode({"id": asset_id, "include": "downloadData"})
    data = fetch_json(f"https://ambientcg.com/api/v2/full_json?{params}")
    found = data.get("foundAssets", [])
    if not found:
        raise SystemExit(f"ambientCG asset '{asset_id}' not found.")

    dl_folders = found[0].get("downloadFolders", {})
    default_dl = dl_folders.get("default", {}).get("downloadFiletypeCategories", {}).get("zip", {}).get("downloads", [])
    zip_url = None
    for preferred in ("1K-PNG", "1K-JPG", "2K-PNG", "2K-JPG"):
        for dl in default_dl:
            if dl.get("attribute") == preferred and dl.get("downloadLink"):
                zip_url = dl["downloadLink"]
                break
        if zip_url:
            break
    if not zip_url and default_dl:
        zip_url = default_dl[0].get("downloadLink")
    if not zip_url:
        raise SystemExit(f"No downloadable ZIP found for ambientCG asset '{asset_id}'.")

    raw_zip = fetch_bytes(zip_url)
    with zipfile.ZipFile(io.BytesIO(raw_zip)) as zf:
        names = zf.namelist()
        diff_member = next((n for n in names if "_Color." in n), None)
        rough_member = next((n for n in names if "_Roughness." in n), None)
        norm_member = next((n for n in names if "_NormalGL." in n), None) if include_normal else None

        if not diff_member:
            raise SystemExit(f"No _Color map found inside ZIP for '{asset_id}'. Files: {names}")

        diff_path = TEX_DIR / f"{out_name}_diffuse.webp"
        save_webp(zf.read(diff_member), diff_path, size, grayscale=False)
        print(f"Saved {diff_path.relative_to(ROOT)}")

        if rough_member:
            rough_path = TEX_DIR / f"{out_name}_rough.webp"
            save_webp(zf.read(rough_member), rough_path, size, grayscale=True)
            print(f"Saved {rough_path.relative_to(ROOT)}")
        else:
            print("Warning: no _Roughness map found in ZIP.")

        if norm_member:
            norm_path = TEX_DIR / f"{out_name}_normal.webp"
            save_webp(zf.read(norm_member), norm_path, size, grayscale=False)
            print(f"Saved {norm_path.relative_to(ROOT)}")

    print(
        f"\nCC0 credit reminder (public/THIRD-PARTY-NOTICES.txt):\n"
        f"  ambientCG material '{asset_id}' (https://ambientcg.com/view?id={asset_id}) — CC0 1.0 Universal"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Search and fetch CC0 PBR textures for Lanternfolk.")
    parser.add_argument("--source", choices=("polyhaven", "ambientcg"), required=True)
    parser.add_argument("--search", help="Search query to list available CC0 textures")
    parser.add_argument("--id", dest="asset_id", help="Exact asset ID to download")
    parser.add_argument("--name", help="Output base name in tools/texture-sources/ (defaults to asset ID)")
    parser.add_argument("--size", type=int, default=512, help="Square WebP tile size in pixels (default: 512)")
    parser.add_argument("--limit", type=int, default=20, help="Max search results (default: 20)")
    parser.add_argument("--include-normal", action="store_true", help="Also save <name>_normal.webp if available")
    args = parser.parse_args()

    if not args.search and not args.asset_id:
        parser.error("Provide either --search <query> or --id <asset_id>.")

    if args.search:
        if args.source == "polyhaven":
            search_polyhaven(args.search, args.limit)
        else:
            search_ambientcg(args.search, args.limit)
        return

    out_name = (args.name or args.asset_id).lower().replace("-", "_").replace(" ", "_")
    if args.source == "polyhaven":
        download_polyhaven(args.asset_id, out_name, args.size, args.include_normal)
    else:
        download_ambientcg(args.asset_id, out_name, args.size, args.include_normal)


if __name__ == "__main__":
    main()
