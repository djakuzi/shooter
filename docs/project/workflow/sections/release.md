# Release checklist
- npm run verify; static build.
- Desktop Chromium and Firefox: load menu and training, aim/movement, collision, ammo/reload, kill, relay contest, timeout, rematch.
- Two independent browser instances: manual offer/answer, state convergence, firing, result, disconnect. Repeat on different networks; note if direct ICE fails.
- Inspect HUD at 1280x720 and 1920x1080, pointer lock and keyboard focus.
- GitHub Pages Settings → Build and deployment → Source: GitHub Actions. Verify deploy workflow success and open actual Pages URL. Never claim a published release from config alone.

CI browser smoke runs Chromium against two isolated local contexts (host candidates only), including actual training pointer lock and a synthetic dual-readiness test. This is not a two-device / internet NAT verification.

The Deploy game workflow uploads a playable static archive before Pages configuration. If configure-pages reports Not Found, the archive remains available in the Actions run. Select GitHub Actions as the Pages source, then rerun the deployment; a successful archive alone does not mean Pages is live.
