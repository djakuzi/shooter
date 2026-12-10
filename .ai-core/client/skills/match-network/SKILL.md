---
name: match-network
description: Implement or review peer signaling, WebRTC transport, host authority and session lifecycle.
---
# Match network
Read docs/project/architecture/index.md. Keep SDP exchange separate from gameplay; never expose tokens publicly. Validate message schema and size, reset input on disconnect/blur, bound buffering, close peer and timers. Host owns damage, score and round transitions. Test distinct browsers and networks, report NAT limitations; do not describe P2P as cheat-proof.
