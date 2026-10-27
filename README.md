# 🍽️ FoodTrail

Registreer waar je hebt gegeten en zie je culinaire reis groeien op een
persoonlijke kaart. Beoordeel restaurants, houd een wishlist bij en bekijk je
eigen statistieken.

![stack](https://img.shields.io/badge/React-18-blue) ![stack](https://img.shields.io/badge/Express-4-black) ![stack](https://img.shields.io/badge/SQLite-better--sqlite3-green)

## Functies

- **Publieke landingspagina** — je kunt vrij rondkijken; inloggen is pas nodig zodra je een pagina (Kaart/Bezoeken/Recap/Wishlist) opent of een bezoek wilt opslaan. Na inloggen kom je automatisch terug op de plek waar je heen wilde.
- **Inloggen & registreren** — veilige auth met bcrypt-wachtwoorden en JWT in een httpOnly-cookie.
- **Plek toevoegen** — twee manieren:
  - **Zoeken**: op naam of adres, gefilterd op **alleen eetgelegenheden** (restaurant, café, bar, bakkerij, ijssalon…). Willekeurige winkels vallen weg.
  - **Handmatig**: staat je restaurant niet op OpenStreetMap? Typ de naam, zoek een adres en zet/versleep zelf een pin op de kaart.
- **Interactieve kaart** — al je bezoeken en wishlist-plekken als pins, met foto's in de popups.
  - **Restaurants in de buurt**: zoom in en zie eetgelegenheden uit OpenStreetMap (via Overpass). Nog niet bezochte plekken hebben een open stip 🍴, bezochte een gevulde pin 🍽️. Klik een plek aan om (nog) een bezoek toe te voegen.
  - **Clustering**: bij uitzoomen worden bezoeken samengevoegd tot genummerde clusters.
- **Bezoeken bewerken/verwijderen** — vanuit de lijst óf de kaart-popup.
- **Profielpagina** — naam, e-mail en wachtwoord wijzigen, abonnementsstatus + betaalgeschiedenis, en account verwijderen.
- **Beoordelingen** — sterren (1–5), prijsniveau (€–€€€€), keuken, gerecht, notities en een foto-upload per bezoek.
- **Bezoeken-overzicht** — zoeken, filteren op keuken en sorteren.
- **Recap-dashboard** — totalen, favoriete keuken, bezoeken per maand (staafdiagram), keukenverdeling (cirkeldiagram) en je best beoordeelde plekken.
- **Wishlist** — plekken die je nog wilt proberen.
- **FoodTrail Plus** — premium-abonnement (gesimuleerde betaling). Loggen blijft gratis en onbeperkt; Plus ontgrendelt geavanceerde Recap (grafieken + "Wrapped") en data-export (JSON/CSV). Maand- of jaarabonnement, opzegbaar.
- **Dark mode** & responsive design.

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

De betaling is **gesimuleerd** (`/api/billing/checkout` upgradet direct, schrijft niets af). Vervang dit later door Stripe Checkout + webhook — de datamodellen (`users.plan`, `users.plus_until`, `payments`-tabel) zijn er al op voorbereid.

## Kleurenpalet

| Rol | Kleur |
| --- | --- |
| Terracotta (merk) | `#E4572E` |
| Deep teal (accent) | `#17877A` |
| Amber (rating) | `#FFC145` |
| Warm off-white (achtergrond) | `#FBF6F0` |

## Snel starten

```bash
npm install
npm run dev
```

- Frontend: <http://localhost:5173>
- API: <http://localhost:3001>

Vite proxyt `/api` en `/uploads` automatisch naar de API-server, dus je gebruikt
alleen de frontend-URL.

### Productie-build

```bash
npm run build   # bouwt de frontend naar dist/
npm start       # serveert API + frontend op poort 3001
```

Zet in productie een eigen secret:

```bash
# PowerShell
$env:FOODTRAIL_SECRET = "een-lange-willekeurige-string"
```

## Techniek

| Laag | Keuze |
| --- | --- |
| Frontend | React 18 + TypeScript + Vite, React Router |
| Kaart | Leaflet + react-leaflet, CARTO/OpenStreetMap-tiles |
| Grafieken | Recharts |
| Backend | Express + TypeScript (via `tsx`) |
| Database | SQLite (`better-sqlite3`) |
| Auth | bcryptjs + JWT (httpOnly cookie) |
| Zoeken | OpenStreetMap Nominatim (geproxyd via de backend) |
| Uploads | Multer (opgeslagen in `uploads/`) |

## Projectstructuur

```
FoodTrail/
├─ server/            # Express API
│  ├─ index.ts        # server-entry
│  ├─ db.ts           # SQLite-schema
│  ├─ auth.ts         # JWT + cookies
│  └─ routes/         # auth, places, visits, wishlist, stats
├─ src/               # React-frontend
│  ├─ pages/          # Auth, Map, Visits, Recap, Wishlist
│  ├─ components/     # PlaceSearch, StarRating, AddVisitModal, VisitCard, ...
│  ├─ context/        # Auth, Theme, Data
│  └─ styles/         # design-system (global.css)
├─ data/              # SQLite-bestand (gitignored)
└─ uploads/           # geüploade foto's (gitignored)
```

## Data resetten

De database staat in `data/foodtrail.db`. Stop de server en verwijder de
`data/`-map voor een schone start.

## Opmerkingen

- Nominatim heeft een fair-use beleid; zoekresultaten worden 10 min gecachet.
- Alles draait lokaal — er zijn geen externe accounts of betaalde API-keys nodig.
