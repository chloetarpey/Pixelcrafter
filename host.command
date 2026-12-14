#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
ts=/Applications/Tailscale.app/Contents/MacOS/tailscale
[[ -x "$ts" ]] || { echo "Install Tailscale and connect first."; exit 1; }
dns=$("$ts" status --json | python3 -c 'import json,sys
s=json.load(sys.stdin)
if s.get("BackendState")!="Running": sys.exit("Connect Tailscale first.")
print(s["Self"]["DNSName"].rstrip("."))')
[[ -n "$dns" ]] || exit 1
"$ts" serve status --json | python3 -c 'import json,sys
s=json.load(sys.stdin) or {}
if "8443" in (s.get("TCP") or {}): sys.exit("Tailscale port 8443 is already in use.")'
python3 -B -u -c 'import rooms
server=rooms.http.server.ThreadingHTTPServer(("127.0.0.1",18879),rooms.Game)
server.serve_forever()' &
game=$!
trap 'kill "$game" 2>/dev/null || true' EXIT
trap 'exit 0' HUP TERM
sleep 1
kill -0 "$game"
curl -fsS --noproxy '*' http://127.0.0.1:18879/rooms >/dev/null
echo "Once Serve is ready, both players open https://$dns:8443/"
echo "Online → Create private server. Send your friend the six-character code."
echo "Keep this window open. Control-C stops hosting."
"$ts" serve --https=8443 http://127.0.0.1:18879
