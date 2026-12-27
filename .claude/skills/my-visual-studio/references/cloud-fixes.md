# Running downloaded tools on the cloud machine

Checked with the pre-installed browser. Look in `/opt/pw-browsers` for the current folder numbers.

```bash
SHELL_BIN=$(ls /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | head -1)
CHROME_BIN=$(ls /opt/pw-browsers/chromium-*/chrome-linux64/chrome | head -1)
PW=$(node -p "require('playwright/package.json').version")   # the Playwright version that matches them
```

| Problem | Fix |
|---|---|
| A tool tries to download its own Chrome and is refused | Point it at the installed one: the variable or flag is in each skill |
| "Executable doesn't exist" from Playwright | Use the matching version: `uv run --with "playwright==$PW" …`, or `bun add playwright@$PW` in the tool's folder |
| "Chrome did not start" when running as root | Point the tool at a two-line script: `#!/bin/sh` then `exec "$SHELL_BIN" --no-sandbox "$@"` (write the full path in) |
| Web fonts fail with `ERR_CERT_AUTHORITY_INVALID` | Use `CHROME_BIN`; the headless shell does not read the machine's certificates. Never switch certificate checks off |
| Fonts from `github.com/google/fonts/raw/…` give 403 | Same path at `https://raw.githubusercontent.com/google/fonts/main/…` |
