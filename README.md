# DEAD RELAY / Shooter

Desktop 3D arena duel. Two operators contest an abandoned transmission station.
First to three rounds wins. Eliminate the opponent or hold the relay after activation.

## Play
The deployment target is [GitHub Pages](https://djakuzi.github.io/shooter/).
For development: Node.js 22+, run `npm run dev`, open http://localhost:8080.
The Babylon.js runtime is downloaded from a version-pinned CDN; network access is needed on first load.

- Training: play against a local bot.
- Host: create an offer, send it to the other player. Join: paste the offer, send the generated answer back. Host: paste the answer and connect.
- WASD: move; mouse: aim; left mouse: shoot; R: reload; Shift: sprint; Esc: release cursor.
- The relay activates after 12 seconds. Hold the uncontested center for 5 cumulative seconds to win a round. A kill also wins.

No game/signaling server. Public STUN helps peers discover routes; restrictive NAT/firewalls can prevent a direct connection without TURN. The host runs the authoritative simulation; this is a trusted-friends game, not cheat-resistant competitive matchmaking.

## Development
`npm test` runs simulation and protocol tests; `npm run verify` also syntax-checks sources.
See [contributing](CONTRIBUTING.md), [architecture](docs/project/architecture/index.md), [design](docs/game/gameplay/index.md), [release checks](docs/project/workflow/sections/release.md).

## Downloadable build
The Deploy game workflow uploads a static distribution before configuring Pages. Extract the artifact and run `node scripts/serve.mjs dist`, then open http://localhost:8080. The archive uses the pinned Babylon CDN just like the normal development entry. This is a local static file server, not a game server.
