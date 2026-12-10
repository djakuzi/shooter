# Contribution workflow

Branch feature/* or bugfix/* from development; release development into main after checks.
Use imperative conventional commit subjects. Keep scope small and include the reason, risks, screenshots where applicable, actual test results and post-merge steps in a PR. Never label unperformed checks as passed.

Node 22: npm run verify. Browser checks: run npm run dev; open desktop Chrome/Firefox and exercise training, two-peer offer/answer, gameplay, disconnect, rematch. Use docs/project/workflow/sections/release.md. No mobile target.

Keep documentation colocated by subject: docs/<area>/<topic>/index.md, rules/ and sections/ when needed. Skills contain focused repeatable instructions; avoid duplicating canonical rules.
