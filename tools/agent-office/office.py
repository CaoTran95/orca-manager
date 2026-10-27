"""Văn phòng 3D cho agent monitor (chỉ đọc). Không phụ thuộc thư viện ngoài, không server.

render_office(payload, refresh_seconds, data_js_name, layout) nhận dict từ json_payload() của agent_monitor.py
và layout từ load_layout(); trả về một chuỗi HTML hoàn chỉnh (canvas, phép chiếu 3D tự viết, kéo để xoay).
template.html (HTML+CSS), vendor/three.min.js và src/*.js (cảnh 3D, nhân vật, panel) được ghép thành một file khi render.
Cùng cơ chế làm mới với monitor_html.py: trang nạp lại <tên>.data.js mỗi N giây (script + ?t=).
Phòng = repo trong config/departments.yaml + config/repositories.yaml; người ngồi = session thật từ payload.
"""
import json
import os
import re

_DEPT_ID = re.compile(r"^  - id:\s*(\S+)")
_FIELD = re.compile(r'^    (name|scope|status):\s*"?([^"\n]*?)"?\s*$')


def _read(path):
    try:
        with open(path, encoding="utf-8") as fh:
            return fh.read().splitlines()
    except OSError:
        return []


def _entries(path):
    out, cur = [], None
    for line in _read(path):
        m = _DEPT_ID.match(line)
        if m:
            cur = {"id": m.group(1)}
            out.append(cur)
            continue
        m = _FIELD.match(line)
        if m and cur is not None and m.group(1) not in cur:
            cur[m.group(1)] = m.group(2).strip()
    return out


def load_layout(root):
    """Danh sách phòng: trụ sở, từng phòng nghiệp vụ, rồi repo còn lại (workspace). Đọc thẳng config, không đoán."""
    repos = _entries(os.path.join(root, "config", "repositories.yaml"))
    depts = _entries(os.path.join(root, "config", "departments.yaml"))
    by_id = {r["id"]: r for r in repos}
    rooms, seen = [], set()

    def add(rid, name, kind, group, status):
        if rid in seen or not name:
            return
        seen.add(rid)
        rooms.append({"id": rid, "name": name, "kind": kind, "group": group, "status": status})

    hq = by_id.get("orca-manager", {"name": "Orca Manager"})
    add("orca-manager", hq.get("name", "Orca Manager"), "hq", "hq", "active")
    for d in depts:
        group = (d.get("scope", "").split(" - ")[0].strip() or "other").lower()
        add(d["id"], d.get("name") or by_id.get(d["id"], {}).get("name"), "dept", group, d.get("status", "active"))
    for r in repos:
        add(r["id"], r.get("name"), "workspace", "workspace", "active")
    return {"rooms": rooms}


HERE = os.path.dirname(os.path.abspath(__file__))
SRC_ORDER = ["01-core", "02-plan", "03-model", "04-gfx", "05-props", "06-rooms", "07-people", "08-flow", "09-ui"]


def _asset(*parts):
    with open(os.path.join(HERE, *parts), encoding="utf-8") as fh:
        return fh.read()


def _app_js():
    return "\n".join(_asset("src", name + ".js") for name in SRC_ORDER)


def render_office_r3f(payload, refresh_seconds=0, data_js_name="agent-monitor.data.js", layout=None):
    """Ghép bản R3F (app/dist/index.html) với cùng payload/layout như v1. Không đổi schema.

    Placeholder trong index.html: __R3F_LAYOUT__ __R3F_DATA__ __R3F_REFRESH__ __R3F_DATA_JS__.
    Trang tự nạp lại <tên>.data.js mỗi N giây (window.__AGENT_MONITOR_DATA), không reload.
    """
    refresh = int(refresh_seconds or 0)
    data = json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")
    lay = json.dumps(layout or {"rooms": []}, ensure_ascii=False).replace("</", "<\\/")
    dist = os.path.join(os.path.dirname(HERE), "agent-office-r3f", "app", "dist", "index.html")
    with open(dist, encoding="utf-8") as fh:
        page = fh.read()
    js_name = (data_js_name or "agent-monitor.data.js").replace('"', "")
    for token, value in (
        ("__R3F_LAYOUT__", lay),
        ("__R3F_DATA__", data),
        ("__R3F_REFRESH__", str(refresh)),
        ("__R3F_DATA_JS__", js_name),
    ):
        if token not in page:
            raise RuntimeError("dist/index.html thiếu %s — npm run build trong tools/agent-office-r3f/app" % token)
        page = page.replace(token, value)
    return page


def render_office(payload, refresh_seconds=0, data_js_name="agent-monitor.data.js", layout=None):
    refresh = int(refresh_seconds or 0)
    data = json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")
    lay = json.dumps(layout or {"rooms": []}, ensure_ascii=False).replace("</", "<\\/")
    app = (_app_js().replace("__REFRESH_N__", str(refresh))
           .replace("__DATA_JS__", data_js_name.replace('"', "")))
    page = _asset("template.html")
    # app.js và three.min.js chèn bằng cắt chuỗi, không replace: mã nguồn có thể chứa chuỗi giống placeholder.
    head, tail = page.split("__APP_JS__")
    head, tail2 = head.split("__THREE__")
    page = head.replace("__LAYOUT__", lay).replace("__DATA__", data) + _asset("vendor", "three.min.js") + tail2 + app + tail
    return page
