# Architecture

The browser is the only game runtime. Host and guest exchange complete ICE-gathered SDP offer/answer manually. STUN is external infrastructure, not an owned server. No TURN configured by default. RTCDataChannel uses reliable ordered JSON; inputs and snapshots are throttled, buffered sends skipped; control messages use the same channel.

The host runs a fixed 60 Hz simulation, sends snapshots at 20 Hz and receives guest input. The guest renders snapshots and immediately rotates its camera from local mouse input; movement is authoritative (no prediction in v0.1). On input timeout the host stops movement and fire. The host cannot be independently trusted; anti-cheat, public matchmaking, relay infrastructure, lag compensation and host migration are out of scope.

Layer dependencies: client -> game -> engine/geometry; client -> engine/render; client -> core/peer. Renderer consumes state, map is data. Players are keyed by ID; adding players requires extending session transport, spawn allocation and rules, not redesigning the geometry layer.

Static ES modules; Node 22 built-in test runner. Babylon 7.54.3 fixed CDN version. No bundler for v0.1; static build copies only runtime paths into dist.

Initial countdown waits for both operators to capture the mouse. Training pauses with released pointer; online rounds continue after initial readiness. CI browser smoke uses local ICE candidates and a downloaded pinned Babylon runtime; it does not certify external NAT traversal.
