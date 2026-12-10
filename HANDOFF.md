# Huvudräkning: överlämning

**Vad:** installerbar webbapp (PWA) för huvudräkning. En app, tre spår: högskoleprovet (HP) först, sedan gymnasiet och grundskolan.
**Läge:** version 0.1, nivå 1 (Tal) klar. Nivå 2–5 visas som "Kommer".

## Beslut
- Väg B: gemensam motor, ett spår i taget, HP först. Nivå 1–4 är förkunskaper från grundskola och gymnasium, nivå 5 är provsituationen.
- Alla nivåer öppna. Ingen lärarvy, inga konton, inga skrivna förklaringar i version 1.
- Godkänt 2026-12-10: ekvationer, räkneordning och negativa tal ingår, klockan på som standard, personbästa kräver 80 %, HP-utmaning 10 uppgifter på 5 minuter, variabelmallar i jämförelser.
- Resultat stannar på telefonen. Appen frågar inte efter namn.
- Lexend som typsnitt: tydliga siffror och en nolla utan snedstreck.

## Var saker finns
- `js/skills.js` färdigheter och uppgifter. Ny färdighet läggs till här.
- `js/tracks.js` spår och nivåer. `js/adapt.js` regler för svårighet. `js/round.js` omgångens innehåll.
- `js/state.js` svar, misstag, personbästa, kontroll av säkerhetskopia. `js/store.js` lagring.
- `js/app.js` alla skärmar. `sw.js` offline. Nya filer måste in i `ASSETS`, annars faller testet.
- Design: `docs/superpowers/specs/`. Byggplan: `docs/superpowers/plans/`.

## Kontrollera
- `npm test` (Node 22) logik, facit och cachelista.
- `python3 tests/browser.py` (Playwright) hela appen i mobilstorlek, även utan server.

## Släppa
1. Höj `VERSION` i `sw.js`.
2. Ladda upp allt till GitHub, Pages från `main` och `/ (root)`.
3. Byt aldrig adress efter att elever har börjat: resultaten hör ihop med adressen.

## Kvar
- Testa installation, flygplansläge och uppdatering på riktig iPhone och Android.
- Läraren granskar 20 exempel per färdighet. Måltiderna i `skills.js` är uppskattade.
- Nästa: bråkknapp och nivå 2. Nivåtestet byggs när nivå 1–4 finns. Flerval och mallar kommer med nivå 5.
