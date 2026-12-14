#!/bin/bash
# Rebuild the throwaway macOS laboratory. No system package installation.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
[[ "$(uname -s)" == Darwin && "$(uname -m)" == arm64 ]] || { echo "Tested on Apple Silicon macOS only"; exit 1; }
command -v uv >/dev/null
mkdir -p .lab
cd .lab
fetch() {
    local url="$1" name="$2" sha="$3"
    if [[ ! -f "$name" ]]; then
        curl --fail --location --silent --show-error --retry 3 "$url" -o "$name.part"
        mv "$name.part" "$name"
    fi
    echo "$sha  $name" | shasum -a 256 --check
}
fetch https://cdn.openttd.org/openttd-releases/15.3/openttd-15.3-macos-universal.zip ttd.zip c2ac22ab3ac9ac1e82a8d9029b7e4ab069e425904420076605d860e64460f579
fetch https://cdn.openttd.org/opengfx-releases/8.0/opengfx-8.0-all.zip gfx.zip 43a0c1dabf39cb865394f3a6cc36d4da5c10ecfaaf55652043104806810903be
fetch https://codeload.github.com/GabrieleDiCorato/abides-ng/tar.gz/1a7218a12189c8bbcc46f49f97da8c448cb4e823 abides.tar.gz 6a4da16f4e3091c71022dc5ced80948e26a2a69d442e61fcc106236b3203b32b
mkdir -p game/baseset game/save game/game/MarketLab abides
ditto -xk ttd.zip game
unzip -oq gfx.zip -d game/baseset
# -X does not use macOS bundle resources automatically.
cp -R game/OpenTTD.app/Contents/Resources/{ai,baseset,game,lang,scripts} game/
cp ../phase0/gs/*.nut game/game/MarketLab/
tar -xzf abides.tar.gz --strip-components=1 -C abides
[[ -x venv/bin/python ]] || uv venv --python 3.12.13 venv
uv pip install --python venv/bin/python -r ../phase0/requirements.txt -e abides/abides-core -e 'abides/abides-markets[test]' -e abides/abides-gym
uv pip check --python venv/bin/python
