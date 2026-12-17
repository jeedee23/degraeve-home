# Aanscharius home dashboard

**Current structure:** [2026121703](./structure-2026121703.md) and its
[configuration](./structure-2026121703.json) supersede the original examples
below. The landing page now starts with Huis, Tuinhuis and Buitenhuis.
Use the dated revision process instead of editing `home.json` independently.

**Electronics and controls:** [Hardware and software baseline, revision 00](./electronics-controls-software-2026121700.md)
describes the Pi 4, ESP32 master, Arduino Mega, satellites and first bench tests.

Start at **aanscharius.com**. Choose a function to see it across the home,
or choose a room to narrow the view. For example, **Thuis > Verlichting**
lists lighting by room. **Thuis > Tuinhuis > Verlichting** opens just the
workshop lighting. Neither tap switches anything on.

The public preview implements navigation only. **Instellingen**, device
connections and inventory access are not enabled. [home.json](./home.json) is the active configuration.
[home.schema.json](./home.schema.json) describes its structure for VS Code and
the future save service.

## Cloudflare Workers Builds

Run `node build.mjs` from the repository root. [index.html](./index.html) is
the shared page template. The build inserts navigation and tiles from the
active configuration, then copies [css/style.css](./css/style.css) and
[jscript/navigation.js](./jscript/navigation.js). Preview `dist` with
`npx wrangler dev`. Navigation links work without JavaScript.

Connect `jeedee23/degraeve-home`, branch `main`, project `degraeve-home`.
Use the repository root, build command `node build.mjs` (Node 22.14 or newer)
and deploy command `npx wrangler deploy`. Only generated `dist` assets are served.
Test the workers.dev address first. After approval, add `aanscharius.com`
under Settings > Domains & Routes > Custom Domain. Leave `www` unchanged.
Pushes to `main` trigger builds once the GitHub connection is enabled.
The public preview displays room and function names. Before adding private
data or controls, protect all entry points including preview URLs with Access.

## Starting layout

| Landing page | Buttons in display order |
| --- | --- |
| Start | Huis, Tuinhuis, Buitenhuis, Living licht, Zonnepanelen, Batterij, Ladekasten |
| Tuinhuis | Werkplaats, Ladekasten, Verlichting, Verwarming, Compressor, Laser, CNC |
| Tuinhuis > Werkplaats | Ladekasten |

All **Ladekasten** buttons use `/tuinhuis/ladekasten`. The build generates
Cloudflare redirects for this path and its old alias from `applications.drawers`.
The existing drawer app still handles sign-in and inventory on its own domain.
Its PC-first layout accommodates inventory editing and USB printing.

Keep **Thuis**, **Terug** and, for authorized editors, **Instellingen** in
the header, outside the configurable tile list. Even an empty page must have
a way back. On a wall tablet the default start page can be Tuinhuis; the
Thuis button still leads to `home`.

## Settings screen

Each section edits a draft. Show a preview of the affected pages and a
summary of changes before **Opslaan**. **Annuleren** discards the draft.
No settings change should issue a device command.

| Section | Fields and behavior |
| --- | --- |
| Algemeen | `site.title` is the header. `domain` is a hostname, not a DNS control. `language` selects Dutch (`nl`) or English (`en`) for the interface. User-defined labels stay as entered. |
| Voorkeuren | `preferences.startPage` selects a page. `theme`: system, light or dark. `tileSize`: small, medium or large. `touchKeyboard` enables touch input. `idleReturnMinutes` returns to the start page after inactivity; zero disables it. Never discard a draft on timeout. `temperatureUnit` and `energyUnit` control display only. These are shared defaults in version 1. |
| Startpagina's | `pages` lists named screens. Edit `label`, select multiple buttons and drag them into order. The `tiles` list stores that order. Removing a placement does not delete the button. |
| Ruimtes | `areas` maps each room or zone to a `label` and one dedicated `page`. Offer **Nieuwe ruimte** with a name, parent page and multiple existing functions. |
| Functies | `functions` holds each `label` and the selected `areas`. An empty list means a home-wide function, not every room. Offer **Nieuwe functie** alongside existing choices for custom entries. |
| Knoppen | `tiles` defines the `type`, `target` and `icon` once. Inherit the target's label. `visible` defaults to true; false hides all placements. Optional `roles` narrows who can see the tile. Select several destination pages or create a new one. |
| Koppelingen | `integrations` stores a display `label` and an HTTPS `url` for each external app. Allow testing the link separately from saving it. Never store credentials or private access tokens in a URL. |
| Toepassingen | `applications` defines each internal section by `label`, site-relative `path` and preferred `format` (`phone` or `pc`). Layout does not determine hosting or access. |
| Toegang | `access.viewRoles` permits viewing and `settingsRoles` permits editing. The example gives admin and viewer access to pages, but only admin can change settings. These are proposed roles, not user accounts. |
| Beheer | Show the saved revision, export JSON, import into a draft, compare versions and restore a previous revision. `version` identifies the data format, not the save revision. Reject unknown versions rather than guessing. |

### How buttons resolve

| Type | Target collection | On tap |
| --- | --- | --- |
| `area` | `areas` | Open the area's page with that room selected. |
| `page` | `pages` | Open a named page, for example an energy overview. Use the destination's room context, not the previous page's. |
| `function` | `functions` | Open the room-specific view or the overview of assigned rooms. |
| `status` | `functions` | Show a read-only detail view, including last update time. |
| `link` | `integrations` | Open the external HTTPS destination. |
| `application` | `applications` | Navigate within the site, keeping Start and Terug available. |

Pages not assigned to an area are overview pages. Determine context from
the page itself, including on direct visits. Unconnected functions show
**Niet gekoppeld**. Never substitute zero for missing energy data or imply a
machine is off because its controller is unreachable.

## Worked examples

### Add a room: Garage

1. In **Ruimtes**, choose **Nieuwe ruimte**, enter `Garage` and choose **Thuis**.
2. Select **Verlichting** and **Verwarming**. Preview the room, then save.
3. The editor creates the following entries in their respective collections:

   | Key | Value |
   | --- | --- |
   | `pages.garage` | `{"label":"Garage","tiles":["lighting","heating"]}` |
   | `areas.garage` | `{"label":"Garage","page":"garage"}` |
   | `tiles.garage` | `{"type":"area","target":"garage","icon":"house"}` |

   Append `garage` to `pages.home.tiles`, `functions.lighting.areas` and
   `functions.heating.areas`. Keep the existing Tuinhuis assignments.
   Save all changes together. No duplicate lighting definition is needed.

### Add a function: Ventilatie

1. In **Functies**, enter `Ventilatie` and select **Tuinhuis**.
2. Create `functions.ventilation` as `{"label":"Ventilatie","areas":["tuinhuis"]}`
   and `tiles.ventilation` as `{"type":"function","target":"ventilation","icon":"fan"}`.
3. Append `ventilation` to `pages.tuinhuis.tiles`. Also select **Thuis**
   if a home overview shortcut is useful. This adds navigation, not hardware.

### Add a landing page: Energie

Create `pages.energy` with `{"label":"Energie","tiles":["solar","battery"]}`.
Create `tiles.energy` with `{"type":"page","target":"energy","icon":"sun"}`.
Place `energy` on `pages.home.tiles`. Remove the two individual home shortcuts
if desired; their definitions stay available on Energie.

## Validation and saving

Keep IDs stable when renaming labels. Use lowercase letters, digits and
hyphens, starting with a letter. For now edit the JSON directly in VS Code;
the local schema provides structural checks. The following checks also need
to run in the future save service, because the schema cannot resolve IDs:

- Keep `home` and the chosen start page. Resolve every tile placement, target,
  area assignment and area page. Reject duplicate room ownership of a page.
- On room pages, only offer functions assigned to that room. Before deletion,
  list affected pages and require reassignment or removal of references.
- Restrict tile and editor roles to allowed viewers. Retain an administrator
  with settings access. Resolve identities and permissions on the server;
  hidden buttons are not authorization.
- Parse destinations as HTTPS URLs without embedded credentials. Reject
  invalid imports with the field path and reason. Keep the last valid file.
- Read the current GitHub file revision with the configuration. On save,
  verify permission, validate the entire draft and write one commit conditional
  on that revision. If it changed, preserve the draft and show a comparison.
  Restore by saving a validated prior version as a new commit.

## Rollout checklist

- [ ] Render the two example pages locally. Test both drawer shortcuts, room
  filtering, touch navigation, direct page visits and unavailable data.
- [ ] Confirm the controller, local operation during internet outages, users
  and role assignments. Keep live readings separate from configuration.
- [ ] Test a protected Cloudflare staging site before attaching the domain.
  Review existing DNS and mail records, configure Access for pages and APIs,
  verify signed-out and viewer behavior, then attach `aanscharius.com` only
  after approval. Retain the previous DNS settings and deployment for rollback.
- [ ] Add Settings with preview, validation, conflict handling, export and
  restore. Keep service credentials outside Git and the browser.
- [ ] Connect read-only telemetry first. Use a private controller connection,
  not publicly exposed device ports. Show offline and stale readings explicitly.
- [ ] Treat future actions as a separate design requiring server-side permissions,
  limits and confirmation. Version 1 has no action tiles or equipment commands.
