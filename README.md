# Iron Outpost

An original browser arcade tank-defense game. Play solo or two-player online co-op using private room codes.

## Play

- WASD or arrow keys to move, Space to shoot (or a gamepad). On a phone or tablet: the pad on the left and the red button on the right.
- R: restart the sector. Escape: pause (host only during online co-op).

There are 50 named sectors, each with its own look, map and music style. The clock and the enemies wait for your first move or shot. Clearing a sector opens the next one; the sector picker shows the medal earned in each. Gold, silver and bronze times are worked out from how long the wave takes to arrive (`medalTimes`). Every tenth sector ends with a boss.

From sector 7 on there are belts (fast one way, slow the other), gates that open and close, barrels that explode when hit, and from sector 15 Wardens, whose front shield has to be worn down. The garage changes the tank's hull, turret, cannon, tracks, extras, colours, pattern and sticker, never how it plays; online partners see it too. Progress, the tank and sound settings are kept in the browser.

## Files in `public/`

`sectors.js` (names, looks and maps of the sectors), `game.js` (rules and drawing), `look.js` (tank looks), `music.js` (composes the music), `records.js` (leaderboard and nickname), `ui.js` (home screen, sheets, phone controls), `online.js` (co-op).

GitHub Pages serves the static frontend in `public/`; the room/signaling API runs at the Iron Outpost hosted Worker endpoint configured in `public/online.js`. Online rooms use a WebRTC data channel where available and an authenticated HTTP relay otherwise. Do not copy the deployment-specific `.openai` manifest into other deployments. Update `ROOM_ORIGIN` to your own endpoint if self-hosting.

## Development

`npm run build` embeds the frontend in a Worker ES module. `npm test` checks the room API against an in-memory SQLite database and runs deterministic gameplay/pathfinding checks. Apply `drizzle/0000_arcade_rooms.sql` to a D1 database named `DB` before deploying the Worker (`worker/index.js` is the template; use the built `dist/server/index.js`). No API keys are shipped in the client. Room tokens are generated server-side.

All graphics and sound effects are original procedural assets, not extracted from any other game.

Enemy routes use A* pathfinding, with breaching costs, dynamic congestion and alternate attacks on the core. Special enemies include Hunters, Gunners and Breachers. Dense maps include breakable masonry bands, reinforced steel, water, vegetation and ice.

Weapon tiers have distinct visible armor and cannon models. The campaign starts with four lives, six core health points and guaranteed early upgrade drops. From sector 7 the core has 8 to 12 health points, and starting straight at a later sector gives a tank with matching upgrades.

Enemy spawn locations are unmarked and randomized along the northern edge. Enemies choose randomized breach or flank routes, occasionally make short detours, and actively shoot through masonry along their planned paths. A cannon impact clears a two-block-wide row of destructible terrain when both blocks exist. Movement and projectile collision use separate oriented hull footprints.

Held direction keys use last-pressed priority, automatically falling back when released. Steering aligns to tile seams when safe, with a rotation-independent terrain collision footprint and consistent front-layer wall damage. Every collected supply produces an original retro sound on both online clients.

The original arcade sound bank is synthesized from quantized pulse waves and clocked noise, including distinct brick and metal hits, pickups, explosions, ricochets and a quiet motor loop. Recent numbered sound cues are synchronized to co-op guests independently of the host’s mute setting.

Sector opening audio now plays at every stage, with an original two-voice arcade fanfare. Movement uses a rotation-stable rounded terrain footprint, direct turns, and corner assistance only when blocked. Speed starts at 104 field units per second and can be improved independently of weapons to 120, 136 and 152; upgrades carry across sectors and lose one level on destruction.

First-time players choose a public nickname. Clear times count active gameplay, freeze at completion, and are submitted to shared D1 leaderboards grouped by sector and solo/co-op mode. Each name/team keeps its best time; co-op submissions require host room credentials. These are community-reported browser times, not server-verified competitive records. Apply both SQL migrations when self-hosting.

The right-hand leaderboard stays visible during play, tracks sector and mode transitions, follows the sector chosen on the home screen, and refreshes after a clear or every 15 seconds.

Rebalanced waves start at 11 enemies (15 in co-op), and grow by three per sector up to sector 6 (sectors 1 to 6 must keep their maps and waves, because times already exist for them; a test guards this). Sectors 7 to 50 go from 24 to 40 enemies, with 5 to 9 on the field at once. Enemy movement and firing accelerate, close-range tanks take opportunities to shoot at players, and supply drops/automatic lives are less frequent. Times from before the rebalance are kept on the server under the ruleset `previous`; the page shows the current ones.

Enemies now turn toward a player before taking a shot, hold their facing during recoil, and use independent randomized aiming intervals. Their ordinary wall-breaching and core-directed routes remain intact; co-op guests render aiming and firing tanks at the authoritative position.

The page never scrolls: on a computer the battlefield and side panel fit the window, and on phones the battlefield sits between the thumbs, or above them when the phone is held upright.
