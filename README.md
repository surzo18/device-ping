# Device Ping

Malá aplikácia na zber údajov o batérii zariadení. Laravel v `backend/` registruje zariadenia podľa UUID, ukladá ich pingy a sprístupňuje posledný známy stav. Pri otvorení výberu zariadenia načíta React vo `frontend/` zoznam z `GET /api/devices`. Po kliknutí na **Send** odošle UUID a percento batérie na `POST /api/ping`.

Obe zadania používajú iný tvar požiadavky na uloženie pingu. Zariadenie môže poslať UUID v ceste na `/api/devices/{uuid}/ping`, formulár ho posiela v tele na `/api/ping`. Oba endpointy zapisujú do tej istej histórie.

## Lokálne spustenie

Odporúčané prostredie je PHP 8.2+, Composer 2.2+ a Node.js 22 LTS od verzie 22.12 s npm. Na lokálnu databázu potrebuješ `pdo_sqlite`, na spustenie aplikácie a testov aj rozšírenia `mbstring`, DOM, XML a XMLWriter. Predvolená databáza SQLite sa ukladá do súboru. Na API a frontend použi dva terminály.

### 1. Priprav a spusti API

```sh
git clone https://github.com/surzo18/device-ping.git
cd device-ping/backend
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```

Migrácia s voľbou `--seed` pripraví ukážkové zariadenie **Sensor 01** s UUID `550e8400-e29b-41d4-a716-446655440000`. Ak už máš databázu z predošlej inštalácie, po `composer install` ju v `backend/` doplníš príkazom `php artisan db:seed`. Opakované spustenie zachová existujúce zariadenie aj jeho pingy.

Ak chceš použiť PostgreSQL, vytvor prázdnu databázu, zapni rozšírenie PHP `pdo_pgsql` a v `.env` pred migráciou nastav `DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` a `DB_PASSWORD`.

### 2. Spusti formulár a odošli ping

V druhom termináli spusti frontend z koreňového adresára repozitára.

```sh
cd frontend
npm ci
npm run dev
```

Vite sprístupní formulár na porte `5173` a požiadavky na `/api` prepošle na `http://127.0.0.1:8000`. [Otvoriť lokálny formulár](http://127.0.0.1:5173)

#### Ako si overiť jeden ping

1. Pri poli **Device UUID** klikni na **Choose a registered device** a vyber **Sensor 01**. Formulár doplní jeho UUID z databázy. Známe UUID môžeš aj priamo vložiť do poľa.
2. Do **Battery level (%)** zadaj `85` a klikni na **Send**. Po uložení sa zobrazí **Data sent successfully**.
3. Klikni na **View saved device**. V novej karte sa otvorí odpoveď API. Skontroluj `last_battery_percent` s hodnotou `85` a `last_ping` s časom prijatia v UTC.
4. Vráť sa k formuláru a pošli `0`. V detaile uvidíš nulu. Ak zadáš `101`, formulár ukáže chybu a ďalší ping neodošle.

<img src="docs/ping-form.png" width="390" alt="Otvorený výber zariadenia Sensor 01 s jeho UUID načítaným z Laravel API">

Rovnaký detail si môžeš vyžiadať aj z terminálu.

```sh
curl -sS http://127.0.0.1:8000/api/devices/550e8400-e29b-41d4-a716-446655440000
```

### Ako získa UUID ďalšie zariadenie

UUID dodáva klient spolu s názvom pri jednorazovej registrácii cez `POST /api/devices`. Môžeš použiť existujúce UUID zariadenia alebo pre nové zariadenie vygenerovať UUID príkazom `uuidgen`. Nasledujúci príklad zaregistruje druhý senzor.

```sh
curl -i http://127.0.0.1:8000/api/devices \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/json' \
  -d '{"uuid":"7d2ee67c-2dda-42b0-8a2b-7e674b18cc18","name":"Sensor 02"}'
```

Po odpovedi `201` sa **Sensor 02** objaví pri ďalšom načítaní zoznamu vo formulári. Každý ďalší ping používa rovnaké UUID. Opätovná registrácia toho istého UUID vráti `422`. [Registrované zariadenia v lokálnom API](http://127.0.0.1:8000/api/devices)

## API

| Metóda a cesta | Vstup | Úspešná odpoveď |
| --- | --- | --- |
| `POST /api/devices` | `uuid`, `name` | `201` s `id`, `uuid`, `name` |
| `POST /api/devices/{uuid}/ping` | `battery_percent` | `200` s `{"status":"ok"}` |
| `POST /api/ping` | `uuid`, `battery_percent` | `200` s `{"status":"ok"}` |
| `GET /api/devices/{uuid}` | UUID v ceste | `200` s `uuid`, `name`, `last_ping`, `last_battery_percent` |
| `GET /api/devices` | – | `200` s poľom zariadení obsahujúcich `uuid`, `name`, `last_battery_percent` |

Pred prvým pingom majú `last_ping` a `last_battery_percent` hodnotu `null`. Čas je v UTC. Neznáme zariadenie pri čítaní detailu alebo ukladaní pingu vráti `404`. Pri neplatných vstupných údajoch API vráti `422` s chybami podľa polí. API je prístupné bez prihlásenia.

## Testy a zostavenie

Každú skupinu príkazov spusti z koreňa repozitára. Laravel Feature testy používajú samostatnú databázu SQLite v pamäti.

```sh
cd backend
php artisan test
```

```sh
cd frontend
npm test
npm run build
```

GitHub spúšťa obe testovacie sady aj produkčné zostavenie frontendu pri zmene vetvy `main` a pri pull requestoch. [Výsledky v GitHub Actions](https://github.com/surzo18/device-ping/actions/workflows/ci.yml)

Pri overení na PostgreSQL 18.7 prebehli migrácie aj registrácia zariadenia. Po odoslaní pingov s batériou 100 % a 0 % vrátili detail aj zoznam zariadení poslednú hodnotu 0 %.
