# Kachuful

Multiplayer Kachuful / Judgement for 3 to 7 friends. `app/` is the phone app (Expo SDK 58),
`server/` deals the cards and checks every move.

## Run it on your Mac

Terminal 1 (game server):

    cd ~/Projects/kachuful/server
    npm install
    npm start

Terminal 2 (app):

    cd ~/Projects/kachuful/app
    npm install
    npx expo start

Connect the phones and the Mac to the same Wi-Fi, then scan the QR code with Expo Go.
If Expo Go says the project is incompatible, install the SDK 58 version from https://expo.dev/go.
If the app stays on "Connecting", allow incoming connections for Node in the macOS firewall.

## Test alone in the iOS Simulator (free)

Needs Xcode with an iOS simulator installed.

    cd ~/Projects/kachuful
    ./test-ios.sh

Tap Create room, then fill the other seats from a second Terminal window:

    cd ~/Projects/kachuful/server
    npm run practice -- 123456

Use your own room code. Add a number after it for more practice players (up to 6).

## Rules used

- One deck. Rounds go from 1 card up to 10 (at most 8 with six players, 7 with seven).
- Trump rotates: spades, diamonds, clubs, hearts.
- The dealer bids last and cannot make the bids add up to the number of tricks.
- Exact bid scores 10 + bid. Anything else scores 0.
- The host can change these in the lobby: biggest round, round order (up, down, or up then down),
  the dealer rule, and scoring (10 + bid, or 10 x bid with 10 for a made zero).
- A player who is disconnected for 60 seconds is played by a bot until they return.

## Checks

    cd server && npm test && npm run typecheck
    cd app && npx tsc --noEmit

## Not done yet

- The server only runs on your Mac. Friends elsewhere need it hosted, with a `wss://` address
  set as `EXPO_PUBLIC_SERVER_URL` when building the app.
- No installable APK yet (needs an Expo account and `npx eas-cli build`).
- Rooms live in memory, so restarting the server ends all games.
- Invites share a room code, not a tap-to-join link.
- App icon and splash screen are still the Expo defaults.
