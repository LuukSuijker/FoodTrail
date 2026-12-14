# 🍽️ FoodTrail

> 🤖 Dit project is gemaakt in samenwerking met [Claude Code](https://claude.com/claude-code).

Registreer waar je hebt gegeten en zie je culinaire reis groeien op een
persoonlijke kaart. Beoordeel restaurants, houd een wishlist bij en bekijk je
eigen statistieken.

![React](https://img.shields.io/badge/React-18-blue) ![Vite](https://img.shields.io/badge/Vite-8-purple) ![Express](https://img.shields.io/badge/Express-4-black) ![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-green) ![MapLibre](https://img.shields.io/badge/MapLibre-6-orange)

## Functies

### Ontdekken en vastleggen
- **Publieke kaart** — iedereen kan de kaart openen en rondkijken, ook zonder account.
  Inloggen is pas nodig om een bezoek op te slaan of je eigen pagina's
  (Bezoeken, Recap, Wishlist, Plus, Profiel) te openen. Na inloggen kom je terug waar je was.
- **Restaurants in de buurt** — zoom in (vanaf zoomniveau 15) en zie eetgelegenheden uit
  OpenStreetMap. Nog niet bezochte plekken hebben een open stip 🍴, bezochte een gevulde
  pin 🍽️. Klik een plek aan om (nog) een bezoek toe te voegen.
- **Clustering** — bij uitzoomen worden je bezoeken samengevoegd tot genummerde clusters.
- **Plek toevoegen** — twee manieren:
  - **Zoeken**: typ een naam en druk op Enter of *Zoek*. Alleen eetgelegenheden
    (restaurant, café, bar, bakkerij, ijssalon…); andere winkels vallen weg.
  - **Handmatig**: staat je restaurant niet op OpenStreetMap? Typ de naam, zoek een adres
    en zet of versleep zelf een pin op de kaart.
- **Beoordelingen** — sterren (1–5), prijsniveau (€–€€€€), keuken, gerecht, notities en een
  foto per bezoek. Bezoeken zijn achteraf te **bewerken en verwijderen**, vanuit de lijst
  of de kaart-popup.

### Overzicht
- **Bezoeken** — zoeken, filteren op keuken en sorteren.
- **Recap** — totalen en favoriete keuken (gratis); bezoeken per maand, keukenverdeling,
  best beoordeelde plekken en een "Wrapped"-jaaroverzicht (Plus).
- **Wishlist** — plekken die je nog wilt proberen, ook als pin op de kaart.

### Account en privacy
- **Profiel** — naam, e-mail en wachtwoord wijzigen, abonnementsstatus en
  betaalgeschiedenis, uitloggen op alle apparaten, account verwijderen.
- **Privé foto's** — alleen de eigenaar van een bezoek kan de foto zien.
- **Account verwijderen** wist alles: bezoeken, wishlist, foto's en (met `secure_delete`)
  ook de restanten in het databasebestand. Uitzondering: zie
  [Bewaarplicht betalingen](#bewaarplicht-betalingen).

### Algemeen
- **Dark mode** en responsive design, met een tab-balk onderin op mobiel.

## FoodTrail Plus (monetarisatie)

Bewuste keuze: **niet** de kernfunctie (loggen) afknijpen, maar *extra diepte* verkopen.

| | Gratis | Plus 💎 |
| --- | --- | --- |
| Bezoeken registreren | Onbeperkt | Onbeperkt |
| Kaart & wishlist | ✓ | ✓ |
| Basis-statistieken | ✓ | ✓ |
| Geavanceerde Recap (grafieken, Wrapped, top-lijst) | — | ✓ |
| Data-export (JSON/CSV) | — | ✓ |
| Prijs | € 0 | € 2,99/mnd of € 24/jaar |

> ⚠️ **De betaling is gesimuleerd.** `/api/billing/checkout` upgradet direct en schrijft
> niets af; iedereen kan zo gratis Plus krijgen. Vervang dit vóór livegang door een echte
> betaalprovider (bijv. Stripe Checkout + webhook). Het datamodel is erop voorbereid
> (`users.plan`, `users.plus_until`, `payments`-tabel). Een echte betaling moet met
> `simulated = 0` worden opgeslagen, anders geldt de bewaarplicht hieronder niet.

### Bewaarplicht betalingen

Echte betalingen vallen onder de fiscale bewaarplicht (AVG art. 17 lid 3 sub b). Bij het
verwijderen van een account worden ze daarom niet gewist, maar losgekoppeld van het account
en beperkt tot de factuurgegevens (bedrag, datum, referentie, naam, e-mail). Ze worden bewaard
tot het einde van het 7e jaar na betaling en daarna automatisch opgeruimd (bij het starten van
de server en daarna dagelijks). Gesimuleerde betalingen worden gewoon gewist.
*Laat de termijn en de bewaarde gegevens vóór livegang controleren door een boekhouder.*

## Snel starten

Vereist: **Node.js 20.19+ of 22.12+** (voor Vite 8).

```bash
npm install
npm run dev
```

- Frontend: <http://localhost:5173>
- API: <http://localhost:3001>

Vite proxyt `/api` en `/uploads` naar de API-server, dus je gebruikt alleen de frontend-URL.

Overige scripts:

```bash
npm run typecheck   # TypeScript-check van frontend én server
npm run build       # bouwt de frontend naar dist/
npm start           # productie: serveert API + frontend op poort 3001 (eerst build!)
```

### Omgevingsvariabelen

| Variabele | Doel |
| --- | --- |
| `FOODTRAIL_SECRET` | Sleutel voor login-tokens, min. 32 tekens. **Verplicht in productie**: zonder start de server niet. Genereren: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `TRUST_PROXY` | Zet op `1` als de app achter één reverse proxy draait (de meeste hosting). Anders delen alle bezoekers één IP-adres en dus één inlog-/zoeklimiet. |
| `FOODTRAIL_CONTACT` | E-mail of URL in de User-Agent naar OpenStreetMap. **Verplicht** volgens het Nominatim-gebruiksbeleid. |
| `NOMINATIM_URL` | Zoekdienst (standaard `https://nominatim.openstreetmap.org`). Om over te stappen naar een eigen of betaalde Nominatim zonder code-aanpassing. |
| `PORT` | Poort van de server (standaard `3001`). |

Voorbeeld (PowerShell):

```powershell
$env:FOODTRAIL_SECRET = "<64 tekens uit het commando hierboven>"
$env:FOODTRAIL_CONTACT = "jij@voorbeeld.nl"
npm run build; npm start
```

## Externe diensten

FoodTrail gebruikt geen betaalde API's of API-keys, wel deze gratis diensten op basis van
OpenStreetMap. Elk heeft eigen voorwaarden:

| Dienst | Waarvoor | Let op |
| --- | --- | --- |
| [OpenFreeMap](https://openfreemap.org) | Kaartstijl Positron (licht) en Dark | Gratis, ook commercieel; geen SLA. Zelf te hosten. |
| [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) | Plekken en adressen zoeken | Geen auto-complete, max. 1 verzoek/sec voor alle gebruikers samen, bedoeld voor een "gematigd" aantal gebruikers. |
| [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API) | Restaurants in de buurt | Openbare servers met fair use; probeert bij storing automatisch andere mirrors. |

Alle kaart- en zoekdata komt van **© OpenStreetMap-bijdragers** (licentie
[ODbL](https://opendatacommons.org/licenses/odbl/)); de bronvermelding staat op de kaart en
onder de zoekresultaten en mag niet worden weggehaald.

### Zoeken & het Nominatim-gebruiksbeleid

Het [gebruiksbeleid](https://operations.osmfoundation.org/policies/nominatim/) verbiedt
auto-complete en staat maximaal **1 verzoek per seconde voor alle gebruikers samen** toe.
Daarom zoekt FoodTrail alleen op Enter/knop, loopt elk verzoek via één wachtrij op de
server (≥ 1,1 s ertussen, max. 5 wachtend), worden resultaten 24 uur gecachet en mag één
gebruiker max. 10 zoekopdrachten per minuut doen. Bij veel gebruikers: overstappen op een
eigen of betaalde Nominatim via `NOMINATIM_URL`.

## Beveiliging

- Wachtwoorden met bcrypt; login via JWT in een httpOnly-cookie (`secure` in productie).
- Max. 5 mislukte inlogpogingen per account en 20 per IP-adres per 15 minuten; ook een
  limiet op registraties en op wachtwoordcontroles binnen een sessie.
- Sessies zijn intrekbaar: wachtwoord wijzigen of "uitloggen op alle apparaten" maakt
  andere sessies direct ongeldig.
- Minimaal 8 tekens voor nieuwe wachtwoorden; de reactietijd verraadt niet of een
  e-mailadres bestaat.
- Security-headers en een Content-Security-Policy via `helmet`.
- Alleen interne paden als redirect na inloggen (geen open redirect).

De limieten worden in het geheugen bijgehouden. Bij meerdere server-instanties moeten ze naar
gedeelde opslag (bijv. Redis).

## Techniek

| Laag | Keuze |
| --- | --- |
| Frontend | React 18 + TypeScript, Vite 8, React Router 7 |
| Kaart | Leaflet + react-leaflet, react-leaflet-cluster; kaartstijl via MapLibre GL 6 (OpenFreeMap) |
| Grafieken | Recharts |
| Backend | Express 4 + TypeScript (via `tsx`), helmet |
| Database | SQLite (`better-sqlite3`) |
| Auth | bcryptjs + JWT (httpOnly cookie) met sessie-versies |
| Zoeken | Nominatim (geproxyd en gecachet via de backend), Overpass voor de buurt |
| Uploads | Multer, opgeslagen in `uploads/`, alleen via een ingelogde route opvraagbaar |

## Projectstructuur

```
FoodTrail/
├─ server/                 # Express API
│  ├─ index.ts             # server-entry, helmet/CSP, routes, opruimtaak betalingen
│  ├─ db.ts                # SQLite-schema + migraties
│  ├─ auth.ts              # JWT, cookies, sessie-intrekking
│  ├─ plan.ts              # Plus-status van een gebruiker
│  ├─ rateLimit.ts         # limieten tegen brute force
│  └─ routes/              # auth, places, visits, wishlist, stats, billing, export, uploads
├─ src/                    # React-frontend
│  ├─ pages/               # Landing, Auth, Map, Visits, Recap, Wishlist, Plus, Profile
│  ├─ components/          # BaseTiles (kaartstijl), PlaceField/PlaceSearch, AddVisit-/EditVisit-/CheckoutModal, ...
│  ├─ context/             # Auth, Theme, Data
│  └─ styles/              # design-system (global.css)
├─ data/                   # SQLite-bestand (gitignored)
└─ uploads/                # geüploade foto's (gitignored)
```

## Kleurenpalet

| Rol | Kleur |
| --- | --- |
| Terracotta (merk) | `#E4572E` |
| Deep teal (accent) | `#17877A` |
| Amber (rating) | `#FFC145` |
| Warm off-white (achtergrond) | `#FBF6F0` |

## Data resetten

De database staat in `data/foodtrail.db`, foto's in `uploads/`. Stop de server en verwijder
beide mappen voor een schone start.

## Nog te doen vóór livegang

- [ ] Echte betalingen (bijv. Stripe) i.p.v. de gesimuleerde checkout
- [ ] "Wachtwoord vergeten" (vereist een dienst om e-mail te versturen)
- [ ] Privacyverklaring, algemene voorwaarden, KvK/btw, herroepingsrecht bij het abonnement
- [ ] Hosting met blijvende opslag, HTTPS en back-ups; productietest op die hosting
- [ ] EXIF-locatiegegevens uit geüploade foto's halen
- [ ] Geautomatiseerde tests (vooral auth, betalingen, account verwijderen)
- [ ] Kleinere JavaScript-bundel (kaart pas laden als hij nodig is)
