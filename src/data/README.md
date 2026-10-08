# `src/data` – connectivity / data layer

Everything the frontend knows about the backend lives in this folder: the JSON
shapes it expects, the HTTP and realtime clients, the local-vs-cloud
switching, and an in-browser mock backend used for demos.

This README is written for **backend developers**. If you implement what is
described here (and in [`docs/API_CONTRACT.md`](../../docs/API_CONTRACT.md)),
the frontend works against your server without any code changes. You only set
`VITE_USE_MOCK=false` and the backend URLs in `.env.local`.

---

## 1. Folder layout

```
src/data
├── model
│   ├── dto/          JSON shapes sent/received over the wire  ← the contract
│   └── domain/       Typed models used by the UI (dates as Date, enums narrowed)
├── remote
│   ├── config/
│   │   ├── ApiConfig.ts      Reads env variables (URLs, timeouts, mock on/off)
│   │   └── ApiEndpoints.ts   Every REST path in one place
│   ├── api/                  One interface + HTTP implementation per resource
│   ├── HttpClient.ts         fetch wrapper: base URL, auth header, timeout, errors
│   ├── ConnectionManager.ts  Chooses LOCAL / CLOUD / OFFLINE backend
│   ├── RealtimeClient.ts     Server-Sent Events client (GET /stream)
│   └── TokenStore.ts         Holds the bearer token (sessionStorage)
├── repository/       Maps DTO → domain and wraps calls in Result<T>
└── mock/             Emulated backend (same interfaces as remote/api)
```

Request path through the layers:

```
ViewModel ──► Repository ──► XxxApi (interface) ──► HttpClient ──► fetch(baseUrl + path)
                  │                 │                    ▲
                  │                 └─ MockXxxApi        │ baseUrl from ConnectionManager
                  │                    (when mocked)     │ token from TokenStore
                  ▼
          DTO → domain mapping (model/dto/*.ts: toDevice, toAlert, …)
```

`src/di/AppContainer.ts` wires this together. It picks `Http*Api` or `Mock*Api`
based on `VITE_USE_MOCK`. Nothing above the API layer knows which one is used,
or whether the local or the cloud backend answered.

---

## 2. General wire rules

| Rule | Detail |
| --- | --- |
| Format | JSON, **camelCase** field names, UTF-8. |
| Dates | ISO-8601 strings, preferably UTC: `"2026-09-25T18:42:00Z"`. Parsed with `new Date(...)`. |
| Nullable fields | Send an explicit `null` (e.g. `batteryLevel`, `deviceId`, `wellness`). Don't leave the field out. |
| Enums | Upper-case strings (`"SMART_LOCK"`, `"CRITICAL"`). `ActivityEntry.tone` is the only exception: it's lower-case (`"danger"`), but either case is accepted. |
| IDs | Strings. Numeric IDs must be serialized as strings (`"42"`, not `42`). |
| Auth | `Authorization: Bearer <token>` on every request except `/health` and `/auth/login`. |
| Request body | Only sent when there is one, with `Content-Type: application/json`. `POST /auth/logout` and `POST /alerts/acknowledge-all` have **no body**. |
| Empty response | `204 No Content` or an empty body are both fine for DELETE/logout. |
| Base URL | Paths are appended to the base URL with no slash in between, so the base URL must include any prefix: `http://host:8080/api` + `/devices`. A trailing slash on the base URL is stripped. |

### Kotlin type mapping (suggested)

| TypeScript (DTO) | Kotlin |
| --- | --- |
| `string` | `String` |
| `number` | `Int` / `Double` |
| `boolean` | `Boolean` |
| `T \| null` | `T?` (serialize nulls explicitly, e.g. `explicitNulls = true` in kotlinx.serialization) |
| `string` holding a date | `Instant` serialized as ISO-8601 |
| `"A" \| "B"` union | `enum class` |
| `T[]` | `List<T>` |

---

## 3. Data formats (DTOs)

The source of truth is [`model/dto/`](model/dto). Below each shape is an
example based on the mock database (`mock/MockDatabase.ts`).

### User – `UserDto.ts`

```json
{ "id": "u1", "name": "Navn Navnsen", "email": "owner@house.no", "role": "OWNER" }
```

- `role`: `OWNER | RESIDENT | GUEST`. Unknown values are treated as `GUEST`.

Login request and response:

```json
// POST /auth/login
{ "email": "owner@house.no", "password": "secret" }

// 200 OK
{ "token": "eyJhbGciOi...", "user": { "id": "u1", "name": "Navn Navnsen", "email": "owner@house.no", "role": "OWNER" } }
```

### House status and activity – `HouseDto.ts`

```json
{ "address": "Gatenavn 33", "mode": "AWAY", "armed": true, "entrySensorsClosed": 4, "entrySensorsTotal": 4 }
```

- `mode`: `HOME | AWAY | NIGHT`. Unknown values become `HOME`.
- Change the mode with `PUT /house/mode` and body `{ "mode": "NIGHT" }`. Respond with the updated `HouseStatus`.

```json
{ "id": "e1", "text": "Back door left unlocked for 15 min", "tone": "warning", "timestamp": "2026-09-25T18:42:00Z" }
```

- `tone`: `danger | warning | success | info`, which sets the colour of the line in the feed. Unknown values become `info`.
- `GET /house/activity?limit=N` returns entries **newest first**. The frontend asks for `limit=8` by default.

### Rooms and devices – `DeviceDto.ts`

```json
{ "id": "kitchen", "name": "Kitchen" }
```

```json
{
  "id": "d5",
  "name": "Climate sensor",
  "type": "CLIMATE_SENSOR",
  "roomId": "kitchen",
  "online": true,
  "enabled": true,
  "batteryLevel": 81,
  "stateText": "21.4 °C · 41 %",
  "lastSeen": "2026-09-25T18:41:00Z"
}
```

| Field | Meaning |
| --- | --- |
| `type` | `SMOKE_GAS_DETECTOR \| WATER_LEAK_SENSOR \| SMART_LOCK \| MOTION_LIGHT \| CLIMATE_SENSOR \| CAMERA` |
| `roomId` | Must match the `id` of a room from `GET /rooms`. |
| `online` | Is the device reachable by the backend right now? |
| `enabled` | Has the user switched it on or armed it? |
| `batteryLevel` | `0–100`, or `null` for mains-powered devices. Below 20 counts as low battery. |
| `stateText` | Short **display string** built by the backend from the latest reading (`"Locked"`, `"Motion 12 min ago"`). The frontend shows it as is. |
| `lastSeen` | Time of the last reading from the device. |

> ⚠️ An **unknown `type` throws**. One device with an unsupported type makes
> the whole `GET /devices` call fail in the UI. Add new types to `KNOWN_TYPES`
> in `DeviceDto.ts` and `DeviceType` in `domain/Device.ts` first.

#### Devices available on the network

`GET /devices/available` lists the devices and sensors the backend can see on
the home network that **aren't registered yet**. The "Add device" dialog loads
this list each time it opens, and again when the user clicks Refresh.

```json
{ "networkId": "a4:c1:38:2f:01:9e", "name": "Aqara water leak sensor", "type": "WATER_LEAK_SENSOR", "address": "192.168.1.41" }
```

| Field | Meaning |
| --- | --- |
| `networkId` | Stable, unique id of the physical device (MAC address, emulator id, …). Sent back when registering it. |
| `name` | What the device calls itself. Suggested as the default name, but the user can change it. |
| `type` | Same values as `Device.type`. Devices with an unknown type are **hidden from the list**, not treated as an error. |
| `address` | Optional network address, shown to tell identical devices apart. `null` if unknown. |

Requests:

```json
// POST /devices → 201 with the created Device
// The backend takes `type` from the network device, so it isn't sent.
{ "networkId": "a4:c1:38:2f:01:9e", "name": "Kitchen leak sensor", "roomId": "kitchen" }

// PATCH /devices/{id} → 200 with the updated Device (all fields optional)
{ "enabled": false }
```

- If `networkId` is unknown or already registered, reply **422** with a
  message. The message is shown in the dialog.
- Once a device is registered, leave it out of `/devices/available`. After
  `DELETE /devices/{id}` it should be listed again.
- Register the `/devices/available` route before `/devices/{id}`, so
  `available` isn't read as a device id.

#### Creating rooms

In the dialog the user can also type a **new room name** instead of picking an
existing room. The frontend then creates the room first and registers the
device in it:

```json
// 1. POST /rooms → 201 with the created Room (the backend picks the id)
{ "name": "Bedroom" }

// 2. POST /devices, using the new room's id
{ "networkId": "a4:c1:38:2f:01:9e", "name": "Bedroom leak sensor", "roomId": "room-7" }
```

- Reply **422** with a message for an empty or duplicate room name
  (case-insensitive). The message is shown in the dialog.
- If the typed name matches an existing room, the frontend uses that room and
  doesn't call `POST /rooms`.
- If step 2 fails, the room still exists. The dialog stays open, and a retry
  reuses the room instead of creating a second one.

### Rules – `RuleDto.ts`

```json
{
  "id": "r1",
  "trigger": "Smoke detected",
  "actions": ["Unlock all exits", "Notify fire department"],
  "enabled": true,
  "kind": "PREDEFINED",
  "priority": "CRITICAL"
}
```

- `kind`: `PREDEFINED | CUSTOM`. Anything other than `PREDEFINED` is treated as `CUSTOM`.
- `priority`: `CRITICAL | NORMAL`. Anything other than `CRITICAL` is treated as `NORMAL`.
- `trigger` and `actions` are free text. The UI suggests the values in
  `TRIGGER_OPTIONS` and `ACTION_OPTIONS` (`domain/Rule.ts`), so the backend
  should recognise at least those strings.
- Create: `POST /rules` with `{ "trigger", "actions", "priority" }`.
  Toggle: `PATCH /rules/{id}` with `{ "enabled": false }`.
- Rules are **executed by the backend**, never by the frontend.

### Alerts and notification channels – `AlertDto.ts`

```json
{
  "id": "a1",
  "title": "Smoke detected in the kitchen",
  "description": "Exits were unlocked and the fire department was notified.",
  "severity": "CRITICAL",
  "status": "OPEN",
  "createdAt": "2026-09-25T18:40:00Z",
  "deviceId": "d4",
  "correlatedSensorCount": 2
}
```

- `severity`: `CRITICAL | WARNING | INFO` (unknown → `INFO`).
- `status`: `OPEN | ACKNOWLEDGED | DISMISSED` (unknown → `OPEN`).
- `deviceId`: the device that raised the alert, or `null`.
- `correlatedSensorCount`: how many sensors agreed on the incident.
- `GET /alerts` should **leave out** `DISMISSED` alerts.
- Change status: `PATCH /alerts/{id}` with `{ "status": "ACKNOWLEDGED" }` or `{ "status": "DISMISSED" }`.

```json
{ "type": "EMAIL", "enabled": true }
```

- `type`: `PUSH | EMAIL | SMS | EMERGENCY_CALL`. It is also the path id:
  `PATCH /notification-channels/EMAIL` with `{ "enabled": false }`.

### Analytics – `AnalyticsDto.ts`

```json
{
  "anomalyDays": [{ "label": "Mon", "eventCount": 12, "flagged": false }],
  "anomalyNote": "Wednesday's spike matched a known delivery window.",
  "maintenance": [{ "deviceId": "d4", "deviceName": "Kitchen smoke detector", "detail": "About 3 days of battery left", "batteryLevel": 12 }],
  "energyTips": ["Lower the thermostat by 2 °C after 10 PM."],
  "wellness": { "activityScore": 84, "detail": "Daily activity is within the normal range." }
}
```

All fields are optional. Missing lists become `[]`, a missing note becomes `""`,
and `wellness` can be `null`.

---

## 4. Endpoint overview

All paths are defined in [`remote/config/ApiEndpoints.ts`](remote/config/ApiEndpoints.ts).
The full contract with status codes is in [`docs/API_CONTRACT.md`](../../docs/API_CONTRACT.md).

| Method | Path | Body | Returns | Called from |
| --- | --- | --- | --- | --- |
| GET | `/health` | – | any 2xx | `ConnectionManager` |
| POST | `/auth/login` | `LoginRequest` | `LoginResponse` | `AuthApi.login` |
| POST | `/auth/logout` | – | 204 | `AuthApi.logout` |
| GET | `/auth/me` | – | `User` | `AuthApi.me` |
| GET | `/house` | – | `HouseStatus` | `HouseApi.getStatus` |
| PUT | `/house/mode` | `{ mode }` | `HouseStatus` | `HouseApi.setMode` |
| GET | `/house/activity?limit=N` | – | `ActivityEntry[]` | `HouseApi.getActivity` |
| GET | `/rooms` | – | `Room[]` | `DeviceApi.getRooms` |
| POST | `/rooms` | `{ name }` | `Room` | `DeviceApi.createRoom` |
| GET | `/devices` | – | `Device[]` | `DeviceApi.getDevices` |
| GET | `/devices/available` | – | `AvailableDevice[]` | `DeviceApi.getAvailableDevices` |
| POST | `/devices` | `CreateDeviceRequest` | `Device` | `DeviceApi.createDevice` |
| PATCH | `/devices/{id}` | `UpdateDeviceRequest` | `Device` | `DeviceApi.updateDevice` |
| DELETE | `/devices/{id}` | – | 204 | `DeviceApi.deleteDevice` |
| GET | `/rules` | – | `Rule[]` | `RuleApi.getRules` |
| POST | `/rules` | `CreateRuleRequest` | `Rule` | `RuleApi.createRule` |
| PATCH | `/rules/{id}` | `{ enabled }` | `Rule` | `RuleApi.setEnabled` |
| DELETE | `/rules/{id}` | – | 204 | `RuleApi.deleteRule` |
| GET | `/alerts` | – | `Alert[]` | `AlertApi.getAlerts` |
| PATCH | `/alerts/{id}` | `{ status }` | `Alert` | `AlertApi.updateStatus` |
| POST | `/alerts/acknowledge-all` | – | `Alert[]` | `AlertApi.acknowledgeAll` |
| GET | `/notification-channels` | – | `NotificationChannel[]` | `AlertApi.getChannels` |
| PATCH | `/notification-channels/{type}` | `{ enabled }` | `NotificationChannel` | `AlertApi.setChannelEnabled` |
| GET | `/analytics/summary` | – | `AnalyticsSummary` | `AnalyticsApi.getSummary` |
| GET | `/stream?token=…` | – | SSE stream | `SseRealtimeClient` |

Write operations (POST/PUT/PATCH) **must return the updated object**. The UI
replaces its local copy with your response, so whatever you return is what the
user sees.

---

## 5. How API calls are handled – `HttpClient.ts`

Each request goes through these steps:

1. **Base URL.** Taken from `ConnectionManager`. If no backend has been chosen
   yet, it probes first. If neither backend is reachable, the call fails with
   `NETWORK` and no request is sent.
2. **Headers.** `Accept: application/json`, plus `Content-Type: application/json`
   when there is a body, and `Authorization: Bearer <token>` when signed in.
3. **Timeout.** The request is aborted after `VITE_REQUEST_TIMEOUT_MS`
   (default **8000 ms**).
4. **The response is turned into a result or an `AppError`:**

| Backend response | Frontend `AppError.kind` | What the user sees |
| --- | --- | --- |
| Network error / timeout | `NETWORK` | "Can't reach the house right now…" (and a new backend probe starts) |
| `401` | `UNAUTHORIZED` | Token is cleared and the user is sent back to the login screen |
| `404` | `NOT_FOUND` | "That item no longer exists…" |
| `400` / `422` | `VALIDATION` | **Your `message` text, shown as is** |
| Other non-2xx (500, 503, …) | `SERVER` | Generic "Something went wrong on the server…" |
| `204` or empty body | success | – |
| 2xx with JSON | success | parsed body |

Error body format:

```json
{ "message": "A device with that name already exists in this room." }
```

> Only `400`/`422` messages reach the user. To show a specific message (for
> example "Device is offline"), use 400 or 422. A `503` shows the generic
> server text.

> Any `401`, including on `/auth/login` with wrong credentials, signs the user
> out locally. That's expected on the login screen. Elsewhere, only return 401
> when the token is actually missing or expired. Use **403** for "signed in but
> not allowed" (for example a GUEST changing rules).

Repositories wrap every call in `runCatching` (`src/util/Result.ts`), so
ViewModels get a `Result<T>` (`{ ok: true, value }` or `{ ok: false, error }`)
and nothing above the repositories throws.

---

## 6. Authentication – `TokenStore.ts`

- `POST /auth/login` returns `{ token, user }`. The token is stored in
  `sessionStorage` (`smarthouse.token`), so it survives a reload but not
  closing the tab.
- After a reload the frontend calls `GET /auth/me` to restore the session.
  Any non-2xx there means signed out.
- `POST /auth/logout` is called on sign-out. The token is cleared locally even
  if this call fails.
- The token format doesn't matter to the frontend (JWT or random string). It
  only forwards the token.

---

## 7. Local first, cloud as fallback – `ConnectionManager.ts`

The same API is expected on two base URLs:

| Env variable | Backend | Probe timeout |
| --- | --- | --- |
| `VITE_LOCAL_API_URL` | SkyHigh server on the home network | `VITE_LOCAL_PROBE_TIMEOUT_MS` (1500 ms) |
| `VITE_CLOUD_API_URL` | Cloud backend for remote access | `VITE_REQUEST_TIMEOUT_MS` (8000 ms) |

How the backend is chosen:

```
GET {LOCAL}/health ok? ──yes──► LOCAL
        │ no
GET {CLOUD}/health ok? ──yes──► CLOUD
        │ no
        ▼
     OFFLINE
```

- The check runs at start-up, **every 30 s**, and right after any network
  failure. Parallel checks share one probe.
- `/health` must be **public** (no auth), **fast**, and return any 2xx. It is
  called often.
- Both backends must accept the **same token**, or the user has to sign in
  again when they leave the house. Use a shared signing key or a shared user
  store.

---

## 8. Realtime updates – `RealtimeClient.ts`

Live updates use **Server-Sent Events** on `GET /stream?token=<token>`.
`EventSource` can't send headers, so the token is passed as a **query
parameter**. Accept it there, on this endpoint only.

Response: `Content-Type: text/event-stream`. Each message is one `data:` line
holding a JSON object of type `RealtimeMessageDto`
([`model/dto/RealtimeMessageDto.ts`](model/dto/RealtimeMessageDto.ts)),
followed by a blank line:

```
data: {"type":"DEVICE_UPDATED","payload":{"id":"d5","name":"Climate sensor","type":"CLIMATE_SENSOR","roomId":"kitchen","online":true,"enabled":true,"batteryLevel":81,"stateText":"21.5 °C · 40 %","lastSeen":"2026-09-25T18:43:00Z"}}

data: {"type":"DEVICE_REMOVED","payload":{"id":"d3"}}

: ping

```

| `type` | `payload` | Send it when |
| --- | --- | --- |
| `DEVICE_UPDATED` | full `Device` | a sensor reading, online state, battery or settings change (also for new devices) |
| `DEVICE_REMOVED` | `{ "id": "…" }` | a device is deleted |
| `ALERT_CREATED` | full `Alert` | a new alert is raised |
| `ALERT_UPDATED` | full `Alert` | an alert's status changes |
| `HOUSE_UPDATED` | full `HouseStatus` | mode, armed state or entry sensors change |
| `ACTIVITY` | `ActivityEntry` | something should appear in "Recent activity" |

Important details:

- **Don't use named events** (`event: device`). The client only listens to
  default `message` events, so named events are dropped silently.
- Send **full objects**, not partial diffs. The UI replaces its copy by `id`.
- Malformed JSON is logged and skipped. It doesn't break the stream.
- Send a comment line (`: ping`) every ~20 s so proxies don't close an idle
  connection.
- The app keeps **one shared connection**. If the stream drops, it reconnects
  with backoff (1 s, 2 s, 4 s … up to 30 s) and checks again which backend is
  reachable. It also reconnects when the active backend changes between local
  and cloud.
- Events are pushed to all clients for the house. The frontend doesn't filter
  per user.

---

## 9. CORS and browser constraints

The frontend runs in a browser, so the backend must:

- Allow the frontend's origin (`http://localhost:5173` in development, plus the
  deployed URL), the methods `GET, POST, PUT, PATCH, DELETE`, and the headers
  `Authorization, Content-Type`. Answer `OPTIONS` preflight requests.
- Allow CORS on `/stream` too.
- Not mix protocols: an `https://` page can't call an `http://` backend. Plain
  HTTP everywhere is fine for the prototype on NTNU's network.

---

## 10. Mock backend – `mock/`

With `VITE_USE_MOCK=true` (the default) the frontend runs against an emulated
backend in the browser:

- `MockDatabase.ts` holds sample data, **stored in DTO format**. It's a good
  reference for realistic payloads. `networkDevices` emulates the devices
  found on the network: four sensors are available to add. Registering one
  removes it from the list, and deleting the device puts it back.
- `MockApis.ts` implements the same `XxxApi` interfaces as the HTTP classes,
  with about 250 ms of fake latency. Sign in with any email and the password
  `demo1234`.
- `SensorEmulator.ts` pushes `DEVICE_UPDATED` / `ACTIVITY` messages every 8 s
  through the same realtime channel, to imitate your SSE stream.

If the mock and your backend behave differently, the contract
(`model/dto/` + `docs/API_CONTRACT.md`) decides which one is right. Update the
mock to match.

---

## 11. Changing the contract

When a field or endpoint is added or changed, update these together:

1. `model/dto/XxxDto.ts`: wire shape and `toXxx()` mapper
2. `model/domain/Xxx.ts`: the model used by the UI, if it changes
3. `remote/config/ApiEndpoints.ts` and `remote/api/XxxApi.ts`: for new paths
4. `mock/MockDatabase.ts` / `mock/MockApis.ts`: so demo mode still works
5. `docs/API_CONTRACT.md`: so the backend team sees the change

Then run `npm test` and `npm run build` from the project root.
