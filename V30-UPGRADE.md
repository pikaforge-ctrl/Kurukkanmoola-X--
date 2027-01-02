# Kurukkanmoola X — V30 Living Souls

Base: V29 main (c7d6f0188d13a0b5838db732c5e213ea6b7311ad). Existing world, controls, vehicles, economy, missions, multiplayer transport and voice systems remain in place.

## Changes

- Existing village residents retain deterministic names and IDs and gain individual ages, sociability, worship preferences, daily prayer windows and six evolving needs/emotion values. Existing hunger, fatigue, trust, loneliness, family connections, bus travel, work and day/night routines remain active.
- Hostile incidents increase fear and anger; recurring NPC conversations develop bounded, persisted affinities. The conversation dialog offers Malayalam/English replies about the day, encouragement and apologies, in addition to existing cues and directions. No external AI service or audio generation is required.
- Residents with a worship preference choose the closest matching temple, church or mosque. Walkers target its approach through the existing pavement graph; nearby eligible residents walk collision-checked final approaches. Moving traffic blocks final worship movement on road surfaces. A resident must reach the approach and remain there for five seconds before a private wish is queued. The animation is a quiet prayer gesture at the entrance, not a denomination-specific ritual or interior sequence. Residents without a worship preference do not visit automatically.
- Each simulated resident can have one unanswered wish, with at most one recorded prayer per resident per town day. Needs determine the text: food, rest, companionship, courage or hope. The prayer queue survives reload and synchronizes in bounded batches. The server keeps a separate account-scoped SQLite/libSQL ledger with idempotent inserts and single-use decisions.
- God Mode is a standalone display at /souls.html. It shows the most recent 500 entries (pending first) in the selected account's simulated village, with Malayalam and English, time in game days, location, name and status. Granting reduces the related need and raises happiness/hope; creating an opportunity schedules an eligible meal, rest or social interaction before the relevant need is relieved. Changes affect simulated NPC stats only; they never modify real player cash, missions or score.
- Existing 5-second resident decision interval and proximity-based animation are retained. Affinity memory is limited to four recent contacts. Outcome polling is every 30 seconds; prayer submissions are bounded to eight per batch. No per-frame network request or external model call.

## God Mode setup

1. Register/sign in to your existing game account first. Do not allowlist an unclaimed username.
2. On your Node server or hosting platform, set the environment variable `KX_SOUL_ADMINS` to your existing lowercase game username (comma-separated if there are several authorized accounts). Restart the server.
3. Sign in again. Open Pause → Living Souls · God Mode, or open `/souls.html` in a new tab on the same game server.
4. Explore near a temple, church or mosque during a resident's morning/evening prayer window, or use the existing time-of-day control. Once someone arrives and prays, refresh the panel. Select Grant wish or Create opportunity. The running game receives outcomes during the next sync.
5. For public hosting, keep existing account storage and session configuration. Do not put credentials into the repository. Only existing signed-in, allowlisted accounts can list and resolve their own fictional village's wishes. Guests may accumulate wishes but have no admin access.

## Validation

Executed on Node 24 with repository files retrieved at the pinned V29 commit:
- 26 passing tests across living-souls, village persistence, accounts, gameplay controls, economy/HTTP restart, mission payouts, fleet LAN timing, startup and voice packet tests.
- Multiplayer seat conflicts, capacity, motion and route checks passed (`node tests/rides.mjs`).
- New tests cover deterministic identities, diversity of worship preferences, prayer window/target selection, real arrival and waiting, blocked paths, bounded emotional/relationship changes, opportunity completion, duplicate submission, decision replay, logout and account isolation.
- Syntax checked all edited JavaScript modules.

The full WebGL world, frame-rate profiling, all asset-dependent tests, the cloud libSQL deployment and complete end-to-end multiplayer play were not run in this checkout. It contains the source/test subset downloaded from GitHub rather than the full 3D asset tree. The existing simulation remains partly client-side and the server trusts the client's arrival report, so the feature is not a shared authoritative multiplayer NPC world or anti-cheat mechanism. Crowd extras (metro, interior and city scenery) still use their existing systems; V30 targets residents managed by the village community controller. A human playtest should verify approach routes, gestures, conversation and the dashboard in the complete game before production deployment.
