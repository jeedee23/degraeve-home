# Aanscharius: electronics, controls and software

**17 December 2026, 18:42 CET | Revision 00 | Design baseline, not an installation record**

The Raspberry Pi runs the home server. One ESP32 coordinates the hardware
network. An Arduino Mega handles local I/O alongside that ESP32. Other
ESP32s serve individual locations and can have an Arduino of their own.
The browser is a way to operate the system, not a requirement for a physical
light switch to work.

This document complements [the dashboard structure](./structure-2026121703.md).
Hardware revisions use `electronics-controls-software-YYYYMMDDNN.md`, with
`NN` starting at `00` each local day, independently of website revisions.

## 1. System layout

```text
Family browser (remote) -- Cloudflare Access -- Cloudflare Tunnel --+
Family browser (LAN)  ---- local web interface ---------------------+-- Raspberry Pi 4
Administrator         ---- Tailscale, optional RustDesk GUI --------+        |
                                                                       USB serial
                                                                            |
Arduino Mega 2560 (ARD-000) <==== bidirectional UART ====> ESP32 master (ESP-000)
                                                                            |
                                                                     ESP-NOW radio
                                           +----------------+---------------+
                                           |                |               |
                                        ESP-001          ESP-002         ESP-003
                                           |                |               |
                                          UART          direct I/O         UART
                                           |             (3.3 V)            |
                                        ARD-001                          ARD-003
                                        Nano/Uno                         Mega 2560
```

The satellite numbers illustrate possible combinations, not installed devices.
Commands travel down the diagram; acknowledgements, measurements and actual
state travel back. The Pi connects directly to the master over USB, not over
Wi-Fi. The master communicates directly with the Mega even when the Pi is off.

## 2. Hardware choices

| Component | Baseline | Still to confirm |
| --- | --- | --- |
| Home server | Raspberry Pi 4, **8 GB preferred**. A 4 GB Pi 4 is the fallback. Older Pis are available for testing. | Locate the board, check power supply, cooling, storage and USB boot support. |
| Network and storage | Wired Ethernet, DHCP reservation, preferably an SSD. | LAN address, storage capacity, backup location and power-loss recovery. |
| `ESP-000` | Single ESP32 master. USB serial to Pi, separate hardware UART to `ARD-000`, ESP-NOW to satellites. | Exact board, USB bridge or native USB, available UARTs, pins and reset behavior. |
| `ARD-000` | Arduino Mega 2560 for 5 V I/O and local logic. Prefer `Serial1` for the master link, leaving `Serial` for diagnostics. | Pin allocation and independent power arrangement. |
| Satellites | ESP32 alone for compatible 3.3 V I/O, with a Nano/Uno for smaller 5 V installations, or with a Mega for more I/O. | Select per location after inventory, not one board per dashboard tile. |

Use matching numeric suffixes for a physically paired ESP32 and Arduino.
Keep IDs stable if the room name changes. A satellite without an Arduino
needs no corresponding `ARD` entry. A single node can serve several functions.

**Electrical boundary:** UART provides communication, not voltage conversion.
Verify the actual logic levels of both boards. Use appropriate level translation
for the two UART directions; never feed a 5 V TX signal directly into an
ESP32 RX pin. Cross TX and RX and provide a common reference for non-isolated
UART. Some Nano/Uno boards share the only hardware UART with USB programming.
Check this before assigning pins. Test that disconnecting or rebooting the Pi
does not remove power from or reset controllers required for local operation.

## 3. Communication and state

| Link | Responsibility |
| --- | --- |
| Browser to Pi | REST for initial state and requests; WebSocket for updates, availability and last-seen times. The server checks authorization and allowed values. |
| Pi to master | Bidirectional USB serial. One Pi service owns the port and routes messages between the application and the hardware network. |
| Master to satellites | ESP-NOW in a star topology. Use a common radio channel, paired peers and encrypted unicast where supported. No individual public IPs or port forwarding. |
| ESP32 to Arduino | Bidirectional hardware UART. The Arduino reads inputs, handles essential local behavior and reports the resulting state. |

The USB link lets the ESP32 radio operate on a fixed ESP-NOW channel without
joining the home Wi-Fi network. Check coverage, interference and supported
peer counts on the selected hardware before finalizing the layout.

### First protocol decisions

- Use a common message vocabulary across USB serial, UART and ESP-NOW:
  `command`, `ack`, `state`, `measurement`, `heartbeat` and `error`.
- Include protocol version, source, destination, message ID, function/channel
  and payload. Replies reference the request ID. Define framing, integrity
  checks, baud rates, retry limits and timeouts during bench testing.
- An acknowledgement confirms receipt, not the physical result. Show a
  requested value as pending until a state report arrives. Distinguish a
  controller's output setting from an independently measured result.
- Prefer explicit requests such as `set brightness to 40%` over `toggle`.
  Deduplicate retries. After reconnecting, read current state before issuing
  new commands; do not replay stale requests.

**Living licht example:** the browser requests 40% for Plafond. The Pi looks
up the assigned node and channel. The master forwards the request to that
satellite, which either handles it locally or passes it to its Arduino.
The state report returns to the Pi and updates all open browsers. A physical
switch produces the same state report without needing the browser.

## 4. Raspberry Pi software

Proposed stack, subject to a bench test on the selected Pi:

| Software | Role |
| --- | --- |
| Raspberry Pi OS, preferably 64-bit | Base system. Add a lightweight desktop for graphical maintenance if needed. |
| Node.js | Local web interface, REST and WebSocket API, serial bridge and automation rules. |
| Mosquitto (MQTT) | Optional local exchange between Pi services. Not required on ESP-NOW nodes and not a substitute for UART. |
| SQLite | Local event history, measurements and last reported states with timestamps. Define retention and backups. |
| `cloudflared` | Outbound tunnel for approved remote web access. No inbound router ports. |
| Tailscale | Private administrative access to the Pi, separate from family dashboard access. |
| RustDesk | Optional remote GUI over Tailscale. Verify ARM64, display server, headless operation and direct connectivity before relying on it. |
| `systemd` | Start and supervise services without requiring a desktop login. |
| Git | Track source and configuration revisions. Review and deploy Pi services separately from the public website. |

## 5. Access and failure behavior

**Today:** the public dashboard is a navigation preview. Ladekasten redirects
to its existing protected application. No Pi, tunnel, device commands or
live telemetry are enabled by this document.

**Target:** use the same browser interface locally and remotely. Require
family authentication for private pages and APIs before connecting devices.
Cloudflare Access covers the remote path. The Pi must serve local assets and
provide a separately tested offline-capable authentication method for LAN use.
Neither Cloudflare login nor Tailscale should be required for physical controls.

| Failure to test | Expected behavior |
| --- | --- |
| Internet or Cloudflare outage | Local switches and controllers continue. LAN interface and Pi automation remain available without cloud dependencies. |
| Pi or USB link unavailable | Master, Mega and satellites retain their essential local functions. Central history and remote control may be unavailable. |
| Master or ESP-NOW unavailable | Each satellite continues its own local logic; no cross-node operation is assumed. |
| UART or feedback lost | Mark affected channels unavailable or stale. Never infer an off state from silence. |
| Power restored | Apply the documented safe startup state for each channel, then reconcile actual states before enabling automation. |

Specify fallback behavior separately for each load. Lighting, heating and
workshop equipment do not necessarily have the same safe state. Keep required
local protective controls independent of the Pi, radio and web interface.

## 6. Inventory before firmware

Begin with locations and functions, then assign hardware. Record one row per
independently monitored or controlled channel:

| Location | Function | Channel | Input / output | Owner | Feedback | Offline behavior |
| --- | --- | --- | --- | --- | --- | --- |
| Huis / Living | Living licht | Plafond | Switch + dimmer | TBD | Reported brightness | Physical switch remains usable |
| Huis / Living | Living licht | Sfeerlicht | Switch + dimmer | TBD | Reported brightness | Physical switch remains usable |

These are examples from the UI, not confirmed wiring. For each device record
its ID, board variant, paired controller, supply and logic voltages, I/O
requirements, communication link, firmware revision and installation location.
Associate functions with **device ID + channel**, not with a public IP address.

Keep [home.json](./home.json) for navigation and presentation. Proposed future
files are `inventory/locations.json`, `inventory/devices.json`,
`inventory/functions.json` and `inventory/communication.json`. Keep actual
network assignments, credentials, keys and live records out of public builds.
Do not commit secrets to Git.

## 7. First bench test

1. Confirm the Pi 4 and exact ESP32/Mega board variants. Verify the Pi boots
   unattended and remains manageable over Tailscale. Test RustDesk separately.
2. Test two-way Pi USB serial and master-to-Mega UART with a low-voltage
   indicator and a pushbutton. Confirm a physical change reaches the Pi.
3. Add one ESP-NOW satellite. Repeat with and without a paired Arduino.
4. Exercise the failures above, including a Pi reboot and a duplicate message.
   Record measured timing, coverage and recovery behavior.
5. Only then finalize the protocol, channel assignments and hardware inventory.
