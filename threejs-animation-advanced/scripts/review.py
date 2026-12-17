"""Capture per-shot evidence and compare repeated seeks with the supplied local renderer."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import struct
import sys
from urllib.parse import urlencode

KIT = Path(__file__).resolve().parents[1] / "assets" / "kit"


def schedule(frames, cuts, events, radius):
    if frames < 1 or radius < 0:
        raise ValueError("Use a positive frame count and a nonnegative radius")
    if cuts != sorted(set(cuts)) or any(c <= 0 or c >= frames for c in cuts):
        raise ValueError("Cuts are strictly increasing interior shot starts")
    if any(f < 0 or f >= frames for f in events):
        raise ValueError("An event falls outside the output")
    edges = [0, *cuts, frames]
    shots = list(zip(edges, edges[1:]))
    selected = {f for a, b in shots for f in (a, (a+b-1)//2, b-1)}
    for f in cuts + events:
        selected.update(range(max(0, f-radius), min(frames, f+radius+1)))
    return shots, sorted(selected)


def parse_indices(value):
    return [int(f) for f in value.split(",")] if value else []


def inspect(page, renderer, options, samples, target):
    def capture(f):
        png, = renderer.capture(page, [f], "renderFrame", options.canvas_id)
        if png[:8] != b"\x89PNG\r\n\x1a\n" or struct.unpack(">II", png[16:24]) != (options.width, options.height):
            raise RuntimeError(f"Canvas output has unexpected format or size at frame {f}")
        return png

    hashes = {}
    for frame in samples:
        image = capture(frame)
        (target / f"frame-{frame:06}.png").write_bytes(image)
        hashes[frame] = sha256(image).hexdigest()
    changed = []
    # Force a different request before the reverse pass, including the final frame.
    if len(samples) > 1:
        capture(samples[0])
    for frame in reversed(samples):
        image = capture(frame)
        if sha256(image).hexdigest() != hashes[frame]:
            changed.append(frame)
            (target / f"repeat-{frame:06}.png").write_bytes(image)
    return hashes, changed


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, required=True)
    ap.add_argument("--name", default="shot-review")
    for key in ("width", "height", "fps", "frames"):
        ap.add_argument("--"+key, required=True, type=int)
    ap.add_argument("--cuts", type=parse_indices, default=[])
    ap.add_argument("--events", type=parse_indices, default=[])
    ap.add_argument("--radius", type=int, default=1)
    ap.add_argument("--quality", choices=("preview", "high", "ultra"), default="high")
    ap.add_argument("--scene", default="")
    ap.add_argument("--canvas-id", default="output")
    ap.add_argument("--software", action="store_true")
    ap.add_argument("--plan", action="store_true", help="Print the frame plan without browser or file writes")
    opts = ap.parse_args()
    if min(opts.width, opts.height, opts.fps) < 1 or not re.fullmatch(r"[A-Za-z0-9_-]+", opts.name):
        ap.error("Use positive dimensions and fps and a simple name with letters, digits, - or _")
    try:
        shots, samples = schedule(opts.frames, opts.cuts, opts.events, opts.radius)
    except ValueError as exc:
        ap.error(str(exc))
    report = dict(shots=shots, frames=samples, events=opts.events, fps=opts.fps,
                  size=[opts.width, opts.height], quality=opts.quality, scene=opts.scene)
    if opts.plan:
        print(json.dumps(report))
        return
    root = opts.root.resolve()
    if not (root / "index.html").is_file():
        ap.error("The project root needs an index.html")
    target = (root / "preview" / opts.name).resolve()
    if not target.is_relative_to(root) or target.exists():
        ap.error("Choose a fresh review name under the project preview directory")
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(KIT))
    import render
    query = urlencode(dict(width=opts.width, height=opts.height, fps=opts.fps, frames=opts.frames,
                           quality=opts.quality, scene=opts.scene))
    flags = ["--enable-webgl"]
    if opts.software:
        flags += ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    errors = []
    with render.sync_playwright() as pw:
        with pw.chromium.launch(executable_path=render.browser_path(), args=flags) as browser:
            page = browser.new_page(viewport={"width": opts.width, "height": opts.height})
            page.set_default_timeout(90000)
            page.route("**/*", render.make_router(root))
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.goto(f"{render.ORIGIN}/?capture&{query}")
            if errors:
                raise RuntimeError("\n".join(errors))
            page.wait_for_function("typeof window.renderFrame === 'function'")
            report["renderer"] = page.evaluate("""id => {
                const c = document.getElementById(id) || document.querySelector('canvas');
                const gl = c && c.getContext('webgl2');
                if (!gl) throw Error("Expected a WebGL2 output canvas");
                const ext = gl.getExtension('WEBGL_debug_renderer_info');
                return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
            }""", opts.canvas_id)
            if not opts.software and re.search("swiftshader|llvmpipe|software|basic render", report["renderer"], re.I):
                raise RuntimeError("Software renderer detected. Request --software explicitly for a software preview.")
            target.mkdir(parents=True)
            hashes, changed = inspect(page, render, opts, samples, target)
            report.update(png_sha256=hashes, changed_after_seek=changed, browser_errors=errors,
                          visual_inspection="pending")
            (target / "review.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
            print(f"{len(samples)} samples captured in {target}. Inspect the PNGs and motion separately.")
            if changed or errors:
                raise SystemExit(f"Investigate repeated frames {changed} or browser errors {errors}")


if __name__ == "__main__":
    main()
