# Aanscharius home control - chat handoff

**17 December 2026, 18:47 CET.** Resume in the `degraeve-home` checkout
(`jeedee23/degraeve-home`), not the separate Niimbot-labels checkout.
Use English or Dutch. The dashboard labels are Dutch.

## Start here

The owner is considering the hardware design. **Discuss it first.** Ask what
changed after sleeping on it, especially whether the Pi 4 8 GB was found.
Use interactive multiple-choice questions with an Other option when useful.
Do not treat this handoff as approval to install, wire, commit or deploy.

1. Read [Electronics, controls and software, revision 00](./electronics-controls-software-2026121700.md)
   for the proposed architecture, sample inventory and bench tests.
2. Read [Website structure 03](./structure-2026121703.md) and
   [active configuration](./home.json) for current navigation.
   These supersede older examples in [STARTUP.md](./STARTUP.md).
3. Check the local worktree first. The last dashboard change before this
   documentation was `e6445e3`. No Pi services, firmware or hardware inventory
   were created.

## Working today

- [aanscharius.com](https://aanscharius.com) is a public, smartphone-first
  browser dashboard. No Enter screen. Start has Huis, Tuinhuis, Buitenhuis
  and configurable shortcuts. Lighting controls are disabled examples.
  No live device data or private control APIs are on the public site.
- [Ladekasten](https://aanscharius.com/tuinhuis/ladekasten) is reachable from
  Start, Tuinhuis and Werkplaats. It and `/werkplaats-tuinhuis/ladenbeheer`
  redirect to the existing Cloudflare Access-protected drawer app. This is
  not a migration. Leave `www.aanscharius.com` and mail records untouched.
- Pushes to `main` trigger Cloudflare Workers Builds (`node build.mjs`,
  then `npx wrangler deploy`). Only `dist` is served. The build uses
  [index.html](./index.html), [CSS](./css/style.css) and
  [navigation.js](./jscript/navigation.js). Do not edit generated files.
- For a navigation change, create a **new** `structure-YYYYMMDDNN.md` and
  matching full JSON snapshot. Start at `00` each local day, keep old pairs,
  validate against [the schema](./home.schema.json), copy the newest JSON
  byte for byte to `home.json` and update STARTUP. Hardware documents have
  their own revision sequence. No website revision for hardware notes.

## Proposed next discussion

The Pi 4 (8 GB preferred, 4 GB fallback) is the local server, not the radio
master. USB serial connects it to ESP-000. That ESP32 uses a separate
bidirectional UART to a Mega and ESP-NOW to satellites. Satellites may use
3.3 V I/O directly or a paired Arduino with suitable level conversion.
Tailscale and optionally RustDesk are for administration. Plan for local
operation without internet; no router port forwarding to ESP32s.

Start the **actual inventory** one room at a time, e.g. Huis > Living >
Living licht. Confirm real circuits, physical switches, dimming, feedback
and behavior during outages before assigning board IDs or pins. The sample
names are not confirmed wiring. Identify exact boards and OS before choosing
software. Keep remote controls private and test a low-voltage prototype first.

## Separate drawer project

Live edits can update `jeedee23/Niimbot-labels` independently. Fetch and
inspect before editing; do not overwrite live data or apply old inventory
stashes automatically.
