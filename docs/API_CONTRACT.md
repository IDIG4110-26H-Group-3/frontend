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

| Method | Path            | Body                          | Response |
| ------ | --------------- | ----------------------------- | -------- |
| GET    | `/rooms`        | –                             | `Room[]` |
| GET    | `/devices`      | –                             | `Device[]` |
| POST   | `/devices`      | `{ name, type, roomId }`      | `Device` (201) |
| PATCH  | `/devices/{id}` | `{ enabled?, name?, roomId? }`| `Device` |
| DELETE | `/devices/{id}` | –                             | `204` |

`Room`: `{ id, name }`
`Device`: `{ id, name, type, roomId, online, enabled, batteryLevel (0–100 or null), stateText, lastSeen }`
`type`: `SMOKE_GAS_DETECTOR | WATER_LEAK_SENSOR | SMART_LOCK | MOTION_LIGHT | CLIMATE_SENSOR | CAMERA`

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
