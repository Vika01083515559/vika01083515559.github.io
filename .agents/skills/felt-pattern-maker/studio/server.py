#!/usr/bin/env python3
"""
Лёгкий локальный HTTP-сервер для визуального редактора CraftyNook Pattern Studio.
Запускается на стандартном http.server без сторонних веб-фреймворков.

Использование:
  python3 studio/server.py --port 8765 --open
"""

from __future__ import annotations

import argparse
import base64
import copy
import json
import mimetypes
import os
import sys
import threading
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import parse_qs, quote, unquote, urlparse

STUDIO_DIR = Path(__file__).resolve().parent
SKILL_DIR = STUDIO_DIR.parent
SCRIPTS_DIR = SKILL_DIR / "scripts"

if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from build_pattern_pdf import build_pattern  # noqa: E402
from common import (  # noqa: E402
    FELT_PRESETS,
    SKILL_VERSION,
    auto_layout_sheet,
    compute_bbox,
    compute_part_label_info,
    compute_placement_guides_on_parent,
    compute_tuck_segments,
    get_part_base_subpaths,
    get_part_sheet_placements,
    load_svg_subpaths_mm,
    make_default_project,
    subpaths_to_svg_d,
    transform_subpaths,
    validate_layout,
)
from trace_sheet import trace_image_to_project  # noqa: E402


def _detect_repo_root() -> Path:
    for parent in SKILL_DIR.parents:
        if (parent / ".git").exists():
            return parent
    return SKILL_DIR.parent


REPO_ROOT = _detect_repo_root()
DEFAULT_WORKSPACE = STUDIO_DIR / "_workspace"
STATE_LOCK = threading.Lock()


class StudioState:
    def __init__(self, workspace_dir: Path, initial_project_path: Optional[Path] = None) -> None:
        self.workspace_dir = workspace_dir.resolve()
        self.workspace_dir.mkdir(parents=True, exist_ok=True)
        (self.workspace_dir / "parts").mkdir(parents=True, exist_ok=True)
        (self.workspace_dir / "uploads").mkdir(parents=True, exist_ok=True)
        self.last_export_dir: Optional[Path] = None

        if initial_project_path and initial_project_path.is_file():
            self.project_dir = initial_project_path.parent.resolve()
            self.project_file = initial_project_path.resolve()
            self.project = json.loads(self.project_file.read_text(encoding="utf-8"))
        elif (self.workspace_dir / "project.json").is_file():
            self.project_dir = self.workspace_dir
            self.project_file = self.workspace_dir / "project.json"
            self.project = json.loads(self.project_file.read_text(encoding="utf-8"))
        else:
            self.project_dir = self.workspace_dir
            self.project_file = self.workspace_dir / "project.json"
            self.project = make_default_project()
            self.project["output"] = {
                "dir": "felt-sheep/patterns",
                "pdf_name": "felt-pattern-a4.pdf",
                "preview_name": "preview.png",
            }
            self.save_current_project(self.project)

    def save_current_project(self, project_data: Dict[str, Any]) -> Dict[str, Any]:
        clean = _strip_runtime_fields(project_data)
        self.project = clean
        self.project_file.parent.mkdir(parents=True, exist_ok=True)
        self.project_file.write_text(json.dumps(clean, ensure_ascii=False, indent=2), encoding="utf-8")
        return clean


def _strip_runtime_fields(project_data: Dict[str, Any]) -> Dict[str, Any]:
    clean = copy.deepcopy(project_data)
    clean.pop("_runtime", None)
    clean.pop("_project_dir", None)
    for p in clean.get("parts", []):
        p.pop("_geom", None)
    return clean


def _enrich_project(project_data: Dict[str, Any], base_dir: Path) -> Dict[str, Any]:
    """
    Добавляет геометрические данные для мгновенного точного отображения в SVG-холстах Studio
    (центрированные пути Безье, отрезки пунктира втачивания, проекции глаз/аппликации, подписи и валидацию).
    """
    out = _strip_runtime_fields(project_data)
    cache: Dict[str, Dict[str, Any]] = {}

    for part in out.get("parts", []):
        try:
            data = get_part_base_subpaths(out, part, base_dir=base_dir, cache=cache)
            sc = float(part.get("scale", 1.0))
            tuck = part.get("tuck_line") or {}
            guides = compute_placement_guides_on_parent(out, part, base_dir=base_dir, cache=cache)
            guide_ds = [subpaths_to_svg_d(g, precision=3) for g in guides]

            all_xf = []
            placements_geom = []
            first_tuck_segs: List[List[List[float]]] = []
            for idx_pl, pl in enumerate(get_part_sheet_placements(part)):
                fl = bool(pl["flip_x"])
                rot = float(pl["rotation_deg"])
                cx = float(pl["x_mm"])
                cy = float(pl["y_mm"])
                local_scaled = transform_subpaths(data["subpaths"], scale=sc, flip_x=fl)
                xf_subs = transform_subpaths(local_scaled, rotation_deg=rot, tx=cx, ty=cy)
                all_xf.extend(xf_subs)

                tuck_segs: List[List[List[float]]] = []
                if tuck.get("enabled"):
                    side = str(pl.get("tuck_side") or tuck.get("side") or "left")
                    segs = compute_tuck_segments(
                        local_scaled,
                        side,
                        float(tuck.get("offset_mm") or 6.0),
                    )
                    tuck_segs = [[[a[0], a[1]], [b[0], b[1]]] for a, b in segs]
                if idx_pl == 0:
                    first_tuck_segs = tuck_segs

                placements_geom.append({
                    "x_mm": cx,
                    "y_mm": cy,
                    "rotation_deg": rot,
                    "flip_x": fl,
                    "is_copy": bool(pl.get("is_copy", False)),
                    "tuck_segments_local": tuck_segs,
                })

            bbox_mm = compute_bbox(all_xf, steps_per_seg=12)
            lbl = compute_part_label_info(out, part, bbox_mm)

            part["_geom"] = {
                "d_centered": subpaths_to_svg_d(data["subpaths"], precision=3),
                "width_mm": data["width_mm"],
                "height_mm": data["height_mm"],
                "scaled_w_mm": round(data["width_mm"] * sc, 2),
                "scaled_h_mm": round(data["height_mm"] * sc, 2),
                "tuck_segments_local": first_tuck_segs,
                "placements": placements_geom,
                "guide_ds_local": guide_ds,
                "label_info": lbl,
            }
        except Exception as exc:
            part["_geom"] = {
                "d_centered": "",
                "width_mm": part.get("width_mm", 20.0),
                "height_mm": part.get("height_mm", 20.0),
                "error": str(exc),
            }

    validation = validate_layout(out, base_dir=base_dir, cache=cache)
    return {
        "project": out,
        "validation": validation,
    }


def _resolve_output_dir(raw_dir: str, fallback_dir: Path) -> Path:
    txt = (raw_dir or "").strip()
    if not txt:
        return fallback_dir
    p = Path(txt)
    if p.is_absolute():
        return p.resolve()
    return (REPO_ROOT / p).resolve()


class StudioHandler(BaseHTTPRequestHandler):
    server_version = f"CraftyNookPatternStudio/{SKILL_VERSION}"

    def log_message(self, format: str, *args: Any) -> None:
        # Компактный лог без лишнего шума
        sys.stderr.write(f"[Studio] {format % args}\n")

    def _send_json(self, payload: Any, status: int = 200) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _send_file(self, file_path: Path, content_type: Optional[str] = None) -> None:
        if not file_path.is_file():
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return
        data = file_path.read_bytes()
        ctype = content_type or mimetypes.guess_type(str(file_path))[0] or "application/octet-stream"
        if ctype.startswith("text/"):
            ctype = f"{ctype}; charset=utf-8"
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def _read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        if length > 40 * 1024 * 1024:
            raise ValueError("Слишком большой запрос (> 40 МБ).")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        state: StudioState = self.server.studio_state  # type: ignore[attr-defined]

        if path in ("/", "/index.html"):
            self._send_file(STUDIO_DIR / "index.html", "text/html")
            return

        if path == "/favicon.ico":
            self.send_response(HTTPStatus.NO_CONTENT)
            self.end_headers()
            return

        if path == "/api/info":
            self._send_json({
                "version": SKILL_VERSION,
                "repo_root": str(REPO_ROOT),
                "workspace_dir": str(state.workspace_dir),
                "project_dir": str(state.project_dir),
                "felt_presets": FELT_PRESETS,
            })
            return

        if path == "/api/project":
            with STATE_LOCK:
                enriched = _enrich_project(state.project, state.project_dir)
                enriched["project_dir"] = str(state.project_dir)
                enriched["trace_preview_exists"] = (state.project_dir / "trace_preview.png").is_file()
            self._send_json(enriched)
            return

        if path.startswith("/workspace/"):
            rel = unquote(path[len("/workspace/") :]).lstrip("/")
            with STATE_LOCK:
                target = (state.project_dir / rel).resolve()
                allowed = target.is_relative_to(state.project_dir) or target.is_relative_to(state.workspace_dir)
            if not allowed:
                self.send_error(HTTPStatus.FORBIDDEN, "Access denied")
                return
            self._send_file(target)
            return

        if path == "/api/file":
            qs = parse_qs(parsed.query)
            raw_p = (qs.get("path") or [""])[0]
            if not raw_p:
                self.send_error(HTTPStatus.BAD_REQUEST, "Missing path")
                return
            target = Path(raw_p).resolve()
            with STATE_LOCK:
                allowed = (
                    target.is_relative_to(REPO_ROOT)
                    or target.is_relative_to(state.workspace_dir)
                    or target.is_relative_to(state.project_dir)
                    or (state.last_export_dir is not None and target.is_relative_to(state.last_export_dir))
                )
            if not allowed:
                self.send_error(HTTPStatus.FORBIDDEN, "Path outside workspace/repo")
                return
            self._send_file(target)
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Endpoint not found")

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        state: StudioState = self.server.studio_state  # type: ignore[attr-defined]

        try:
            body = self._read_json_body()
        except Exception as exc:
            self._send_json({"error": f"Ошибка чтения JSON: {exc}"}, status=400)
            return

        try:
            if path == "/api/trace":
                b64 = body.get("image_base64") or ""
                if "," in b64:
                    b64 = b64.split(",", 1)[1]
                if not b64:
                    raise ValueError("Не передано изображение для трассировки.")
                filename = Path(body.get("filename") or "blueprint.png").name
                img_bytes = base64.b64decode(b64)
                main_width_mm = float(body.get("main_width_mm") or 100.0)
                smoothness = float(body.get("smoothness") or 1.0)
                title_ru = body.get("title_ru") or "Игрушка из фетра — выкройка"
                title_en = body.get("title_en") or "Felt Toy — Sewing Pattern"

                with STATE_LOCK:
                    state.project_dir = state.workspace_dir
                    state.project_file = state.workspace_dir / "project.json"
                    up_path = state.workspace_dir / "uploads" / filename
                    up_path.write_bytes(img_bytes)

                    prev_out = state.project.get("output") or {
                        "dir": "felt-sheep/patterns",
                        "pdf_name": "felt-pattern-a4.pdf",
                        "preview_name": "preview.png",
                    }
                    traced = trace_image_to_project(
                        image_path=up_path,
                        out_dir=state.workspace_dir,
                        main_width_mm=main_width_mm,
                        smoothness=smoothness,
                        title_ru=title_ru,
                        title_en=title_en,
                    )
                    proj = traced["project"]
                    proj["output"] = prev_out
                    state.save_current_project(proj)
                    enriched = _enrich_project(state.project, state.project_dir)
                    enriched["trace_preview_url"] = "/workspace/trace_preview.png?t=" + str(os.urandom(3).hex())
                self._send_json(enriched)
                return

            if path == "/api/import-svg":
                svg_text = body.get("svg_text") or ""
                filename = Path(body.get("filename") or "imported_part.svg").name
                if not svg_text.strip():
                    raise ValueError("Пустой SVG-файл.")
                with STATE_LOCK:
                    parts_list = state.project.get("parts", [])
                    next_num = max([int(p.get("number", 0)) for p in parts_list] + [0]) + 1
                    pid = f"part_{next_num:02d}"
                    safe_name = f"{pid}_{filename}" if not filename.startswith("part_") else filename
                    if not safe_name.lower().endswith(".svg"):
                        safe_name += ".svg"
                    rel_svg = f"parts/{safe_name}"
                    target_svg = state.project_dir / rel_svg
                    target_svg.parent.mkdir(parents=True, exist_ok=True)
                    target_svg.write_text(svg_text, encoding="utf-8")

                    parsed_svg = load_svg_subpaths_mm(target_svg)
                    preset = FELT_PRESETS[(next_num - 1) % len(FELT_PRESETS)]
                    new_part = {
                        "id": pid,
                        "number": next_num,
                        "svg_path": rel_svg,
                        "name_ru": f"Деталь {next_num}",
                        "name_en": f"Part {next_num}",
                        "qty": 1,
                        "qty_ru": "1 дет.",
                        "qty_en": "Cut 1",
                        "felt_color_ru": preset["name_ru"],
                        "felt_color_en": preset["name_en"],
                        "fill_hex": preset["hex"],
                        "scale": 1.0,
                        "flip_x": False,
                        "width_mm": parsed_svg["width_mm"],
                        "height_mm": parsed_svg["height_mm"],
                        "sheet": {"x_mm": 105.0, "y_mm": 115.0, "rotation_deg": 0.0},
                        "assembly": {
                            "x_mm": 105.0,
                            "y_mm": 145.0,
                            "rotation_deg": 0.0,
                            "z_index": 10 + next_num * 5,
                            "mirror_pair": False,
                            "visible": True,
                        },
                        "tuck_line": {
                            "enabled": False,
                            "offset_mm": 6,
                            "side": "left",
                            "label_ru": "6 мм в шов",
                            "label_en": "tuck 6 mm",
                        },
                        "placement_guide_on": None,
                    }
                    parts_list.append(new_part)
                    state.project["parts"] = parts_list
                    state.save_current_project(state.project)
                    enriched = _enrich_project(state.project, state.project_dir)
                self._send_json(enriched)
                return

            if path == "/api/save-project" or path == "/api/validate":
                incoming = body.get("project")
                if not isinstance(incoming, dict):
                    raise ValueError("Отсутствует объект project.")
                with STATE_LOCK:
                    state.save_current_project(incoming)
                    enriched = _enrich_project(state.project, state.project_dir)
                self._send_json(enriched)
                return

            if path == "/api/auto-layout":
                incoming = body.get("project")
                with STATE_LOCK:
                    if isinstance(incoming, dict):
                        state.save_current_project(incoming)
                    auto_layout_sheet(state.project, base_dir=state.project_dir)
                    state.save_current_project(state.project)
                    enriched = _enrich_project(state.project, state.project_dir)
                self._send_json(enriched)
                return

            if path == "/api/load-project":
                raw_path = (body.get("project_path") or "").strip()
                if raw_path:
                    p = Path(raw_path)
                    if not p.is_absolute():
                        p = (REPO_ROOT / p).resolve()
                    if not p.is_file():
                        raise FileNotFoundError(f"Файл не найден: {p}")
                    with STATE_LOCK:
                        state.project_dir = p.parent
                        state.project_file = p
                        state.project = json.loads(p.read_text(encoding="utf-8"))
                        enriched = _enrich_project(state.project, state.project_dir)
                        enriched["project_dir"] = str(state.project_dir)
                    self._send_json(enriched)
                    return
                raise ValueError("Укажите project_path для загрузки.")

            if path == "/api/export-pdf":
                incoming = body.get("project")
                with STATE_LOCK:
                    if isinstance(incoming, dict):
                        state.save_current_project(incoming)
                    out_cfg = state.project.get("output") or {}
                    out_dir_raw = body.get("out_dir") or out_cfg.get("dir") or "felt-sheep/patterns"
                    pdf_name = Path(body.get("pdf_name") or out_cfg.get("pdf_name") or "felt-pattern-a4.pdf").name
                    if not pdf_name.lower().endswith(".pdf"):
                        pdf_name += ".pdf"
                    out_dir = _resolve_output_dir(out_dir_raw, state.project_dir / "patterns")
                    state.last_export_dir = out_dir
                    out_pdf = out_dir / pdf_name
                    out_preview = out_dir / (out_cfg.get("preview_name") or "preview.png")

                    res = build_pattern(
                        project_path=state.project_file,
                        out_pdf=out_pdf,
                        out_preview=out_preview,
                        strict=False,
                    )
                    res["pdf_url"] = f"/api/file?path={quote(res['pdf_path'], safe='')}"
                    res["preview_url"] = f"/api/file?path={quote(res['preview_path'], safe='')}&t={os.urandom(3).hex()}"
                self._send_json(res)
                return

            self._send_json({"error": f"Неизвестный эндпоинт: {path}"}, status=404)
        except Exception as exc:
            self._send_json({"error": str(exc)}, status=400)


def main() -> int:
    parser = argparse.ArgumentParser(
        description=f"CraftyNook Pattern Studio {SKILL_VERSION} — локальный браузерный редактор выкроек"
    )
    parser.add_argument("--port", type=int, default=8765, help="Локальный порт (по умолчанию 8765)")
    parser.add_argument("--project", default=None, help="Путь к существующему project.json")
    parser.add_argument("--open", action="store_true", help="Автоматически открыть браузер")
    parser.add_argument("--no-browser", action="store_true", help="Не открывать браузер при запуске")
    args = parser.parse_args()

    init_proj = Path(args.project).resolve() if args.project else None
    state = StudioState(DEFAULT_WORKSPACE, initial_project_path=init_proj)

    server = ThreadingHTTPServer(("127.0.0.1", args.port), StudioHandler)
    server.studio_state = state  # type: ignore[attr-defined]
    url = f"http://127.0.0.1:{args.port}/"

    print(f"CraftyNook Pattern Studio {SKILL_VERSION}")
    print(f"Репозиторий: {REPO_ROOT}")
    print(f"Рабочая папка: {state.project_dir}")
    print(f"Откройте в браузере: {url}")
    print("Нажмите Ctrl+C для остановки сервера.")

    if args.open and not args.no_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nСервер остановлен.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
