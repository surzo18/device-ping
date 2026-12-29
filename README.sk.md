# Device Ping

<p><img src="./docs/stack/typescript.svg" alt="TypeScript" height="32"> <img src="./docs/stack/react.svg" alt="React" height="32"> <img src="./docs/stack/laravel.svg" alt="Laravel" height="32"> <img src="./docs/stack/sqlite.svg" alt="SQLite" height="32"> <img src="./docs/stack/vitest.svg" alt="Vitest" height="32"></p>

**[Vyskúšať interaktívne demo](https://surzo18.github.io/device-ping/)**

V pôvodnom formulári si vyber jeden z 24 fiktívnych senzorov a odošli dve merania. Po obnovení stránky sa údaje vymažú. Demo zostavíš v `frontend/` cez `npm run build:demo`.

[English](README.md) · **Slovenčina**

Malá aplikácia na zber údajov o batérii zariadení. Laravel v `backend/` registruje zariadenia podľa UUID, ukladá ich pingy a sprístupňuje posledný známy stav. React vo `frontend/` vyhľadáva zariadenia cez `GET /api/devices/search`. Po kliknutí na **Send** odošle vybrané UUID a percento batérie na `POST /api/ping`.

Zariadenie môže poslať UUID v ceste na `/api/devices/{uuid}/ping`, formulár ho posiela v tele na `/api/ping`. Oba endpointy zapisujú do tej istej histórie.

| Výber zariadenia | Neplatných 101 % | Odoslaných 85 % |
|:---:|:---:|:---:|
| ![Vyhľadávanie](docs/search.jpg) | ![Neplatná hodnota](docs/invalid.jpg) | ![Potvrdenie](docs/sent.jpg) |

Snímky pochádzajú z aplikácie React s ukážkovými odpoveďami API.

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

Migrácia s voľbou `--seed` pripraví ukážkové zariadenie **Sensor 01** s UUID `550e8400-e29b-41d4-a716-446655440000`. Do existujúcej databázy ho doplníš príkazom `php artisan db:seed`. Opakované spustenie zachová názov zariadenia aj jeho pingy.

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

1. Pri poli **Device UUID** klikni na **Choose a registered device**. Zadaj časť názvu alebo UUID a vyber **Sensor 01**. Formulár doplní jeho UUID a presunie ťa do poľa pre batériu. Známe UUID môžeš aj priamo vložiť do poľa.
2. Do **Battery level (%)** zadaj `85` a klikni na **Send**. Po uložení sa zobrazí **Data sent successfully**.
3. Klikni na **View saved device**. V novej karte sa otvorí odpoveď API. Skontroluj `last_battery_percent` s hodnotou `85` a `last_ping` s časom prijatia v UTC.
4. Vráť sa k formuláru a pošli `0`. V detaile uvidíš nulu. Ak zadáš `101`, formulár ukáže chybu a ďalší ping neodošle.

Rovnaký detail si môžeš vyžiadať aj z terminálu.

```sh
curl -sS http://127.0.0.1:8000/api/devices/550e8400-e29b-41d4-a716-446655440000
```

### Vyskúšaj vyhľadávanie a stránky výsledkov

V `backend/` môžeš pridať 30 ukážkových zariadení jedným príkazom.

```sh
php artisan db:seed --class=DeviceSearchDemoSeeder
```

Vo formulári otvor **Choose a registered device** a napíš `Warehouse`. Nájdeš 12 teplomerov. Na prvej strane je desať, ďalšie dva zobrazí **Next**. **Previous** ťa vráti späť. Skús tiež vyhľadať `b239-000000000101`, čo je koniec UUID teplomera 101.

Z vyhľadávacieho poľa prejdeš šípkou nadol na výsledky, klávesom **Enter** vyberieš zariadenie a klávesom **Esc** zavrieš výber.

<img src="docs/ping-form.png" width="390" alt="Vyhľadávanie skladových teplomerov podľa názvu s UUID zariadení a ovládaním stránok">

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
| `GET /api/devices/search` | Voliteľné `q` a `cursor` | `200` s poľom `devices` (najviac 10 dvojíc `uuid`, `name`) a `next_cursor` |

Pred prvým pingom majú `last_ping` a `last_battery_percent` hodnotu `null`. Čas je v UTC. Neznáme zariadenie pri čítaní detailu alebo ukladaní pingu vráti `404`. Pri neplatných vstupných údajoch API vráti `422` s chybami podľa polí. API je prístupné bez prihlásenia.

Vyhľadávanie vracia najnovšie zaregistrované zariadenia ako prvé. Pre ďalšiu stranu pošli rovnaké `q` a hodnotu `next_cursor` ako parameter `cursor`. Hodnota `null` označuje poslednú stranu. Laravel si z databázy vyžiada najviac 11 záznamov, aby zistil, či má ponúknuť ďalšiu stranu. Pri hľadaní uprostred názvu alebo UUID môže databáza prejsť viac riadkov.

## Ako je usporiadaný kód

### Laravel

Pri `POST /api/devices` overí `StoreDeviceRequest` vstup. `DeviceController` zavolá registračnú službu `RegisterDevice`, ktorá použije `DeviceRepository` na uloženie zariadenia. Ak dve platné požiadavky naraz registrujú rovnaké UUID, databáza zachová prvú registráciu a druhá dostane chybu poľa `uuid`. `CreatedDeviceResource` určuje polia úspešnej odpovede.

| Adresár v `backend/app/` | Čo v ňom nájdeš |
| --- | --- |
| `Http/Requests`, `Http/Controllers`, `Http/Resources` | Validáciu vstupu, obsluhu endpointov a verejný tvar JSON odpovedí. |
| [Services](backend/app/Services) | Pravidlá registrácie vrátane riešenia konfliktu UUID pri zápise. |
| [Repositories](backend/app/Repositories) | Ukladanie pingov, čítanie zariadení aj stránkované vyhľadávanie cez Eloquent. |
| [Models](backend/app/Models) | Vzťah zariadenia k pingom a pravidlo výberu posledného pingu. |

### React

`frontend/src/main.tsx` vykreslí formulár. Kód pod `frontend/src/features/` je rozdelený podľa toho, čo používateľ robí.

- `pings/` obsahuje formulár, odoslanie na `POST /api/ping`, zobrazenie priebehu a výsledku aj testy odosielania. [Súbory formulára](frontend/src/features/pings)
- `devices/` obsahuje výber registrovaného zariadenia, klienta pre `GET /api/devices/search` a testy výberu. Hook `useDeviceSearch` spravuje text hľadania, kurzory a rušenie starších požiadaviek. Po výbere komponent odovzdá formuláru UUID cez `onChoose`. [Súbory výberu zariadení](frontend/src/features/devices)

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
