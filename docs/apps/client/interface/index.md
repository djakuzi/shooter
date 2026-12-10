# Interface / v0.3

Field dossier menu: choose primary kit, host, join or train. Background is live arena. Lobby guides manual code exchange and gives actionable errors. Match: thinner HUD, ammo/weapon name, coarse pulse result/cooldown, health, relay and score. Candidate-pair RTT is shown when available. ESC releases pointer; online round continues, offline training pauses.

Pause menu offers mouse sensitivity, vertical FOV, graphics Low/Medium/High, volume and sound toggle. RMB aim reduces sensitivity and FOV. No mobile target. English UI. Original industrial artwork uses generated PBR surfaces, articulated character limbs, distinct hard-surface weapon silhouettes and service platforms. Check contrast and performance with actual screenshots and desktop tests; no claim of photorealism.

Desktop preferences persist in localStorage. High profile enables FXAA and restrained bloom; Low reduces render resolution and disables shadow rendering. Quality profiles do not change simulation or hitboxes.

Night Shift adds difficulty selection for training, slide state, damage feedback, compact round ledger and final accuracy/damage/elimination/relay debrief. Enemy footsteps use distance and stereo direction; not a full acoustic occlusion model.

Network options: AUTO (two public STUN providers), LAN (same network) or TURN (user-supplied trusted relay and temporary credentials). Status reports complete/partial ICE and candidate types without printing addresses. Pending failure and the host watchdog keep both codes visible and copyable; the guest explicitly waits for the host. Start fresh exchange is the explicit reset action on both devices. Diagnostics show connection/ICE/gathering/signaling states and local/remote candidate counts, not addresses. Browser smoke uses explicit LAN and native RTC; stalled STUN is covered with deterministic unit tests, not external network certification.
