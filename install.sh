#!/usr/bin/env bash
# One-time setup on a Mac:  curl -fsSL https://raw.githubusercontent.com/iShowkot/fundesign/main/install.sh | bash
set -euo pipefail
DIR="$HOME/fundesign"
command -v git >/dev/null || { echo "Install git first: run 'xcode-select --install'"; exit 1; }
if [ -d "$DIR/.git" ]; then git -C "$DIR" pull --rebase --quiet; else git clone https://github.com/iShowkot/fundesign.git "$DIR"; fi
mkdir -p "$HOME/.local/bin"; chmod +x "$DIR/piggy"; ln -sf "$DIR/piggy" "$HOME/.local/bin/piggy"
if ! echo "$PATH" | grep -q "$HOME/.local/bin"; then
  echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.zshrc"
  echo "Added ~/.local/bin to your PATH. Open a new terminal window."
fi
echo "✅ Installed. Try:  piggy status"
