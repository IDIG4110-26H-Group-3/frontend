# API contract (frontend ⇄ Kotlin backend)

Base URL is `VITE_LOCAL_API_URL` or `VITE_CLOUD_API_URL`, e.g.
`http://skyhigh-server:8080/api`. Both backends expose the same API.

- JSON everywhere, camelCase field names.
- Dates are ISO-8601 strings in UTC, e.g. `"2026-09-25T18:42:00Z"`.
- Every endpoint except `/health` and `/auth/login` requires
  `Authorization: Bearer <token>`. Return **401** if missing/expired; the
  frontend then sends the user to the login screen.
- Errors: status code plus `{ "message": "Readable reason" }`. Use 400/422 for
  validation (the message is shown to the user), 404 for unknown ids.

The TypeScript source of truth for every shape is in `src/data/model/dto/`.

## Health

| Method | Path      | Response |
| ------ | --------- | -------- |
| GET    | `/health` | `200` with any body. Must be fast; used to pick local vs cloud. |

## Auth

| Method | Path           | Body                     | Response |
| ------ | -------------- | ------------------------ | -------- |
| POST   | `/auth/login`  | `{ email, password }`    | `{ token, user: User }` (401 on wrong credentials) |
| POST   | `/auth/logout` | –                        | `204` |
| GET    | `/auth/me`     | –                        | `User` |

`User`: `{ id, name, email, role: "OWNER" | "RESIDENT" | "GUEST" }`

## House

| Method | Path                    | Body               | Response |
| ------ | ----------------------- | ------------------ | -------- |
| GET    | `/house`                | –                  | `HouseStatus` |
| PUT    | `/house/mode`           | `{ mode }`         | `HouseStatus` |
| GET    | `/house/activity?limit=6` | –                | `ActivityEntry[]`, newest first |

`HouseStatus`: `{ address, mode: "HOME"|"AWAY"|"NIGHT", armed, entrySensorsClosed, entrySensorsTotal }`
`ActivityEntry`: `{ id, text, tone: "danger"|"warning"|"success"|"info", timestamp }`

## Rooms and devices

| Method | Path                 | Body                            | Response |
| ------ | -------------------- | ------------------------------- | -------- |
| GET    | `/rooms`             | –                               | `Room[]` |
| POST   | `/rooms`             | `{ name }`                      | `Room` (201) |
| GET    | `/devices`           | –                               | `Device[]` |
| GET    | `/devices/available` | –                               | `AvailableDevice[]` |
| POST   | `/devices`           | `{ networkId, name, roomId }`   | `Device` (201) |
| PATCH  | `/devices/{id}`      | `{ enabled?, name?, roomId? }`  | `Device` |
| DELETE | `/devices/{id}`      | –                               | `204` |

`Room`: `{ id, name }`
`Device`: `{ id, name, type, roomId, online, enabled, batteryLevel (0–100 or null), stateText, lastSeen }`
`AvailableDevice`: `{ networkId, name, type, address (or null) }`
`type`: `SMOKE_GAS_DETECTOR | WATER_LEAK_SENSOR | SMART_LOCK | MOTION_LIGHT | CLIMATE_SENSOR | CAMERA`

### Adding devices from the network

The backend keeps track of the devices and sensors it can see on the home
network. `GET /devices/available` returns the ones that are **not registered
yet**; the "Add device" dialog lists them and the user picks one.

```json
[
  { "networkId": "a4:c1:38:2f:01:9e", "name": "Aqara water leak sensor", "type": "WATER_LEAK_SENSOR", "address": "192.168.1.41" },
  { "networkId": "00:17:88:6a:2d:f0", "name": "Netatmo climate sensor", "type": "CLIMATE_SENSOR", "address": null }
]
```

- `networkId`: stable id of the physical device (MAC address, emulator id, …).
  It is sent back in `POST /devices`, so it must be unique and URL-safe.
- `name`: what the device calls itself. Shown in the list and suggested as the
  default name.
- `address`: optional, shown to tell two identical devices apart.
- Devices with a `type` the frontend doesn't know are hidden (not an error).
- This call may take a moment (the frontend waits up to the normal request
  timeout, 8 s). Return what is known so far rather than blocking on a long scan.

`POST /devices` with `{ "networkId": "a4:c1:…", "name": "Kitchen leak sensor", "roomId": "kitchen" }`
registers it. The backend takes `type` from the network device. Reply **422**
with a message if the `networkId` is unknown or already registered. After that
the device must no longer appear in `/devices/available`. After a
`DELETE /devices/{id}` it should show up there again.

Register `/devices/available` before `/devices/{id}` in the router, so
`available` isn't read as a device id.

### Creating rooms

In the "Add device" dialog the user can pick an existing room or type a new
room name. For a new name the frontend first calls `POST /rooms` with
`{ "name": "Bedroom" }` and then `POST /devices` with the returned `id`.

- The backend creates the room `id`. Any unique string works.
- Reply **422** with a message for an empty name or a duplicate name
  (case-insensitive). The message is shown in the dialog.
- The frontend never creates a room whose name already exists in
  `GET /rooms`; it reuses that room instead.

`stateText` is a short display string the backend builds from the latest
reading ("Locked", "21.4 °C · 41 %", "Motion 2 min ago"). PATCH on an offline
device should fail with 503 and a message.

## Rules

| Method | Path          | Body                              | Response |
| ------ | ------------- | --------------------------------- | -------- |
| GET    | `/rules`      | –                                 | `Rule[]` |
| POST   | `/rules`      | `{ trigger, actions[], priority }`| `Rule` (201) |
| PATCH  | `/rules/{id}` | `{ enabled }`                     | `Rule` |
| DELETE | `/rules/{id}` | –                                 | `204` (400 for predefined rules) |

`Rule`: `{ id, trigger, actions: string[], enabled, kind: "PREDEFINED"|"CUSTOM", priority: "CRITICAL"|"NORMAL" }`

Rules are **executed by the backend** (on the local server for critical ones),
never by the frontend.

## Alerts and notification channels

| Method | Path                           | Body          | Response |
| ------ | ------------------------------ | ------------- | -------- |
| GET    | `/alerts`                      | –             | `Alert[]` (exclude DISMISSED) |
| PATCH  | `/alerts/{id}`                 | `{ status: "ACKNOWLEDGED" | "DISMISSED" }` | `Alert` |
| POST   | `/alerts/acknowledge-all`      | –             | `Alert[]` |
| GET    | `/notification-channels`       | –             | `NotificationChannel[]` |
| PATCH  | `/notification-channels/{type}`| `{ enabled }` | `NotificationChannel` |

`Alert`: `{ id, title, description, severity: "CRITICAL"|"WARNING"|"INFO", status: "OPEN"|"ACKNOWLEDGED"|"DISMISSED", createdAt, deviceId (or null), correlatedSensorCount }`
`NotificationChannel`: `{ type: "PUSH"|"EMAIL"|"SMS"|"EMERGENCY_CALL", enabled }`

## Analytics

| Method | Path                 | Response |
| ------ | -------------------- | -------- |
| GET    | `/analytics/summary` | `AnalyticsSummary` |

```json
{
  "anomalyDays": [{ "label": "Mon", "eventCount": 12, "flagged": false }],
  "anomalyNote": "Wednesday's spike matched …",
  "maintenance": [{ "deviceId": "d4", "deviceName": "Kitchen smoke detector", "detail": "About 3 days of battery left", "batteryLevel": 12 }],
  "energyTips": ["Lower the thermostat by 2 °C after 10 PM …"],
  "wellness": { "activityScore": 84, "detail": "…" }
}
```

## Realtime stream (Server-Sent Events)

`GET /stream?token=<token>` with `Content-Type: text/event-stream`.
Each message's `data:` line is one JSON object:

```
data: {"type":"DEVICE_UPDATED","payload":{...Device}}
data: {"type":"DEVICE_REMOVED","payload":{"id":"d3"}}
data: {"type":"ALERT_CREATED","payload":{...Alert}}
data: {"type":"ALERT_UPDATED","payload":{...Alert}}
data: {"type":"HOUSE_UPDATED","payload":{...HouseStatus}}
data: {"type":"ACTIVITY","payload":{...ActivityEntry}}
```

Send one whenever sensor state changes (from polling the emulators), when an
alert is raised or changes status, and when house mode changes. Send a comment
line (`: ping`) every ~20 s to keep proxies from closing the connection. The
frontend reconnects automatically with backoff.
