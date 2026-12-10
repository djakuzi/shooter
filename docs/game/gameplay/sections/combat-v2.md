# v0.2 combat implementation

Initial tuning, not measured balance. One primary selected in the station lobby: M-09 carbine (18 rounds, 25/40 body/head, .19s cadence) or Breaker (5 rounds, seven pellets, .78s cadence). Signal-7 pistol (8 rounds) is always secondary. 1/2 swap; swap time .28s, cancels reload, preserves magazine. Hold RMB to aim, firing/movement/airborne state affect spread and recoil. R reloads from an unlimited reserve for this version.

Movement accelerates and brakes; sprint is forward-only. Space jumps once per press, Ctrl crouches and changes eye and hitbox height. Low obstacles and ground-anchored stair/platform solids are walkable. No arbitrary 3D ceilings or sliding in this slice. Same movement function used by prediction and authority.

Q activates Signal Pulse, 14s cooldown and 1.8s response; if target within 18m, show one of eight approximate world bearings (converted to relative HUD direction); opponent hears a warning, no exact position marker. Relay retains 12s activation / 5s cumulative capture and simultaneous contest. Bot has deterministic grid routing and reaction delay.

Keep tuning centralized in game/src/weapons.js and movement.js. Measure balance by playtest before declaring stable.
