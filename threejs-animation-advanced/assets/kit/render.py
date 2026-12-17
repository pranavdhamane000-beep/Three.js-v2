"""Render Three.js scenes with Chrome/Playwright and encode verified BT.709 H.264 MP4s via FFmpeg."""
import argparse
from base64 import b64decode
import json
import os
from pathlib import Path
import shutil
import subprocess
from time import perf_counter
from urllib.parse import unquote, urlparse

from playwright.sync_api import sync_playwright

ORIGIN = "http://threejs-kit-preview.local"
MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css"}


def browser_path():
    choices = [os.environ.get("CHROME_PATH"), shutil.which("google-chrome"), shutil.which("chromium")]
    if os.name == "nt":
        choices.extend([
            Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "Google/Chrome/Application/chrome.exe",
            Path(os.environ.get("ProgramFiles(x86)", "C:/Program Files (x86)")) / "Microsoft/Edge/Application/msedge.exe",
        ])
    return next((str(path) for path in choices if path and Path(path).is_file()), None)


def make_router(root: Path):
    def route_local(route):
        url = urlparse(route.request.url)
        file = (root / (unquote(url.path).lstrip("/") or "index.html")).resolve()
        if url.netloc != urlparse(ORIGIN).netloc or not file.is_relative_to(root) or not file.is_file():
            return route.fulfill(status=404, body="")
        return route.fulfill(path=file, content_type=MIME.get(file.suffix, "application/octet-stream"))
    return route_local


def capture(page, frames, render_fn, canvas_id, fmt="png"):
    data = page.evaluate(
        """({indices, renderFn, canvasId, fmt}) => {
            const fn = window[renderFn];
            const canvas = document.getElementById(canvasId) || document.querySelector('canvas');
            return indices.map(index => {
                fn(index);
                return canvas.toDataURL('image/' + fmt, 0.97).split(',')[1];
            });
        }""",
        {"indices": frames, "renderFn": render_fn, "canvasId": canvas_id, "fmt": fmt},
    )
    return [b64decode(item) for item in data]


def review(page, root: Path, name: str, total_frames: int, render_fn: str, canvas_id: str, sample_frames=None):
    preview = root / "preview"
    preview.mkdir(exist_ok=True)
    if not sample_frames:
        last = max(0, total_frames - 1)
        sample_frames = sorted(set([0, round(last * 0.25), round(last * 0.5), round(last * 0.75), last]))
    for index in sample_frames:
        image = capture(page, [index], render_fn, canvas_id)[0]
        (preview / f"{name}-{index:04}.png").write_bytes(image)
        print(f"{name} review frame {index}", flush=True)
    if total_frames > 2:
        mid = total_frames // 3
        repeat = capture(page, [mid, total_frames - 1, mid], render_fn, canvas_id)
        if repeat[0] != repeat[2]:
            raise RuntimeError(f"{name} frame {mid} changed after seeking away and back")


def encode(page, root: Path, name: str, width: int, height: int, fps: int, total_frames: int,
           render_fn: str, canvas_id: str, ffmpeg: str, ffprobe: str, audio: Path | None):
    destination = root / "clips"
    destination.mkdir(exist_ok=True)
    temporary = destination / f"{name}.pending.mp4"
    final = destination / f"{name}.mp4"

    args = [
        ffmpeg, "-hide_banner", "-loglevel", "warning", "-y",
        "-f", "image2pipe", "-vcodec", "png", "-framerate", str(fps), "-i", "pipe:0",
    ]
    if audio:
        args.extend(["-i", str(audio), "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "192k", "-shortest"])
    else:
        args.append("-an")

    args.extend([
        "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
        "-c:v", "libx264", "-preset", "fast", "-crf", "14",
        "-color_primaries", "bt709", "-colorspace", "bt709", "-color_trc", "bt709", "-color_range", "tv",
        "-movflags", "+faststart", str(temporary),
    ])

    start = perf_counter()
    with subprocess.Popen(args, stdin=subprocess.PIPE) as ff:
        try:
            for index in range(0, total_frames, 3):
                indices = list(range(index, min(index + 3, total_frames)))
                for image in capture(page, indices, render_fn, canvas_id):
                    ff.stdin.write(image)
                if indices[-1] == total_frames - 1 or index % 45 == 0:
                    print(f"{name} {indices[-1] + 1}/{total_frames} ({perf_counter() - start:.1f}s)", flush=True)
            ff.stdin.close()
            if ff.wait() != 0:
                raise RuntimeError(f"FFmpeg failed on {name}")
        except BaseException:
            if ff.poll() is None:
                ff.kill()
            raise

    report = json.loads(subprocess.check_output([
        ffprobe, "-v", "error", "-select_streams", "v:0", "-count_frames",
        "-show_entries", "stream=width,height,avg_frame_rate,nb_read_frames,duration,pix_fmt",
        "-of", "json", str(temporary),
    ], text=True))["streams"][0]
    expected_rate = f"{fps}/1"
    if (report["width"], report["height"], report["avg_frame_rate"], int(report["nb_read_frames"]), report["pix_fmt"]) != (
        width, height, expected_rate, total_frames, "yuv420p"
    ):
        raise RuntimeError(f"Export validation failed: {report}")
    temporary.replace(final)
    print(f"Verified {final.name}: {report}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("review", "video"))
    parser.add_argument("--root", type=Path, default=Path.cwd(), help="Project directory containing index.html")
    parser.add_argument("--name", default="output", help="Output clip/preview base name")
    parser.add_argument("--scene", default="", help="Optional ?scene= query parameter")
    parser.add_argument("--width", type=int, default=1080)
    parser.add_argument("--height", type=int, default=1920)
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--frames", type=int, default=150)
    parser.add_argument("--quality", choices=("preview", "high", "ultra"), default="high")
    parser.add_argument("--audio", type=Path, default=None, help="Optional audio file to mux into the video")
    parser.add_argument("--render-fn", default="renderFrame", help="Global JS function window[renderFn](frame)")
    parser.add_argument("--canvas-id", default="output", help="Canvas element ID")
    parser.add_argument("--software", action="store_true")
    parser.add_argument("--headed", action="store_true")
    options = parser.parse_args()

    root = options.root.resolve()
    ffmpeg = shutil.which("ffmpeg")
    ffprobe = shutil.which("ffprobe")
    if options.mode == "video" and (not ffmpeg or not ffprobe):
        parser.error("FFmpeg and ffprobe are required for verified MP4 export")
    if options.audio and not options.audio.is_file():
        parser.error(f"Audio file not found: {options.audio}")

    flags = ["--enable-webgl", "--ignore-gpu-blocklist"]
    if options.software:
        flags.extend(["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    else:
        flags.extend(["--enable-gpu", "--force-high-performance-gpu"])

    query = f"?capture&width={options.width}&height={options.height}&fps={options.fps}&frames={options.frames}&quality={options.quality}"
    if options.scene:
        query += f"&scene={options.scene}"

    with sync_playwright() as pw:
        with pw.chromium.launch(executable_path=browser_path(), args=flags, headless=not options.headed, timeout=60_000) as browser:
            errors = []
            page = browser.new_page(viewport={"width": options.width, "height": options.height})
            page.set_default_timeout(90_000)
            page.route("**/*", make_router(root))
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" and "404" not in msg.text else None)
            try:
                page.goto(f"{ORIGIN}/{query}", wait_until="load", timeout=90_000)
                if errors:
                    raise RuntimeError("\n".join(errors))
                page.wait_for_function(f"typeof window['{options.render_fn}'] === 'function'")
                if not options.software:
                    gpu = page.evaluate("""() => {
                        const c = document.querySelector('canvas');
                        const gl = c && (c.getContext('webgl2') || c.getContext('webgl'));
                        if (!gl) return '';
                        const ext = gl.getExtension('WEBGL_debug_renderer_info');
                        return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '';
                    }""")
                    if any(tag in gpu.lower() for tag in ("swiftshader", "llvmpipe", "software", "basic render")):
                        raise RuntimeError(f"Software GPU detected ({gpu}). Enable hardware acceleration or pass --software.")
                if options.mode == "review":
                    review(page, root, options.name, options.frames, options.render_fn, options.canvas_id)
                else:
                    encode(page, root, options.name, options.width, options.height, options.fps,
                           options.frames, options.render_fn, options.canvas_id, ffmpeg, ffprobe, options.audio)
                if errors:
                    raise RuntimeError("\n".join(errors))
            finally:
                page.close()


if __name__ == "__main__":
    main()
