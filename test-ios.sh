#!/bin/bash
# Starts the game server and opens the app in the iOS Simulator (no CocoaPods or Xcode build needed). Stop both with Ctrl+C.
set -e
cd "$(dirname "$0")"

if ! xcrun simctl list devices available 2>/dev/null | grep -q iPhone; then
  echo "No iPhone simulator found. Install Xcode from the Mac App Store, open it once and"
  echo "add the iOS platform (Xcode > Settings > Components). If it is already installed, run:"
  echo "  sudo xcode-select -s /Applications/Xcode.app && sudo xcodebuild -license accept"
  exit 1
fi

(cd server && npm install --no-fund --no-audit)
(cd app && npm install --no-fund --no-audit)

if curl -s http://localhost:8787 | grep -q kachuful; then
  echo "Using the game server that is already running."
else
  (cd server && exec node_modules/.bin/tsx src/index.ts) &
  SERVER=$!
  trap 'kill $SERVER 2>/dev/null' EXIT
fi

echo
echo "Opening the game in the simulator, inside the Expo Go test app (installed there automatically)."
echo "Tap Play solo to try a game alone. To test a shared room, run this in a second Terminal window:"
echo "  cd \"$PWD/server\" && npm run practice -- ROOMCODE"
echo
cd app
npx expo start --ios "$@"
