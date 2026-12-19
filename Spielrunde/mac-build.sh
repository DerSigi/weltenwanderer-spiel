#!/bin/bash
# In eingeschränkten macOS-Umgebungen ist der Routing-Socket nicht verfügbar.
# Dann Tailscales portable Abfrage für Netzwerkwechsel verwenden. Der
# Modulcache bleibt unverändert. Verwendung: bash mac-build.sh test -v
set -eu
src="$(go list -m -f '{{.Dir}}' tailscale.com)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp -R "$src" "$tmp/ts"
chmod -R u+w "$tmp/ts"
d="$tmp/ts/net/netmon"
cp go.mod "$tmp/build.mod"
cp go.sum "$tmp/build.sum"
go mod edit -modfile="$tmp/build.mod" -replace="tailscale.com=$tmp/ts"
sed -e 's/logf logger.Logf, _ \*Monitor/logf logger.Logf, m *Monitor/' -e '/fd, err := unix.Socket(unix.AF_ROUTE/a\
  if err == unix.EPERM || err == unix.EACCES { return newPollingMon(logf, m) }
' "$d/netmon_darwin.go" > "$tmp/netmon.go"
sed 's/!windows \&\& !darwin/!windows/' "$d/polling.go" > "$tmp/polling.go"
mv "$tmp/netmon.go" "$d/netmon_darwin.go"
mv "$tmp/polling.go" "$d/polling.go"
action="$1"; shift
go "$action" -modfile="$tmp/build.mod" -tags ts_omit_logtail "$@"
