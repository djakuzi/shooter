# Changelog

## 0.3.2 — Preserve signaling codes
- Pending ICE failure and host watchdog no longer reset the lobby; generated codes remain visible and copyable.
- Guest waiting state, candidate-count diagnostics, explicit fresh exchange with new peer credentials.
- Regression coverage for pending vs established failure, simulated watchdog, delayed native answer and retry. Protocol v3 unchanged.

## 0.3.1 — ICE discovery hotfix
- Preserve collected ICE candidates on timeout, with partial/host-only diagnostics; reject genuinely empty candidate sets.
- Dual STUN providers, explicit LAN mode and optional user-supplied TURN with relay-only policy.
- Restartable lobby and native LAN browser tests; signaling protocol v3 unchanged.

## 0.3.0 — Night Shift
- Authored, reproducible glTF relay assembly; original service halls, cold lighting, refined operator details, spark/casing effects and dynamic muzzle light.
- Sprint slide, training profiles, match debrief, round history and positional enemy footsteps.
- Protocol v3 with match epoch input filtering, bounded host-side target rewind and smoothed reconciliation; backwards incompatible.
- Expanded mechanics, asset and protocol tests.

## 0.2.0
- PBR materials and generated normal maps, original articulated operator and three viewmodel designs, industrial detail, lighting and quality presets.
- Movement acceleration, jumping/crouch, ADS, recoil, two primary kits and pistol, pulse ability, service platforms.
- Independent fixed clock, v2 dual data channels, movement prediction, opponent interpolation and RTT display.
- HUD, FOV, volume, spatial shot sound and additional tests.
- Tuning and real-device validation remain pending; no sliding, GLB pipeline or hit rewind.

## 0.1.0 — first playable release

- One industrial 3D arena, first-person duel, round scoring and a timed relay objective.
- Local bot training, direct WebRTC connection with manual offer/answer, host-owned rules.
- Industrial procedural models, signs, shadows, gun feedback, sound, HUD and mouse sensitivity.
- Scope documentation, local agent skill marketplaces, PR templates and GitHub Actions.
- Headless simulation and Chromium smoke tests; internet/NAT and cross-browser validation remain manual.
