"""Builds the plugin icons in assets/plugin/.

- Logo.png: the UI Labs logo with its hue shifted, so the fork is easy to tell apart.
- Stories, Controls, Preview, Stop: toolbar icons made from Google Material icons (assets/material/),
  filled with the colors of the shifted logo.

Run this after changing the design, then `npm run icons:sync` to upload the result.
Requires Pillow (`pip install pillow`).
"""

from pathlib import Path
import xml.etree.ElementTree as ET

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MATERIAL = ROOT / "assets" / "material"
OUTPUT = ROOT / "assets" / "plugin"
UPSTREAM_LOGO = ROOT / "docs" / "public" / "home" / "pluginlogo.png"

# Degrees added to the hue of every pixel of the UI Labs logo (yellow/pink becomes violet/aqua)
HUE_SHIFT = 210

# The frame of the shifted logo goes from violet to aqua. The aqua is a bit deeper here so the
# toolbar icons keep their contrast on Studio's light theme.
BRAND = ("#8f4dfa", "#3fd9c2")
STOP = ("#ff5c7a", "#ff9a5c")

# toolbar icon -> (Material icon, gradient)
TOOLBAR_ICONS = {
	"Stories": ("account_tree", BRAND),
	"Controls": ("tune", BRAND),
	"Preview": ("preview", BRAND),
	"Stop": ("stop_circle", STOP),
}

SVG = "{http://www.w3.org/2000/svg}"


def build_logo() -> None:
	source = Image.open(UPSTREAM_LOGO).convert("RGBA")
	hue, saturation, value = source.convert("RGB").convert("HSV").split()
	hue = hue.point(lambda h: (h + round(HUE_SHIFT / 360 * 256)) % 256)

	logo = Image.merge("HSV", (hue, saturation, value)).convert("RGB")
	logo.putalpha(source.getchannel("A"))
	logo.save(OUTPUT / "Logo.png", optimize=True)


def material_paths(name: str) -> str:
	root = ET.parse(MATERIAL / f"{name}.svg").getroot()
	paths = [path.attrib["d"] for path in root.iter(f"{SVG}path") if path.get("fill") != "none"]
	assert paths, f"{name}.svg has no visible paths"
	return "".join(f'<path d="{d}"/>' for d in paths)


def build_toolbar_icon(name: str, material: str, gradient: tuple[str, str]) -> None:
	# Rendered at 128px, Studio scales it down for the toolbar
	start, stop = gradient
	svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 24 24">
  <title>Everything Labs {name}: Material {material}</title>
  <defs>
    <linearGradient id="fill" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22">
      <stop offset="0" stop-color="{start}"/>
      <stop offset="1" stop-color="{stop}"/>
    </linearGradient>
  </defs>
  <g fill="url(#fill)">{material_paths(material)}</g>
</svg>
"""
	(OUTPUT / f"{name}.svg").write_text(svg, encoding="utf-8", newline="\n")


if __name__ == "__main__":
	OUTPUT.mkdir(parents=True, exist_ok=True)
	build_logo()
	for icon_name, (material_name, colors) in TOOLBAR_ICONS.items():
		build_toolbar_icon(icon_name, material_name, colors)
	print(f"Built {len(TOOLBAR_ICONS) + 1} icons in {OUTPUT.relative_to(ROOT)}")
