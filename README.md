# Iron Outpost

An original browser arcade tank-defense game. Play solo, same-keyboard local co-op, or two-player online co-op using private room codes.

## Play

- Player 1: WASD, Space
- Local player 2: Arrow keys, Enter
- Online: both players use WASD / Space (or arrows / Enter for player 2) or a gamepad.
- Escape: pause (host only during online co-op)

GitHub Pages serves the static frontend in `public/`; the room/signaling API runs at the Iron Outpost hosted Worker endpoint configured in `public/online.js`. Online rooms use a WebRTC data channel where available and an authenticated HTTP relay otherwise. Do not copy the deployment-specific `.openai` manifest into other deployments. Update `ROOM_ORIGIN` to your own endpoint if self-hosting.

## Development

`npm run build` embeds the frontend in a Worker ES module. `npm test` checks the room API against an in-memory SQLite database. Apply `drizzle/0000_arcade_rooms.sql` to a D1 database named `DB` before deploying the Worker (`worker/index.js` is the template; use the built `dist/server/index.js`). No API keys are shipped in the client. Room tokens are generated server-side.

All graphics and sound effects are original procedural assets, not extracted from any other game.
