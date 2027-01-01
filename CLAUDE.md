# Mi legyen a kaja? – munkarend

- A tulajdonos kérése: minden változtatás után **gyorsteszt, majd önálló élesítés** (beolvasztás a `main` ágba, kérdezés nélkül).
- Gyorsteszt: `python3 -m http.server`, majd Playwright-tal betölteni az oldalt, végigkattintani a nézeteket (Raktár, Receptek, Bolt, Költség, Napló, Beállít), és ellenőrizni, hogy nincs `pageerror`. Recept-adat változásnál: minden hozzávaló-kulcs létezzen a `CATALOG_SRC`-ben.
- Élesítés: a GitHub Pages a `main` ágból szolgálja ki a weboldalt; az Android app (TWA) ezt tölti be, és a service worker magától frissül. Minden kiadásnál emeld a `VER`-t (`app.js`) és a `CACHE` nevét (`sw.js`).
- Az APK-t a `.github/workflows/apk.yml` építi (`apk-latest` kiadás); csak kézi indításra (Actions → Run workflow) vagy `v*` címkére fut.
- A felület nyelve magyar, stílusa retro pixel art.
- Közös raktár: `sync.js` (Firestore, v1.41 óta minden a `kaja/{kód}/meta` alatt: listánként egy `l_*` dokumentum, tételenként egy mező; a régi gyűjteményekből a `migrate()` hozza át), SDK a `vendor/` mappában, beállítás a `firebase-config.js`-ben. Szinkron-teszthez a service workert blokkolni kell a Playwright kontextusban (`serviceWorkers:"block"`), és a `vendor/firebase-*.js` kéréseket hamis SDK-val kiváltani.
- Szerver-kapacitás (becslés, nem terheléses teszt): a Firestore ingyenes kerete napi 50 000 olvasás és 20 000 írás. Egy megnyitás legfeljebb 18 olvasás (5 lista + 13 beállítás), a tételek számától függetlenül, így kb. 120–350 aktív család/nap (v1.40-ig kb. 15–80). Egy lista legfeljebb 1 MB lehet. GitHub Pages: kb. 100 GB/hó. Új szinkronizált adatnál ne hozz létre tételenkénti dokumentumot.
- Kódolási minta: minden bővítmény külön fájl, az `app.js` csak horgokon hívja (`window.FX`, `window.MORE`, `window.UI`…). Új funkciót lehetőleg így tegyél be, ne az `app.js`-be.
- Mentés: `ld(kulcs, alapérték)` – ha a tárolt JSON típusa eltér az alapértéktől (pl. tömb helyett objektum), az alapérték számít (v1.37). Új tárolt adatnál is ezt használd.
- Új JS fájlnál: `index.html` betöltőlista + `sw.js` `FILES` lista, és emeld a `CACHE`-t.

## Munkamódszer
Andrej Karpathy megfigyelései alapján (multica-ai/andrej-karpathy-skills), ehhez a projekthez igazítva.

1. **Előbb gondolkodj.** Mondd ki a feltevéseidet. Ha a kérés kétféleképpen érthető, és a kettő mást eredményez, kérdezz; ha nem, válaszd a kézenfekvőt, és írd le, mit választottál. Ha van egyszerűbb út, mondd meg. A gyorsteszt utáni élesítéshez nem kell kérdezni (a tulajdonos kérése).
2. **Egyszerűség.** Csak azt építsd meg, amit kértek: kéretlen funkció, egyszer használt absztrakció, nem kért beállítás nélkül. Ha 200 sor helyett 50 is elég, írd át.
3. **Sebészi pontosság.** Csak ahhoz nyúlj, amit a kérés érint; a szomszédos kódot, megjegyzést, formázást ne „szépítsd”, a meglévő stílust kövesd. A nem kapcsolódó hibát vagy holt kódot jelezd, de kérés nélkül ne javítsd. Ami a saját változásod miatt maradt árván, azt töröld. Minden módosított sor vezethető legyen vissza a kérésre.
4. **Ellenőrizhető cél.** Hibánál előbb reprodukáld (lehetőleg teszttel), csak utána javíts. Többlépéses munkánál írj rövid tervet, lépésenként ellenőrzéssel. Csak akkor mondd, hogy kész, ha az ellenőrzés le is futott (a fenti gyorsteszt).

## Fájlok (betöltési sorrendben, `index.html`)

| Fájl | Mi van benne |
|---|---|
| `sprites.js` | pixel art sprite-ok (12×12 rács, `PAL`); a kártyákon adat-URI-s `<img>`-ként jelennek meg, nem inline SVG-ként (v1.36: a Receptek lista DOM-ja 40 000 → 5 000 elem) |
| `data.js` | termékkészlet (`CATALOG_SRC`: név, kategória, egység, hely f/p/z, eltarthatóság, boltárak) és alap receptek |
| `data2.js` | bővítés: ünnepi, zsúr- és klasszikus magyar receptek, „Figyelj erre” pontosítások |
| `tudas.js` | Konyhai tudástár (`TUDAS`) |
| `scenes.js` | animált raktár-helyszínek (hűtő, spájz, fagyasztó) |
| `firebase-config.js` | Firebase webes beállítás (nem titok, a szabályok védenek) |
| `app.js` | `VER`, alap állapot és nézetek (Raktár, Receptek, Bolt, Költség, Napló, Beállít), `ld()` mentés |
| `sync.js` | közös raktár: Firestore szinkron (`kaja/{kód}/meta`: `l_items`, `l_shop`, `l_meals`, `l_exps`, `l_recipes` + beállítások) |
| `features.js` | heti menü, kedvencek, diéta, maradék, szezon/ünnep, főzés mód, bolti mód, vonalkód, blokk-OCR, értesítés, kitűzők, pazarlás, gyerek mód (`window.FX`) |
| `extras.js` | telepítési útmutató, a készlet értéke forintban |
| `more.js` | ár-előzmények, költségkeret, havi kimutatás, megosztás, előfőzés, naptár, statisztika, vendégvárás, recept szövegből, napi mentés (`window.MORE`) |
| `veszkeszlet.js` | vészhelyzeti készlet (72 órás csomag) a Bolt nézetben |
| `unnep.js` | Ünnepi menü, szülinapi zsúrtervező rágcsa-kalkulátorral, `UNNEP.guessLoc` |
| `heti.js` | Bevásárlás-tervező a Boltban: pénz, napok (1–31), létszám, étvágy; a heti menüből a készlet levonásával; „Pénzhez igazítás” |
| `ui.js` | kompakt fejléc, globális kereső, lebegő + gomb, Napló alfülek (`window.UI`) |
| `chef-lines.js`, `chef.js` | Apróséf és a szövegtára: alapból csak kérésre beszél; főzés módban külön beállítás szerint (alapból „Sokat dumál”) magától is |
| `nativ.js` | nagyítás tiltása iOS-en, teljes képernyő a telepített Android appban |
| `bemutato/` | képes bemutató és letöltőoldal (önálló oldal, az app nem tölti be, a SW nem tárolja előre) |
| `vendor/` | Firebase compat SDK, betűk, `ocr/` (tesseract.js + magyar, a SW nem tárolja előre), `zxing/` (csak szükség esetén töltődik) |

`receptek-hu.json`: feltöltött adatfájl (egységek, receptek), a kód jelenleg nem használja.

## Felismerés (`features.js`) – részletek

- Vonalkód: elsődlegesen a böngésző `BarcodeDetector`-a, tartalék a `vendor/zxing/` (Apache-2.0). Kamerateszthez Chromium `--use-fake-device-for-media-stream --use-file-for-fake-video-capture=<fájl>.y4m`.
- Blokkolvasó: tételes felismerés (súly-/darabsor, kedvezmény, magyar rövidítések `RCABBR`), helyet és lejáratot javasol, a javításokat a `kajax.rcmap` kulcson tanulja.
- Heti menübe nem kerülnek a `party` jelzésű receptek (italok, partifalatok).
- OCR-képváltozatok (`ocrVariant`, `NV`=10): Otsu, pöttyös, helyi (Bradley) küszöb árnyékra/csillanásra, legjobb színcsatorna, gamma, élesítés, dombornyomás (Sobel), vastagítás; fotónál elforgatva is (`FX.ocrRead`, `PHPLAN`/`PHROT`). OCR-módok: csak szám / betűvel / egysoros / ritkás (`ocrSet`). Dátum: hónapnevek 7 nyelven, római hónap, tagolás nélküli (ÉÉÉÉHHNN, NNHHÉÉ), hónap/év, betűközös számok, kulcsszavak sok nyelven; teljes dátumig keres. Vonalkód: GS1 (DataMatrix, QR Digital Link, GS1-128) → lejárat (17/15), súly (310n), térfogat (315n), tétel – `FX.parseGS1`; ZXing változatok (inverz, 90°, globális küszöb, kontraszt, teljes kép), fényerő-figyelés (`lightTip`), GS1-ország (`gsCountry`), többnyelvű termékszótár (`SYN`). Tesztek: szintetikus képek (pöttyös, sötét, inverz, dombornyomott, elforgatott) és rajzolt EAN-13 / DataMatrix a Playwright-ban; a helyes EAN ellenőrzőszámára figyelj.

## GitHub Actions költség és zárolás
- **GitHub Actions (2027. január 1.):** a fiók számlázási okból zárolt, a költségkeret 0 USD: workflow nem indul, zöld CI-re a feloldásig ne várj, a helyi tesztek eredményét jelentsd. Szabályok: időkorlát legfeljebb 20 perc, az új push leállítja a régi futást, APK csak `v*` címkére vagy kézi indításra, macOS / Windows csak ha muszáj. Részletek: README, „GitHub Actions költség és zárolás”.
