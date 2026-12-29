# Device Ping

<p><img src="./docs/stack/typescript.svg" alt="TypeScript" height="32"> <img src="./docs/stack/react.svg" alt="React" height="32"> <img src="./docs/stack/laravel.svg" alt="Laravel" height="32"> <img src="./docs/stack/sqlite.svg" alt="SQLite" height="32"> <img src="./docs/stack/vitest.svg" alt="Vitest" height="32"></p>

**[Try the interactive demo](https://surzo18.github.io/device-ping/)**

The preview uses the same React form with 24 synthetic sensors. Pick Sensor 01 and submit two readings to compare them. Refresh to clear the data. Build it locally with `npm run build:demo` in `frontend/`.

**English** · [Slovenčina](README.sk.md) · [CI results](https://github.com/surzo18/device-ping/actions/workflows/ci.yml)

Find a device by name or UUID, send a battery reading and inspect the latest value. A React and TypeScript form and a Laravel REST API share one device history.

| Find a sensor | Reject 101% | Send 85% |
|:---:|:---:|:---:|
| ![Select Sensor 01](docs/search.jpg) | ![Out-of-range reading blocked before submission](docs/invalid.jpg) | ![Successful submission with a link to the device](docs/sent.jpg) |

Captured from the React app with sample API responses. [See a longer results list with pagination](docs/ping-form.png).

## A reading from form to database

Select **Sensor 01**, enter **85** and click **Send**. Open **View saved device** to inspect the stored reading. Try **0** for a valid empty battery, then **101** to see validation prevent another request.

```mermaid
flowchart LR
    Form[React form] -->|POST /api/ping| API[Laravel]
    Sensor[Device] -->|POST /api/devices/uuid/ping| API
    API --> History[(Ping history)]
    History --> Latest[Latest reading per device]
```

The device endpoint takes its UUID in the path. The form sends it in the request body. Both routes append to the same history.

## Run locally

Use PHP 8.2+ with PDO SQLite, mbstring, DOM, XML and XMLWriter, Composer 2.2+ and Node.js 22.12+ with npm. The API has no authentication. These commands bind it to localhost for development.

**Terminal 1** · From a fresh checkout, prepare SQLite and start Laravel.

```sh
cd backend
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```

**Terminal 2** · From the repository root, start the form.

```sh
cd frontend
npm ci
npm run dev
```

Open [the form](http://127.0.0.1:5173). Vite proxies requests under `/api` to Laravel. To reproduce the screenshot, run `php artisan db:seed --class=DeviceSearchDemoSeeder` in `backend/` and search for `Warehouse`.

## Try the API

The seed creates Sensor 01. From a separate terminal, post a reading and retrieve the device.

```sh
API=http://127.0.0.1:8000/api
ID=550e8400-e29b-41d4-a716-446655440000
curl -sS -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"battery_percent":85}' "$API/devices/$ID/ping"
curl -sS "$API/devices/$ID"
```

The write returns `{"status":"ok"}`. The detail includes `last_battery_percent` set to 85 and `last_ping` in UTC. Both values are null before the first reading.

| Request | Behavior |
|---|---|
| `POST /api/devices` | Register a UUID and name. Duplicate UUIDs return 422. |
| `GET /api/devices` | List devices and their last readings. |
| `GET /api/devices/search?q=Warehouse` | Get up to ten matches. Keep the same query and pass the returned `next_cursor` as `cursor` to advance. |
| `GET /api/devices/{uuid}` | Inspect a device. Unknown UUIDs return 404. |
| `POST /api/devices/{uuid}/ping` | Append a reading with `battery_percent` from 0 to 100. |
| `POST /api/ping` | Send both `uuid` and `battery_percent` in the body. |

## Implementation notes

- [Device search](frontend/src/features/devices/useDeviceSearch.ts) tracks the query and cursors and cancels stale requests. The picker supports arrow keys, Enter and Escape.
- [DeviceRepository](backend/app/Repositories/DeviceRepository.php) requests one extra row to determine whether there is a next page. A substring search can still scan more records.
- [RegisterDevice](backend/app/Services/RegisterDevice.php) normalizes UUIDs and turns a concurrent duplicate registration into a field validation error.

## Tests

Run each command from the repository root. [Laravel feature tests](backend/tests/Feature) use an isolated in-memory SQLite database. The frontend suites cover [selection](frontend/src/features/devices/RegisteredDevicePicker.test.tsx) and [submission](frontend/src/features/pings/PingForm.test.tsx).

```sh
(cd backend && php artisan test)
(cd frontend && npm test && npm run build)
```

The [Slovak guide](README.sk.md) also covers PostgreSQL setup, seeding extra devices and manual checks.
