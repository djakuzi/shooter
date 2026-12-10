# DEAD RELAY / Shooter

Desktop 3D arena duel. First to three rounds wins. Eliminate the opponent or hold the relay after activation.

Play: https://djakuzi.github.io/shooter/

Local development: Node.js 22+, run `npm run dev`, open http://localhost:8080. Or extract the CI archive and run `node scripts/serve.mjs dist`. Babylon runtime is pinned to a CDN; internet required on first load. No npm dependencies needed for runtime.

Choose primary kit, then train or host/join. Host sends offer, guest generates answer, host accepts. Both enter arena to start.
WASD movement, Shift sprint, Space jump, Ctrl crouch, Shift+Ctrl while moving slide, RMB aim, LMB shoot, R reload, 1/2 switch weapon, Q signal pulse, Esc menu. Relay activates at 12s; 5 cumulative seconds uncontested control wins.

No owned game/signaling server. AUTO tries Google and Cloudflare public STUN. If ICE discovery stalls, available candidates are retained after 18 seconds; host-only candidates may not work across the internet. In Network options, choose LAN for peers on the same local network or TURN with your own trusted relay URL and temporary credentials. No hosted TURN or credentials are provided. The guest answer and host offer stay visible on ICE failure or host watchdog timeout. Keep the tab open while exchanging codes. If recovery fails, both players select Start fresh exchange, generating new peer connections and codes; change network modes there. Restrictive NAT/firewalls can prevent direct connection without TURN. Protocol v3 is incompatible with v1/v2 codes. Host is trusted, not cheat-resistant. Guest prediction/interpolation and bounded 200ms hit rewind reduce perceived latency; balance is not yet independently measured.

## Development
`npm run verify` runs syntax, unit tests and static build. See [contributing](CONTRIBUTING.md), [architecture](docs/project/architecture/index.md), [design](docs/game/gameplay/index.md), [v0.2 plan](docs/project/workflow/sections/v02-plan.md), [release checks](docs/project/workflow/sections/release.md).
