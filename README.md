# Smart house – React frontend (MVVM)

Frontend for the IDIG4110 smart house digital twin (Group 3). It uses the
same MVVM structure as the IHost Android app, adapted to React + TypeScript,
and the look of the team's UI mockup.

## Run it

```bash
npm install
cp .env.example .env.local   # optional, defaults to demo mode
npm run dev                   # http://localhost:5173
npm run dev:lan               # also reachable from other devices on the network
npm test                      # ViewModel and connection tests
npm run build                 # production build in dist/
```

Out of the box it runs in **demo mode** (`VITE_USE_MOCK=true`) against an
emulated backend inside the browser. Sign in with any email and the password
`demo1234`. Climate sensors drift and motion lights fire every few seconds, so
realtime updates are visible without a server.

## Connecting the real Kotlin backend

In `.env.local`:

```
VITE_USE_MOCK=false
VITE_LOCAL_API_URL=http://<skyhigh-server>:8080/api
VITE_CLOUD_API_URL=            # fill in later when the cloud backend exists
```

The backend must implement the endpoints in [docs/API_CONTRACT.md](docs/API_CONTRACT.md).
Nothing else in the frontend needs to change: only the API classes switch
from `Mock*Api` to `Http*Api` (see `src/di/AppContainer.ts`). After changing
`.env.local`, restart Vite. With mock mode disabled, the Network panel should
show `GET /api/health`, `POST /api/auth/login`, and authenticated REST requests
such as `GET /api/house` and `GET /api/alerts`.

### Realtime updates

The current Kotlin backend does not provide `GET /api/stream`. To avoid an
endless stream of failed reconnects, the real-backend configuration disables
SSE subscriptions until that route is implemented. REST requests continue to
work; live pushed updates are not available in this mode. Demo mode continues
to use the in-browser realtime emulator.

### Local first, cloud as fallback (edge-cloud hybrid)

`ConnectionManager` decides where requests go:

1. Try `GET {LOCAL}/health` with a short timeout (1.5 s). If it answers, the
   user is at home → use the local backend on the SkyHigh server.
2. Otherwise try `GET {CLOUD}/health` → use the cloud backend (user is away).
3. If neither answers → `OFFLINE`. The UI says so, and safety rules keep
   running on the local server regardless.

It re-checks every 30 s and immediately after any network failure, so walking
out of the house switches to cloud automatically. The current mode is shown in
the sidebar. Repositories and ViewModels never know which backend answered.

**Things the backend team must handle for this to work in a browser**

- **CORS**: allow the frontend's origin (e.g. `http://localhost:5173` and the
  deployed URL), with the `Authorization` header.
- **Mixed content**: a page served over `https://` can't call an `http://`
  backend. When the frontend is hosted in the cloud over HTTPS, the local
  server also needs HTTPS (or serve the frontend from the local server when at
  home). For the prototype on NTNU's network, plain HTTP for both is fine.
- **SSE token** (when realtime support is implemented): `EventSource` can't
  send headers, so `/stream` must accept `?token=`.

## Architecture: MVVM, same layers as IHost

```
View (ui/)  ──observes──▶  ViewModel (viewmodel/)  ──calls──▶  Repository (data/repository/)
                                                                     │
                                                    ┌────────────────┼────────────────┐
                                                    ▼                ▼                ▼
                                             Http*Api (REST)   RealtimeSource   Mock*Api (demo)
                                                    │       (disabled for real backend;
                                                    │        emulator in demo mode)
                                             ConnectionManager
                                             ├─ LOCAL: SkyHigh server (same network as sensors)
                                             └─ CLOUD: remote backend (later)
```

| IHost (Android/Kotlin)                 | This project (React/TypeScript)                          |
| -------------------------------------- | -------------------------------------------------------- |
| `data/model/domain`, `data/model/dto`  | same folders, TS interfaces + `toX()` mappers            |
| `data/remote/RetrofitClient`           | `data/remote/HttpClient.ts`                              |
| `data/remote/api/*Api.kt`              | `data/remote/api/*Api.ts` (interface + Http impl)        |
| `data/remote/config/ApiEndpoints.kt`   | `data/remote/config/ApiEndpoints.ts`                     |
| `data/repository/*Repository.kt`       | `data/repository/*Repository.ts` (returns `Result<T>`)   |
| `viewmodel/*ViewModel.kt` + StateFlow  | `viewmodel/*ViewModel.ts` + `StateStore` (`uiState`)     |
| `viewModel()` / `collectAsState()`     | `useViewModel()` / `useUiState()`                        |
| `viewModelScope` cancellation          | `clear()`: subscriptions closed, late results ignored    |
| `ui/screens`, `ui/components`          | same folders, React components                           |
| `ui/navigation` (NavHost, Destinations)| `ui/navigation` (React Router)                           |
| *(not in IHost)*                       | `di/AppContainer.ts` – builds and injects repositories   |
| *(not in IHost)*                       | `ConnectionManager`, `RealtimeClient` – edge-cloud + live |

Rules the team should keep:

- **Views** only render `uiState` and call ViewModel methods. No fetch calls,
  no business logic in components.
- **ViewModels** hold screen state and logic, and contain no React code, so they
  can be unit-tested directly (see `src/test/`).
- **Repositories** are the only thing that talks to APIs, and they map DTOs to
  domain models. They are the only layer that knows about the network.
- One ViewModel per screen. `HouseViewModel` is shared by the signed-in shell
  (mode switch, alert badge, connection status) and `SessionViewModel` by the
  whole app.

Improvements over IHost: repositories are injected instead of created inside
ViewModels (easy to fake in tests) and ViewModels stay small and per-screen.
The demo backend supplies emulated realtime updates; real-backend updates await
implementation of the `/api/stream` endpoint.

## Folder structure

```
src/
├── data/
│   ├── model/
│   │   ├── domain/        Device, Room, Alert, Rule, House, Analytics, User
│   │   └── dto/           Backend JSON shapes + mappers (toDevice, toAlert…)
│   ├── remote/
│   │   ├── api/           AuthApi, DeviceApi, AlertApi, RuleApi, HouseApi, AnalyticsApi
│   │   ├── config/        ApiConfig (env), ApiEndpoints (paths)
│   │   ├── ConnectionManager.ts   local → cloud → offline selection
│   │   ├── HttpClient.ts          fetch wrapper (auth, timeout, errors)
│   │   ├── RealtimeClient.ts      SSE live updates
│   │   └── TokenStore.ts
│   ├── repository/        One repository per resource
│   └── mock/              Emulated backend + SensorEmulator (demo mode)
├── di/                    AppContainer (wiring) + React provider
├── viewmodel/
│   ├── base/              ViewModel base class, useViewModel, useUiState
│   └── Session, House, Dashboard, Devices, Rules, Alerts, Analytics ViewModels
├── ui/
│   ├── components/        layout/ (scaffold, sidebar), states/, common/
│   ├── navigation/        Destinations, AppNavHost (routes + auth guard)
│   ├── screens/           auth/login, dashboard, devices, rules, alerts, analytics
│   └── theme/             Tokens from the mockup + global styles
├── util/                  Result, StateStore, formatting
└── test/                  Vitest unit tests
```

## Requirement coverage in the prototype

| Requirement (report §5)                              | Where                                        |
| ---------------------------------------------------- | -------------------------------------------- |
| Register/remove/configure devices without restart    | Devices screen, `DevicesViewModel`           |
| Alerts, acknowledge/dismiss                         | Alerts screen; REST reads, live updates pending SSE |
| Multiple notification channels                       | Alerts screen → Notification channels        |
| Rule engine, predefined + custom rules               | Rules screen (rules execute in the backend)  |
| Remote monitoring and control, secure authorization  | Login, token, local/cloud switching          |
| Alerts prioritized by severity                       | `sortAlerts()` (tested)                      |
| Anomaly detection, predictive maintenance, energy, wellness | Analytics screen (computed by backend) |
| Usable by non-technical users (WCAG)                 | Labeled controls, focus styles, contrast     |

## Not done yet

Search, device detail/configuration pages, editing existing rules, camera
streams (out of scope per report §4.1), user management/roles UI, push
notifications to the phone, and i18n (Norwegian).
