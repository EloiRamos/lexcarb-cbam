#!/bin/sh
set -eu

version=2.100.1
case "$(uname -s):$(uname -m)" in
  Darwin:arm64) platform=darwin_arm64; digest=e06eda5369e1a20acd5e06e392f6dc4e47646d3792c142a2dc1661613b4a2ab4 ;;
  Darwin:x86_64) platform=darwin_amd64; digest=f9039282b24ac99b1a18d3ad31f4caac92601297e25f9b5b98c3e36e579a64ca ;;
  Linux:aarch64|Linux:arm64) platform=linux_arm64; digest=b8c6f9d45f9b146e330030e9fe02995f081d722db32fb23947446eb076c5b3fe ;;
  Linux:x86_64) platform=linux_amd64; digest=7f60353debc38028f7fc82e80d4636c1e4ce937c43cab5e70301bbfb7d49e9da ;;
  *) echo 'Use a supported macOS or Linux host.' >&2; exit 1 ;;
esac
umask 077
directory=$(mktemp -d)
trap 'rm -rf "$directory"' EXIT
asset="supabase_${version}_${platform}.tar.gz"
curl --fail --silent --show-error --location \
  "https://github.com/supabase/cli/releases/download/v${version}/$asset" --output "$directory/$asset"
actual=$(shasum -a 256 "$directory/$asset" | cut -d ' ' -f 1)
if [ "$actual" != "$digest" ]; then
  echo 'The Supabase release archive checksum differs.' >&2
  exit 1
fi
tar -xzf "$directory/$asset" -C "$directory"
executable=supabase
if [ -x "$directory/supabase-go" ]; then executable=supabase-go; fi
mkdir -p .local-tools
install -m 700 "$directory/$executable" .local-tools/supabase
.local-tools/supabase start --help >/dev/null
