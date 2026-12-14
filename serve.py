#!/usr/bin/env python3
"""Pixelcrafter local server: static files, multiplayer rooms, and Apple Music control (macOS only).

  GET  /api/ping             tells the page this server is here
  GET  /api/music            now playing (never launches Music)
  GET  /api/music/playlists  playlist names (may launch Music)
  GET  /api/music/tracks     songs in ?playlist=name
  GET  /api/music/art        artwork for the song ?pid=id
  POST /api/music            {"action": "play"|"pause"|"next"|"previous"}
                             {"action": "playlist", "name": str, "shuffle": bool}
                             {"action": "song", "playlist": str, "pid": str}
                             {"action": "seek", "fraction": 0-1}   {"action": "volume", "level": 0-100}
                             {"action": "shuffle", "on": bool}     {"action": "repeat", "mode": "off"|"all"|"one"}
"""
import functools, http.server, json, math, os, pathlib, re, subprocess, sys, threading, time, urllib.parse, urllib.request

import rooms

ROOT = pathlib.Path(__file__).resolve().parent
PORT = int(os.environ.get("PORT", "8787"))
HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
ART = pathlib.Path.home() / "Library" / "Caches" / "pixelcrafter-art"   # outside the web root
SEP = "\x1f"
PID = re.compile(r"[0-9A-F]{16}")
picks = []                                                            # song picks, newest last
TURN = threading.Lock()                                               # Music drops skips that overlap


def osa(script, *args):
    """User-supplied values go in as argv, never pasted into the script text."""
    r = subprocess.run(["osascript", "-e", script, *args], capture_output=True, text=True, timeout=15)
    if r.returncode:
        raise RuntimeError(r.stderr.strip() or "osascript failed")
    return r.stdout.rstrip("\n")


def number(text):
    try:
        return float(text.replace(",", "."))
    except ValueError:
        return 0.0


def now_playing():
    out = osa('if application "Music" is not running then return "off"\n'
              'tell application "Music"\n'
              ' set US to (ASCII character 31)\n'
              ' set o to (player state as text) & US & (shuffle enabled as text) & US & (song repeat as text)'
              ' & US & (sound volume as text)\n'
              ' try\n'                                                   # no current track when stopped
              '  set t to current track\n'
              '  set o to o & US & (name of t) & US & (artist of t) & US & (album of t) & US & (persistent ID of t)'
              ' & US & (player position as text) & US & (duration of t as text)\n'
              ' end try\n'
              ' return o\n'
              'end tell')
    p = (out.split(SEP) + [""] * 10)[:10]
    return {"running": p[0] != "off", "state": "stopped" if p[0] == "off" else p[0],
            "shuffle": p[1] == "true", "repeat": p[2] or "off", "volume": number(p[3]),
            "track": p[4], "artist": p[5], "album": p[6], "pid": re.sub(r"[^A-Fa-f0-9]", "", p[7]),
            "position": number(p[8]), "duration": number(p[9])}


def playlists():
    out = osa("set AppleScript's text item delimiters to (ASCII character 31)\n"
              'tell application "Music" to set n to name of user playlists\nreturn n as text')
    return [x for x in out.split(SEP) if x and x not in ("Music", "Music Videos")]


def tracks(name):
    if name not in playlists():
        raise ValueError("unknown playlist")
    out = osa('on run argv\n tell application "Music" to set {n, a, i, d} to '
              '{name, artist, persistent ID, duration} of tracks of user playlist (item 1 of argv)\n'
              " set AppleScript's text item delimiters to (ASCII character 31)\n"
              ' set RS to (ASCII character 30)\n'
              ' return (n as text) & RS & (a as text) & RS & (i as text) & RS & (d as text)\nend run', name)
    return [{"name": n, "artist": a, "pid": i, "duration": number(d)}
            for n, a, i, d in zip(*(column.split(SEP) for column in out.split("\x1e"))) if PID.fullmatch(i)]


def artwork(pid):
    """Embedded artwork first, then Apple's public iTunes Search API. Cached per track."""
    if not PID.fullmatch(pid):
        return None
    f = ART / (pid + ".img")
    if f.exists():
        return f.read_bytes()
    ART.mkdir(parents=True, exist_ok=True)
    part = ART / f"{pid}.{threading.get_ident()}.part"                # never serve a half-written image
    # A streamed song may be playing without being in the library, so look at the current track first.
    title = osa('on run argv\n tell application "Music"\n  set t to missing value\n'
                '  try\n   if persistent ID of current track is (item 1 of argv) then set t to current track\n  end try\n'
                '  if t is missing value then set t to first track of library playlist 1 whose persistent ID is (item 1 of argv)\n'
                '  set title to (artist of t) & " " & (name of t)\n  set d to missing value\n'
                '  try\n   set d to raw data of artwork 1 of t\n  end try\n end tell\n'
                ' if d is not missing value then\n'
                '  set fh to open for access (POSIX file (item 2 of argv)) with write permission\n'
                '  set eof fh to 0\n  write d to fh\n  close access fh\n end if\n return title\nend run', pid, str(part))
    if not part.exists() or part.stat().st_size < 100:
        part.unlink(missing_ok=True)
        q = urllib.parse.urlencode({"term": title, "entity": "song", "limit": 1})
        with urllib.request.urlopen("https://itunes.apple.com/search?" + q, timeout=6) as r:
            found = json.load(r).get("results", [])
        url = found[0].get("artworkUrl100", "").replace("100x100bb", "300x300bb") if found else ""
        if not url.startswith("https://"):
            return None
        with urllib.request.urlopen(url, timeout=6) as r:
            part.write_bytes(r.read(2_000_000))
    part.replace(f)
    return f.read_bytes()


SIMPLE = {"play": "play", "pause": "pause", "next": "next track", "previous": "previous track"}


def within(value, top):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not 0 <= value <= top:
        raise ValueError(f"expected a number from 0 to {top}")
    return value


def act(body):
    action = body.get("action")
    if action == "playlist":
        name = body.get("name")
        if not isinstance(name, str) or name not in playlists():      # only names Music really has
            raise ValueError("unknown playlist")
        osa('on run argv\n tell application "Music"\n  set shuffle enabled to ((item 2 of argv) is "true")\n'
            '  play user playlist (item 1 of argv)\n end tell\nend run',
            name, "true" if body.get("shuffle") is True else "false")
    elif action == "song":
        name, pid = body.get("playlist"), body.get("pid")
        if not isinstance(name, str) or name not in playlists() or not isinstance(pid, str) or not PID.fullmatch(pid):
            raise ValueError("unknown song")
        # "play track" queues that one song and then stops. Revealing it first makes Music
        # start there and carry on through the playlist. Music often ignores the first play
        # after a stop, so ask again until it starts.
        osa('on run argv\n tell application "Music"\n'
            '  set t to first track of user playlist (item 1 of argv) whose persistent ID is (item 2 of argv)\n'
            '  stop\n  reveal t\n  delay 0.2\n  repeat 8 times\n   play\n   repeat 4 times\n    delay 0.1\n'
            '    if player state is playing then return\n   end repeat\n  end repeat\n end tell\nend run', name, pid)
    elif action == "seek":
        to = within(body.get("fraction"), 1)
        osa('on run argv\n tell application "Music" to set player position to '
            '((item 1 of argv) as integer)\nend run', str(int(to * now_playing()["duration"])))
    elif action == "volume":
        osa('on run argv\n tell application "Music" to set sound volume to ((item 1 of argv) as integer)\nend run',
            str(round(within(body.get("level"), 100))))
    elif action == "shuffle":
        osa('tell application "Music" to set shuffle enabled to ' + ("true" if body.get("on") is True else "false"))
    elif action == "repeat":
        if body.get("mode") not in ("off", "all", "one"):
            raise ValueError("unknown repeat mode")
        osa('tell application "Music" to set song repeat to ' + body["mode"])
    elif isinstance(action, str) and action in SIMPLE:
        osa(f'tell application "Music" to {SIMPLE[action]}')
    else:
        raise ValueError("unknown action")
    want = {"play": {"state": "playing"}, "pause": {"state": "paused"}, "playlist": {"state": "playing"},
            "song": {"pid": body.get("pid")}, "shuffle": {"shuffle": body.get("on") is True},
            "repeat": {"repeat": body.get("mode")}}.get(action, {})
    for _ in range(12):                                               # Music can report a change late
        time.sleep(0.2)
        now = now_playing()
        if all(now[k] == v for k, v in want.items()):
            break
    if action == "song" and now["pid"] not in ("", body["pid"]):      # wrong song: play the right one by itself
        osa('on run argv\n tell application "Music" to play (first track of user playlist (item 1 of argv)'
            ' whose persistent ID is (item 2 of argv))\nend run', name, body["pid"])
        time.sleep(0.8)
        now = now_playing()
    return now


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, code, body, ctype="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "private, max-age=86400" if ctype.startswith("image/") else "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def run(self, fn):
        try:
            return self.reply(200, fn())
        except ValueError as e:
            return self.reply(400, {"error": str(e)})
        except Exception as e:
            print("music:", e, file=sys.stderr)
            if "-1743" in str(e):                                     # macOS Automation permission was denied
                return self.reply(503, {"error": "Allow Music for Terminal in System Settings > "
                                                 "Privacy & Security > Automation."})
            return self.reply(503, {"error": "Apple Music unavailable"})

    def do_GET(self):
        path, _, query = self.path.partition("?")
        query = {k: v[0] for k, v in urllib.parse.parse_qs(query).items()}
        if path == "/rooms":
            return self.reply(200, rooms.listing(query.get("code")))
        if not path.startswith("/api/"):
            return super().do_GET()
        if self.headers.get("Host") not in HOSTS:                     # blocks DNS rebinding
            return self.reply(403, {"error": "forbidden"})
        if path == "/api/ping":
            return self.reply(200, {"music": True})
        if path == "/api/music":
            return self.run(now_playing)
        if path == "/api/music/playlists":
            return self.run(lambda: {"playlists": playlists()})
        if path == "/api/music/tracks":
            return self.run(lambda: {"tracks": tracks(query.get("playlist", ""))})
        if path == "/api/music/art":
            try:
                img = artwork(query.get("pid", ""))
            except Exception:
                img = None
            if not img:
                return self.reply(404, {"error": "no artwork"})
            return self.reply(200, img, "image/png" if img[:4] == b"\x89PNG" else "image/jpeg")
        return self.reply(404, {"error": "not found"})

    def do_POST(self):
        # Exact same-origin check plus a custom header, so no other website can press play.
        if (self.headers.get("Host") not in HOSTS
                or self.headers.get("Origin") != "http://" + self.headers["Host"]
                or self.headers.get("X-Pixelcrafter") != "1"):
            return self.reply(403, {"error": "forbidden"})
        if self.path == "/rooms/lan":                                 # asked for on the Online screen
            try:
                return self.reply(200, {"address": rooms.open_lan()})
            except OSError as e:
                print("wifi:", e, file=sys.stderr)
                return self.reply(503, {"error": "could not open"})
        if self.path == "/rooms":
            size = self.headers.get("Content-Length", "")
            if not size.isdigit() or not 0 < int(size) <= rooms.MAX_BODY:
                return self.reply(413, {"error": "too large"})
            return self.reply(200, rooms.respond(self.rfile.read(int(size))))
        if self.path != "/api/music":
            return self.reply(404, {"error": "not found"})

        def go():
            size = int(self.headers.get("Content-Length") or 0)
            if not 0 < size <= 4096:
                raise ValueError("bad request size")
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict):
                raise ValueError("expected an object")
            picking = body.get("action") == "song"
            if picking:
                picks.append(body)
            with TURN:
                if picking and picks[-1] is not body:                 # a newer pick is already waiting
                    return now_playing()
                del picks[:-1]
                return act(body)
        return self.run(go)


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=str(ROOT))
    print(f"Pixelcrafter: http://127.0.0.1:{PORT}")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler).serve_forever()
