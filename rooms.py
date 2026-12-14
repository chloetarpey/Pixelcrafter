"""Pixelcrafter multiplayer rooms.

serve.py uses this for the game on this Mac, and can open it to the local network on request.
Run on its own (python3 rooms.py) it serves the game and its rooms on PORT, for an online host.
"""
import hashlib, http.server, json, os, pathlib, re, secrets, socket, threading, time, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent
PUBLIC = ("Meadow", "Harbor")
LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"      # no 0/O or 1/I to mix up when sharing a code
EMOTES = ("bop", "sway", "hands", "spin", "robot", "floss", "moonwalk", "disco")
# What players may wear by name, matching fashion.js
WEAR = {"hat": ("beanie", "straw", "flowers", "crown", "tiara", "halo", "stars"),
        "cut": ("bob", "long", "ponytail", "buns", "braids", "curls", "waves", "moon"),
        "skirt": ("denim", "pleated", "plaid", "boho", "tutu", "leopard", "sequin", "gold", "starlight"),
        "dress": ("sun", "berry", "black", "party", "blossom", "mermaid", "princess", "royal", "aurora", "galaxy",
                  "diamond")}
IDLE, MAX_PLAYERS, MAX_ROOMS, MAX_BODY = 90, 32, 128, 2048
rooms = {}                                       # code -> {"people": {sid: person}, "log": [[id, name, text]]}
lock = threading.Lock()


def prune(now):
    for code, room in list(rooms.items()):
        for sid, person in list(room["people"].items()):
            if now - person["seen"] > IDLE:
                del room["people"][sid]
        if not room["people"]:
            del rooms[code]


def clean(value, size):
    return "".join(c for c in str(value) if c.isprintable()).strip()[:size]


def look(value):
    value = value if isinstance(value, dict) else {}
    out = {k: value[k] for k in ("top", "pants", "hair")
           if isinstance(value.get(k), str) and re.fullmatch(r"#[0-9a-fA-F]{6}", value[k])}
    out.update({k: value[k] for k, names in WEAR.items() if value.get(k) in names})
    return out


def listing(code=None):
    with lock:
        prune(time.monotonic())
        out = {"public": {name: len(rooms[name]["people"]) if name in rooms else 0 for name in PUBLIC}}
        if code is not None:
            out["found"] = code in rooms and code not in PUBLIC
        return out


def exchange(data):
    """One player's update in, everyone else's state out."""
    if not isinstance(data, dict):
        raise ValueError("Bad request")
    now = time.monotonic()
    with lock:
        prune(now)
        code, sid = data.get("code"), data.get("sid")
        if data.get("leave"):
            if code in rooms:
                rooms[code]["people"].pop(sid, None)
            return {}
        if code == "create":
            code = "".join(secrets.choice(LETTERS) for _ in range(6))
        elif code not in PUBLIC and code not in rooms:
            raise ValueError("That server has closed")
        if code not in rooms:
            if len(rooms) >= MAX_ROOMS:
                raise ValueError("Too many servers are open")
            rooms[code] = {"people": {}, "log": []}
        room = rooms[code]
        people, log = room["people"], room["log"]
        if not isinstance(sid, str) or sid not in people:
            if len(people) >= MAX_PLAYERS:
                raise ValueError("That server is full")
            sid = secrets.token_hex(16)
        before = people.get(sid, {"spoke": 0, "count": 0})
        person = {
            "seen": now, "spoke": before["spoke"], "count": before["count"],
            "view": {"id": hashlib.sha256(sid.encode()).hexdigest()[:10], "name": clean(data["name"], 16) or "Player",
                     "x": int(data["x"]), "y": int(data["y"]), "face": 1 if data["face"] == 1 else -1,
                     "style": data["style"] if data["style"] in ("girl", "boy", "other") else "other",
                     "look": look(data.get("look")), "outside": data.get("outside") is True,
                     "phones": data.get("phones") is True,
                     "dance": data.get("dance") if data.get("dance") in EMOTES else None}}
        people[sid] = person                      # only after every field above was accepted
        text, sent = clean(data.get("message") or "", 140), False
        if text and now - person["spoke"] >= 0.7:
            person["spoke"], sent = now, True
            person["count"] += 1
            log.append([person["view"]["id"] + "-" + str(person["count"]), person["view"]["name"], text,
                        person["view"]["id"]])
            del log[:-40]
        return {"sid": sid, "code": code, "me": person["view"]["id"], "sent": sent, "log": log[:],
                "players": [p["view"] for k, p in people.items() if k != sid]}


def respond(raw):
    try:
        return exchange(json.loads(raw))
    except (KeyError, TypeError, AttributeError, OverflowError, json.JSONDecodeError):
        return {"error": "Bad request"}
    except ValueError as e:
        return {"error": str(e)}


class Game(http.server.BaseHTTPRequestHandler):
    """The game and its rooms only. Never the Mac's music controls or any other file."""
    timeout = 15

    def log_message(self, *args):
        pass

    def send(self, body, mime):
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        if url.path == "/rooms":
            code = urllib.parse.parse_qs(url.query).get("code", [None])[0]
            return self.send(json.dumps(listing(code)).encode(), "application/json")
        name = url.path[1:] or "index.html"
        file = ROOT / name
        if not re.fullmatch(r"index\.html|[a-z]+\.(js|css)", name) or not file.is_file():
            return self.send_error(404)
        self.send(file.read_bytes(), {".html": "text/html; charset=utf-8", ".js": "text/javascript",
                                      ".css": "text/css"}[file.suffix])

    def do_POST(self):
        size = self.headers.get("Content-Length", "")
        if self.path != "/rooms" or self.headers.get("X-Pixelcrafter") != "1":
            return self.send_error(403)
        if not size.isdigit() or not 0 < int(size) <= MAX_BODY:
            return self.send_error(413)
        self.send(json.dumps(respond(self.rfile.read(int(size)))).encode(), "application/json")


LAN_HOST, LAN_PORT = os.environ.get("LAN_HOST", "0.0.0.0"), int(os.environ.get("LAN_PORT", "8790"))
lan = None


def open_lan():
    """Let other devices on this network play. Returns the address to share."""
    global lan
    with lock:
        if lan is None:
            server = http.server.ThreadingHTTPServer((LAN_HOST, LAN_PORT), Game)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            lan = server
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        s.connect(("10.255.255.255", 1))          # picks the network interface; sends nothing
        return f"http://{s.getsockname()[0]}:{LAN_PORT}"


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8790"))
    print(f"Pixelcrafter rooms on port {port}")
    http.server.ThreadingHTTPServer(("0.0.0.0", port), Game).serve_forever()
