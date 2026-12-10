---
name: engine-architecture
description: Work on geometry, collision and Babylon rendering without coupling simulation to graphics.
---
# Engine
Use plain numeric contracts for geometry. Keep rendering a consumer of snapshots, no gameplay state mutation. Check sweep/substeps, wall occlusion and frame-rate independence. Reuse meshes/materials and dispose scene/audio/listeners on teardown. Record performance only after measuring.
