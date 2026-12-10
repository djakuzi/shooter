# DEAD RELAY — game design

A 1v1 first-person duel inside a decommissioned radio plant. One carbine, 6 rounds, 100 HP, 25 body / 40 head damage, 0.30s cadence, 1.35s reload. WASD, sprint, mouse, fire and reload. No inventory or progression. The map is symmetric with offset cover, side corridors and central relay.

First to 3 round wins, 2.5s start countdown, 60s round. Relay activates at 12s. Hold the uncontested central circle for 5 cumulative seconds; contested time does not advance. Eliminations win immediately; timeout compares HP, then relay progress; exact ties replay the round. Between rounds there is a 3s result interval. Training bot uses the same rules.

Art direction: industrial field equipment, weathered concrete, insulated copper busbars, signal lights. Dark green / rust / off-white, functional typographic HUD. All geometry is procedural. Tuning is a starting point, not verified balance.

Spawn screens prevent immediate direct spawn-to-spawn shots. Both operators must engage before the initial countdown starts. Training pauses when the mouse is released.
