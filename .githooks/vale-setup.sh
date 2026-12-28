# Sourced by the hooks: makes sure that Vale and its packages are there.
if ! command -v vale >/dev/null 2>&1; then
  echo 'Vale is not installed. See docs/how-to/write-documentation.md, section "Set up Vale".' >&2
  exit 1
fi

# The packages are missing after cloning and outdated after a change of .vale.ini.
root=$(git rev-parse --show-toplevel)
stamp=$root/.vale/styles/.synced
wanted=$(cd "$root" && sed -n -e '/^Packages/p' -e '/^https:/p' -e '/^Grammars/p' .vale.ini)
if [ "$(cat "$stamp" 2>/dev/null)" != "$wanted" ]; then
  echo 'Downloading the Vale packages …' >&2
  (cd "$root" && vale sync >/dev/null)
  printf '%s\n' "$wanted" >"$stamp"
fi
