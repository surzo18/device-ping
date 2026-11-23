# Device telemetry

## Purpose

Jeden lokálne spustiteľný repozitár obsahuje Laravel REST API v `backend/` a samostatnú React aplikáciu vo `frontend/`. Formulár používa to isté úložisko pingov ako zariadenia volajúce API priamo.

## Requirements

### Requirement: Evidencia zariadení

API MUST použiť Laravel 11 alebo novší, Eloquent modely, migrácie, FormRequest validácie a API Resource triedy. Jedno zariadenie má unikátne UUID, názov, čas vytvorenia a úpravy. Jeden ping patrí zariadeniu a obsahuje celé percento batérie a čas vytvorenia. API je prístupné bez prihlásenia.

#### Scenario: Registrácia a prázdna história

- **WHEN** klient pošle jedinečné platné `uuid` a `name` na `POST /api/devices`
- **THEN** dostane HTTP 201 s `id`, `uuid`, `name`. `GET /api/devices/{uuid}` vráti `uuid`, `name`, `last_ping` a `last_battery_percent`. Pred prvým pingom majú obidve posledné hodnoty hodnotu `null`.

#### Scenario: Zápis a čítanie pingu

- **WHEN** klient pošle celé `battery_percent` od 0 do 100 na `POST /api/devices/{uuid}/ping` alebo pošle `uuid` a `battery_percent` na `POST /api/ping`
- **THEN** oba endpointy uložia ping rovnakým spôsobom a vrátia HTTP 200 s `{"status":"ok"}`. Detail vráti čas posledného pingu v UTC a stav batérie. `GET /api/devices` vráti pole objektov s `uuid`, `name`, `last_battery_percent`. Odpovede nemajú obálku `data`.

#### Scenario: Neplatná požiadavka

- **WHEN** klient pošle neplatné polia, duplicitné UUID pri registrácii alebo pošle inak platný ping pre neznáme zariadenie
- **THEN** chybný vstup alebo duplicita vrátia HTTP 422. Platné neznáme UUID v detaile alebo pri pingu vráti HTTP 404.

### Requirement: Odoslanie z formulára

Samostatná React aplikácia MUST mať funkčné komponenty, `useState`, textové pole pre UUID, číselné pole pre batériu a tlačidlo `Send`. Implementácia zahŕňa TypeScript, osobitnú funkciu pre `fetch`, komponent spätnej väzby a testy formulára.

#### Scenario: Platné odoslanie

- **WHEN** používateľ vyplní neprázdne UUID a celé percento v rozsahu 0 až 100 a stlačí `Send`
- **THEN** formulár pošle JSON na `POST /api/ping`, ukáže priebeh odosielania a po úspechu presný text `Data sent successfully`.

#### Scenario: Chyba alebo neúplný vstup

- **WHEN** údaje chýbajú, batéria je neplatná alebo API či sieť vráti chybu
- **THEN** aplikácia zobrazí chybovú správu. Pri lokálne neplatnom vstupe žiadny request neodošle. Po chybe môže používateľ odoslanie zopakovať.

### Requirement: Reprodukovateľné spustenie

README MUST uvádzať inštaláciu závislostí, prípravu `.env` a databázy, migrácie, spustenie oboch aplikácií, registráciu zariadenia na vyskúšanie formulára a príkazy na testy.

#### Scenario: Overenie po inštalácii

- **WHEN** vývojár pripraví databázu podľa README a spustí oba servery
- **THEN** dokáže odoslať ping cez React a vidí výsledok v Laravel API. Laravel Feature testy pokrývajú aspoň registráciu, uloženie pingu, validáciu a detail. Frontend sa dá otestovať a zostaviť pre produkciu.

### Requirement: Overenie výsledku po odoslaní

Formulár MUST po úspešnom odoslaní umožniť otvoriť detail práve použitého zariadenia. Repozitár MUST automaticky overovať testy a zostavenie pri zmenách.

#### Scenario: Kontrola uloženej hodnoty

- **WHEN** API prijme ping a používateľ otvorí odkaz pri potvrdení
- **THEN** uvidí detail odoslaného UUID s hodnotou `last_battery_percent` a časom `last_ping`. Po úprave vstupu alebo chybe sa odkaz z predchádzajúceho potvrdenia nezobrazuje.

#### Scenario: Overenie zmien v repozitári

- **WHEN** vývojár aktualizuje `main` alebo otvorí pull request
- **THEN** GitHub spustí Laravel Feature testy a nezávisle aj testy a produkčné zostavenie frontendu podľa zamknutých verzií závislostí.

### Requirement: Výber registrovaného zariadenia

Po príprave podľa README MUST mať vývojár k dispozícii skúšobný Sensor 01 s UUID `550e8400-e29b-41d4-a716-446655440000`. Formulár MUST ponúknuť výber skutočných zariadení z Laravel API aj zadanie známeho UUID cez pôvodné textové pole.

#### Scenario: Prvé aj opakované spustenie

- **WHEN** vývojár spustí `php artisan migrate --seed` a neskôr zopakuje `php artisan db:seed`
- **THEN** v databáze je práve jedno skúšobné zariadenie s daným UUID. Jeho prípadný upravený názov a existujúce pingy zostanú zachované.

#### Scenario: Výber priamo vo formulári

- **WHEN** používateľ pri poli UUID otvorí výber zariadení a vyberie výsledok z `GET /api/devices/search`
- **THEN** výber odovzdá formuláru UUID a textové pole sa ním vyplní. Až **Send** odošle toto UUID a zadané percento na `POST /api/ping`.

#### Scenario: Prázdna alebo nedostupná databáza zariadení

- **WHEN** API vráti prázdne pole alebo sa zoznam nepodarí načítať
- **THEN** používateľ dostane primeranú pomoc s prípravou zariadenia alebo s opakovaním načítania. Stále môže zadať známe UUID ručne.

### Requirement: Vyhľadávanie vo veľkom zozname

Výber MUST vyhľadávať na serveri podľa časti názvu alebo UUID. `GET /api/devices/search` prijíma voliteľný text `q` a kurzor `cursor`. Jedna odpoveď má tvar `{"devices":[{"uuid":"…","name":"…"}],"next_cursor":null}` a obsahuje najviac desať zariadení, od najnovšie zaregistrovaného. Ďalšia strana sa identifikuje reťazcovým kurzorom. Verejný `GET /api/devices` poskytuje pôvodný zoznam s posledným stavom batérie.

#### Scenario: Hľadanie a stránkovanie

- **WHEN** používateľ otvorí výber, píše názov alebo časť UUID a prechádza medzi stranami
- **THEN** formulár zobrazí jednu stranu výsledkov pre aktuálny text. Pri zmene textu sa vráti na prvú stranu. Oneskorená odpoveď na starší text neprepíše novšie výsledky. Prázdny výsledok ponúkne úpravu hľadania.

#### Scenario: Ovládanie na mobile a klávesnicou

- **WHEN** používateľ otvorí vyhľadávanie, vyberá výsledok klávesnicou alebo zatvorí výber klávesom Escape
- **THEN** fokus začína vo vyhľadávaní, po výbere sa presunie na batériu a pri zrušení na otváracie tlačidlo. Výber sám neodošle ping. Na úzkej obrazovke sú výsledky a ovládanie dostupné bez horizontálneho posúvania.

### Requirement: Rozdelenie zodpovedností v aplikácii

Backend MUST oddeliť spracovanie HTTP požiadaviek v controlleroch, pravidlá registrácie v službe a prístup k uloženým zariadeniam v repository. Registráciu, zoznam a detail zariadení prezentujú existujúce API Resources. Frontend MUST organizovať formulár pingu a vyhľadávanie zariadení podľa funkcie. Každá funkcia má svoj API modul a svoje komponentové testy.

#### Scenario: Registrácia pri súbežných požiadavkách

- **WHEN** dve požiadavky prejdú validáciou s rovnakým UUID a prvá registrácia sa uloží
- **THEN** registračná služba vyhodnotí konflikt pri zápise druhej registrácie. API vráti rovnakú chybu poľa `uuid` ako pri registrácii už známeho UUID a zachová prvé zariadenie.
