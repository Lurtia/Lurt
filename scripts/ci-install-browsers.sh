#!/usr/bin/env bash
# Installs the Playwright browsers and the system packages they need on a GitHub
# runner. For CI only: on your own machine use `pnpm exec playwright install`.
#
# The packages are 140 MB from the Ubuntu mirror next to the runner. That takes
# seconds, but now and then the mirror sends tens of kB/s, which is half an hour.
# apt never gives up on a mirror that is slow and not down, so each attempt has a
# time limit here, and a retry leaves that mirror out. What was downloaded stays
# in ~/.cache/apt-archives, which the workflow caches along with the browsers.
set -euo pipefail

browsers=(chromium firefox webkit)
playwright=node_modules/.bin/playwright
archives="$HOME/.cache/apt-archives"
mirrors=/etc/apt/apt-mirrors.txt

mkdir -p "$archives/partial"
echo "Dir::Cache::archives \"$archives\";" | sudo tee /etc/apt/apt.conf.d/99lurt-archives > /dev/null

download_only=$(mktemp)
echo 'APT::Get::Download-Only "true";' > "$download_only"
chmod 644 "$download_only"

# Only the download has a limit: dpkg must not be stopped halfway. It runs as root
# from the outside, as a timeout cannot stop an apt that sudo started below it.
download_packages() {
  sudo env "PATH=$PATH" "APT_CONFIG=$download_only" \
    timeout --kill-after=10 "$1" "$playwright" install-deps "${browsers[@]}"
}

skip_nearest_mirror() {
  # A stopped apt holds its lock until it is gone.
  while pgrep -x apt-get > /dev/null; do sleep 1; done
  if grep -q 'priority:1$' "$mirrors" && grep -q 'priority:2$' "$mirrors"; then
    sudo sed -i '/priority:1$/d' "$mirrors"
  fi
  echo "Mirrors for the next attempt:"
  cat "$mirrors"
}

# A healthy download needs less than 40 seconds.
if ! download_packages "${FIRST_ATTEMPT_LIMIT:-120}"; then
  echo "::warning::Downloading the browsers' system packages failed or took too long. Trying another mirror."
  skip_nearest_mirror
  download_packages 180 || download_packages 180
fi
"$playwright" install-deps "${browsers[@]}"
# Root's working files, which the cache could not read.
sudo rm -rf "$archives/partial" "$archives/lock"

# Does nothing for browsers that came from the cache.
for attempt in 1 2 3; do
  timeout --kill-after=10 100 "$playwright" install "${browsers[@]}" && exit 0
  echo "::warning::Downloading the browsers failed or took too long (attempt $attempt of 3)."
done
exit 1
