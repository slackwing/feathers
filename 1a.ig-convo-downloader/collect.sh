#!/usr/bin/env bash
# Move the newest ig-convo-*.txt the browser just downloaded into /tmp/ig-convo
# (private dir, cleared on reboot) and print where it went. A page cannot pick
# its own download folder, so this is the step that gets the file out of
# ~/Downloads.
#
#   collect.sh            look in the usual download folders
#   collect.sh <dir>      look in <dir> instead

set -euo pipefail

dest=${IG_CONVO_DEST:-/tmp/ig-convo}
dirs=("$@")
if (( ${#dirs[@]} == 0 )); then
    dirs=("$HOME/Downloads")
    xdg=$(xdg-user-dir DOWNLOAD 2>/dev/null || true)
    [[ -n "$xdg" && "$xdg" != "$HOME/Downloads" ]] && dirs+=("$xdg")
fi

newest=
for d in "${dirs[@]}"; do
    [[ -d "$d" ]] || continue
    while IFS= read -r -d '' f; do
        [[ -z "$newest" || "$f" -nt "$newest" ]] && newest=$f
    done < <(find "$d" -maxdepth 1 -type f -name 'ig-convo-*.txt' -print0)
done

if [[ -z "$newest" ]]; then
    echo "no ig-convo-*.txt in: ${dirs[*]}" >&2
    exit 1
fi

mkdir -p "$dest"
chmod 700 "$dest"
mv -- "$newest" "$dest/"
chmod 600 "$dest/$(basename "$newest")"
echo "$dest/$(basename "$newest")"
