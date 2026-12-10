# Architecture / v0.2

Browser-only host-authoritative runtime. Manual complete ICE SDP offer/answer, external STUN, no TURN by default. Incompatible v1/v2 codes are rejected. Two RTCDataChannels: reliable ordered rematch control, unordered no-retransmission state and input. Sequence numbers reject stale inputs; epoch and tick reject old snapshots. Event window repeats recent combat events across snapshots; UI deduplicates. Buffered sends skipped. Host owns damage/score/timers.

Simulation is advanced by a 60Hz fixed clock independent of rendering, with bounded catch-up after stalls. Browser timer throttling still applies when a tab is hidden. Inputs and snapshots sampled about 30Hz; 650ms remote-input timeout. Guest predicts local movement and reconciles against host ack; opponent uses 100ms snapshot interpolation. Prediction is approximate because host consumes latest input rather than replaying every tick. No hit rewind/lag compensation yet. RTT from ICE candidate-pair stats. Host is trusted; no anti-cheat or public matchmaking.

Layer dependencies: client -> game -> engine/geometry; client -> engine/render; client -> core/peer. Renderer consumes state, map is data. Movement and weapons are independent modules. Headless Node tests exercise rules, input contracts, clock and prediction. Static ES modules, pinned Babylon CDN, no bundler. Build copies runtime only. v2 still supports two players; additional players require session/rules changes.

PBR textures and articulated models generated locally in the renderer; no external model or texture downloads. Static meshes batched by material and caster flag. Graphics quality changes render scale/shadows/postprocessing, not game rules. No GLB/skinned asset pipeline yet.
