# The Judgement Table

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

Tap Play solo for a game against bots, or Play with friends and add bots to empty seats.
To test with players that behave like real people joining, use a second Terminal window:

    cd ~/Projects/kachuful/server
    npm run practice -- 123456

Use your own room code. Add a number after it for more practice players (up to 6).

## Which server the app uses

- Test builds (`./test-ios.sh`, `npx expo start`) use the server on your Mac.
- Release builds use the hosted server set in `app/.env.production`.

## Rules used

- One deck. Rounds go from 1 card up to 10 (at most 8 with six players, 7 with seven).
- Trump rotates: spades, diamonds, clubs, hearts.
- The dealer bids last and cannot make the bids add up to the number of tricks.
- Exact bid scores 10 + bid. Anything else scores 0.
- The host can change these in the lobby: biggest round, round order (up, down, or up then down),
  the dealer rule, and scoring (10 + bid, or 10 x bid with 10 for a made zero).
- Thinking time shows: over 8 seconds on a real choice (13 for a bid) looks hesitant, a quick strong move looks
  confident. Forced moves and dropped connections never count. The host can hide this in the lobby.
- Players can send short lines of table talk. The list is in `app/src/Talk.tsx`.
- Bots can fill empty seats. Solo games use three bots and five rounds.
- A player who is disconnected for 60 seconds is played by a bot until they return.

## Checks

    cd server && npm test && npm run typecheck
    cd app && npx tsc --noEmit

## Not done yet

- The hosted server is on Render's free plan: it sleeps after 15 idle minutes and any restart ends games.
- No installable APK yet (needs an Expo account and `npx eas-cli build`).
- Rooms live in memory, so restarting the server ends all games.
- Invites share a room code, not a tap-to-join link.
- App icon and splash screen are still the Expo defaults.
