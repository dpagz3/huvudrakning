# Huvudräkning: överlämning

**Vad:** installerbar webbapp (PWA) för huvudräkning. En app, tre spår: högskoleprovet (HP) först, sedan gymnasiet och grundskolan.
**Läge:** version 0.2, nivå 1 (Tal) klar. Nivå 2–5 visas som "Kommer". Publicerad på https://dpagz3.github.io/huvudrakning/ (version 0.1; 0.2 är inte pushad än).

## Beslut
- Väg B: gemensam motor, ett spår i taget, HP först. Nivå 1–4 är förkunskaper från grundskola och gymnasium, nivå 5 är provsituationen.
- Alla nivåer öppna. Ingen lärarvy, inga konton, inga skrivna förklaringar i version 1.
- Godkänt 2026-12-10: ekvationer, räkneordning och negativa tal ingår, klockan på som standard, personbästa kräver 80 %, HP-utmaning 10 uppgifter på 5 minuter, variabelmallar i jämförelser.
- Resultat stannar på telefonen. Appen frågar inte efter namn.
- Lexend som typsnitt: tydliga siffror och en nolla utan snedstreck.
- Version 0.2: eleven kan träna en enda färdighet. Startsidan har "Blandat" (förvalt) eller en färdighet på vald nivå. Valet sparas i `settings.focus` (`null` = blandat).
  Vald färdighet: alla uppgifter därifrån, även misstagen, ingen repetition från lägre nivå. Personbästa per färdighet (`tal.mult:10`), blandat behåller `1:10`.
  Historiken visar blandat eller en färdighet, aldrig båda. "Träna mer på" visas bara när omgången har flera färdigheter.
- Lagringsformat v2. Data i v1 (app 0.1), även gamla säkerhetskopior, läses och räknas som blandat. Ändras formatet igen: höj `VERSION` i `state.js` och låt `parseBackup` läsa alla äldre versioner.

## Var saker finns
- `js/skills.js` färdigheter och uppgifter. Ny färdighet läggs till här.
- `js/tracks.js` spår och nivåer. `js/adapt.js` regler för svårighet. `js/round.js` omgångens innehåll.
- `js/state.js` svar, misstag, personbästa (`bestKey`), historik per val (`roundsFor`), kontroll och uppgradering av säkerhetskopia. `js/store.js` lagring.
- `js/round.js` `trainPlan` väljer uppgifter för blandat eller en färdighet. Fungerar för alla nivåer utan ändring.
- `js/app.js` alla skärmar. `sw.js` offline. Nya filer måste in i `ASSETS`, annars faller testet.
- Design: `docs/superpowers/specs/`. Byggplan: `docs/superpowers/plans/`.

## Kontrollera
- `npm test` (Node 22 eller senare) logik, facit, cachelista och läsning av data från 0.1. 48 tester.
- `python tests/browser.py [mapp]` (Playwright, `pip install playwright` och `python -m playwright install chromium`) hela appen i mobilstorlek, även utan server, data från 0.1 och att startsidan ryms från 320×568. Fungerar på Windows. Skärmbilder hamnar i mappen; lägg den utanför repot.
- `npm start` visar appen på http://localhost:8080/ (bara Node).

## Släppa
1. Höj `VERSION` i `sw.js`.
2. Ladda upp allt till GitHub, Pages från `main` och `/ (root)`.
3. Byt aldrig adress efter att elever har börjat: resultaten hör ihop med adressen.

## Kvar
- Testa installation, flygplansläge och uppdatering på riktig iPhone och Android.
- Läraren granskar 20 exempel per färdighet. Måltiderna i `skills.js` är uppskattade.
- På 320×568 syns bara början av färdighetsvalet ovanför knappraden; eleven får rulla. Bedöm på riktig telefon.
- Nästa: bråkknapp och nivå 2. Nivåtestet byggs när nivå 1–4 finns. Flerval och mallar kommer med nivå 5.
