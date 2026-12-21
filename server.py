#!/usr/bin/env python3
"""Thread Exam lab server.

Serves the app to every computer on the network and keeps one shared copy of
the data in data.json. Only the standard library: run `python3 server.py`.

The teacher is whoever browses from this computer. Other computers are
students: they never receive correct answers or other students' results, and
they may only add themselves as a student, add their own submission and update their own lab computer.
"""
import json
import os
import socket
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "data.json")
KEYS = ("settings", "questions", "students", "exams", "results", "pcs")
PRIVATE = ("/data.json", "/data.json.tmp", "/server.py")
lock = threading.Lock()


def load():
    try:
        with open(DATA) as f:
            return json.load(f)
    except FileNotFoundError:
        return {"version": 0, "data": None}


db = load()


def persist():
    tmp = DATA + ".tmp"
    with open(tmp, "w") as f:
        json.dump(db, f)
    os.replace(tmp, DATA)  # atomic, so a crash never leaves half a file


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))  # no packet is sent; this only picks the outgoing interface
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def lan_ips():
    """Best guess first, then every other address: a PC with two network cards (lab + school) has one per card."""
    try:
        others = {a[4][0] for a in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)}
    except OSError:
        others = set()
    best = lan_ip()
    ips = [best] + sorted(others - {best})
    return [ip for ip in ips if not ip.startswith("127.")] or ["127.0.0.1"]


def student_view(data):
    """What a student computer may see: no answers, no one else's results."""
    out = dict(data)
    out["questions"] = [{k: v for k, v in q.items() if k != "answer"} for q in data["questions"]]
    out["results"] = [{"id": r["id"], "examId": r["examId"], "studentId": r["studentId"]} for r in data["results"]]
    return out


def score(result):
    d = db["data"]
    exam = next((e for e in d["exams"] if e["id"] == result["examId"]), None)
    qs = {q["id"]: q for q in d["questions"]}
    marks = total = correct = 0
    for qid in exam["questionIds"] if exam else []:
        q = qs.get(qid)
        if not q:
            continue
        total += q["marks"]
        if result["answers"].get(qid) == q["answer"]:
            marks += q["marks"]
            correct += 1
    return {"marks": marks, "total": total, "correct": correct, "percent": round(marks / total * 100) if total else 0}


class Handler(SimpleHTTPRequestHandler):
    # Windows takes types from the registry, which often says .js is text/plain; browsers then refuse the app's modules.
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".css": "text/css",
                      ".html": "text/html", ".svg": "image/svg+xml", ".json": "application/json"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def client_ip(self):
        return self.client_address[0].removeprefix("::ffff:")

    def is_teacher(self):
        ip = self.client_ip()
        return ip.startswith("127.") or ip == "::1" or ip == self.connection.getsockname()[0].removeprefix("::ffff:")

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, obj, code=200):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        # Print nothing per request: on Windows a click in the console window pauses any program that
        # writes to it, which froze the whole server and left every browser stuck loading.
        pass

    def do_GET(self):
        url = urlparse(self.path)
        if url.path == "/api/state":
            since = parse_qs(url.query).get("v", ["-1"])[0]
            with lock:
                if since == str(db["version"]):
                    self.send_response(204)
                    self.end_headers()
                    return
                data = db["data"]
                if data is not None and not self.is_teacher():
                    data = student_view(data)
                return self.send_json({"version": db["version"], "data": data})
        if url.path == "/api/whoami":
            return self.send_json({"ip": self.client_ip(), "teacher": self.is_teacher(), "lan": lan_ip(), "lans": lan_ips(), "port": self.server.server_port})
        if url.path == "/api/score":
            rid = parse_qs(url.query).get("id", [""])[0]
            with lock:
                d = db["data"] or {}
                r = next((x for x in d.get("results", []) if x["id"] == rid), None)
                if not r or not d["settings"].get("showScore"):
                    return self.send_json({}, 404)
                return self.send_json(score(r))
        if url.path in PRIVATE:
            return self.send_error(404)
        super().do_GET()

    def do_POST(self):
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        except ValueError:
            return self.send_json({"error": "bad json"}, 400)
        teacher = self.is_teacher()
        with lock:
            if self.path == "/api/init":
                if not teacher:
                    return self.send_json({"error": "teacher only"}, 403)
                if db["data"] is None or body.get("force"):
                    db["data"] = {k: body["data"][k] for k in KEYS}
                    db["version"] += 1
                    persist()
                return self.send_json({"version": db["version"]})
            if self.path != "/api/patch":
                return self.send_json({"error": "not found"}, 404)
            d = db["data"]
            if d is None:
                return self.send_json({"error": "not initialised"}, 409)
            if teacher:
                for k, v in body.get("sets", {}).items():
                    if k == "settings":
                        d[k] = v
            for k, items in body.get("upserts", {}).items():
                if k not in KEYS or k == "settings" or (not teacher and k not in ("pcs", "results", "students")):
                    continue
                where = {x["id"]: i for i, x in enumerate(d[k])}
                for item in items:
                    if not teacher and k == "students":
                        # a student joining by name may add themself, never change anyone already there
                        if item.get("id") in where or not isinstance(item.get("name"), str) or not isinstance(item.get("class"), str):
                            continue
                        item = {"id": str(item["id"])[:40], "name": item["name"].strip()[:60], "class": item["class"][:40]}
                    if not teacher and k == "results":
                        # a student may only hand in once, and never edit a result
                        if item["id"] in where or any(r["examId"] == item["examId"] and r["studentId"] == item["studentId"] for r in d["results"]):
                            continue
                    if item["id"] in where:
                        d[k][where[item["id"]]] = item
                    else:
                        where[item["id"]] = len(d[k])
                        d[k].append(item)
            if teacher:
                for k, ids in body.get("deletes", {}).items():
                    if k in KEYS and k != "settings":
                        gone = set(ids)
                        d[k] = [x for x in d[k] if x["id"] not in gone]
            db["version"] += 1
            persist()
            return self.send_json({"version": db["version"]})


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 4321
    server = ThreadingHTTPServer(("", port), Handler)
    ips = lan_ips()
    print(f"Thread Exam is running.\n  Teacher (this computer): http://localhost:{port}/\n  Students type this in their browser:")
    for ip in ips:
        print(f"      http://{ip}:{port}/exam.html")
    if len(ips) > 1:
        print("  This computer is on several networks. Use the address whose first three numbers match")
        print("  a student computer's own address (type ipconfig on a student computer to see it).")
    print("Keep this window open. Don't click inside it.\nPress Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
