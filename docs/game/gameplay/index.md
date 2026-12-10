# DEAD RELAY — game design / v0.3

An industrial retro-futurist 1v1 arena duel. First to 3 round wins, 2.5s countdown, 60s round. Relay activates at 12s; 5 cumulative seconds uncontested capture wins (grounded in the zone). Eliminations win immediately; timeout compares HP then capture progress. Exact ties replay. 3s intermission. 100 HP, no inventory/progression.

## Movement and combat
WASD with acceleration/deceleration, forward sprint (Shift), jump (Space), crouch (Ctrl), aim (RMB), fire (LMB), reload (R), weapon slots 1/2, signal pulse (Q). Crouch changes eye and hitbox height, ADS slows movement and reduces spread. Recoil accumulates on shots and decays. No fall damage. Low platforms can be jumped onto; static high cover stays solid. Crouch while sprinting on ground above 5.2 m/s triggers a 0.58s momentum slide with 1.6s cooldown and increased spread; jump/ADS cancel it.

Before matchmaking choose M-09 carbine or Breaker shotgun; both have Signal-7 pistol. Magazines are preserved on switch; reload is interrupted by switching. Host authoritatively resolves deterministic hitscan and spread. Tuning is provisional:
- Carbine: 12 rounds, 25/40 body/head, .21s cadence, 1.55s reload.
- Breaker: 4 rounds, 7 pellets with range falloff, .72s cadence, 1.9s reload.
- Pistol: 8 rounds, 22/35, .28s cadence, 1.2s reload.

Pulse has a 14s cooldown and 20m range. Returns one of eight coarse world-space sectors or NO CONTACT, never an exact outline; opponent receives warning. Both players are trusted peers, so full snapshots are not an anti-cheat information boundary.

Map: same 44 x 34m footprint, symmetric spawn protection, central and side routes; two mirrored stepped service-platform routes up to 1.4m. Training bot uses the same movement and combat rules, grid navigation, limited line-of-sight memory and three reaction/aim profiles. Night Shift adds mirrored covered service halls, with overhead roof collision for rays. Match debrief counts shots, hits (per shot, not per pellet), damage capped to target HP, eliminations and captures. Initial countdown waits for both operators to capture the mouse. Training pauses with released pointer. No claims of competitive balance without player testing.
