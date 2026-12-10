# Huvudräkning: design för HP-spåret, version 1

10 december 2026

## Syfte och avgränsning

HP-spåret bygger upp huvudräkningen från grundskolans och gymnasiets matematik till högskoleprovets tempo. Den som är osäker på bråk eller multiplikationstabeller förlorar tid på provets procent- och jämförelseuppgifter, och därför ingår grunderna i spåret.

Tempot är högt: de 22 uppgifterna i delproven XYZ och KVA har tillsammans en rekommenderad provtid på 22 minuter ([provpass från oktober 2021](https://www.studera.nu/globalassets/hogskoleprovet/hp-2021-10-24/211024-provpass-1-kvant.pdf)). Det motsvarar en minut per uppgift, inklusive läsning.

**Mål:** eleven räknar snabbare utan att träffsäkerheten sjunker.

**Ingår i version 1:** fem nivåer, nivåtest, anpassning, felträning, tidtagning, resultathistorik och offline-stöd.

**Ingår inte:** lärarvy, elevkonton, synkronisering, topplistor, skrivna förklaringar, geometri samt delproven NOG och DTK. Uppgifterna skapas av appen och kopieras inte från tidigare prov.

## Fem nivåer från grundskola till HP

Nivå 1–4 täcker förkunskaperna och nivå 5 tränar provsituationen. Alla nivåer är öppna från start.

| Nivå | Grund | Färdigheter | Exempel |
| --- | --- | --- | --- |
| 1. Tal | Grundskola | Addition och subtraktion, multiplikation, division, räkneordning | 18 × 7 = 126 |
| 2. Bråk och decimaltal | Grundskola | Förkorta, jämföra, räkna med bråk, omvandla mellan bråk och decimaltal | 2/3 + 1/6 = 5/6 |
| 3. Procent | Grundskola och gymnasium | Andel av ett tal, finna det hela, procentuell förändring, upprepad förändring | 15 % av 240 = 36 |
| 4. Potenser och ekvationer | Gymnasium | Negativa tal, potensregler och tiopotenser, kvadrater och rötter, enkla ekvationer | 3x + 5 = 20 ger x = 5 |
| 5. HP-utmaning | Högskoleprovet | Överslag, jämförelse av två kvantiteter, blandat från nivå 1–4 | 49,7 × 20,3 ≈ 1 000 |

### Gemensam motor

Nivå 1–4 innehåller 16 färdigheter och nivå 5 lägger till två. Varje färdighet byggs en gång, med egen uppgiftsgenerator, tre svårighetsgrader, svarssätt och måltid. Ett spår är en lista över färdigheter och svårighetsgrader.

Gymnasie- och grundskolespåren återanvänder därför nivå 1–4 och kompletteras med egna talområden och ordningsföljd.

### Förkunskaper kopplas ihop

Varje färdighet anger vilka färdigheter den bygger på. Procentuell förändring bygger till exempel på att förkorta bråk, som i sin tur bygger på multiplikation och division.

Efter tre fel på de fem senaste uppgifterna inom en färdighet föreslår appen träning på förkunskapen. Eleven kan tacka nej.

## Nivåtest och anpassning

Nivåtestet tar högst två minuter, kan hoppas över och kan göras om.

1. Eleven får två uppgifter från nivå 1, därefter två från nivå 2, 3 och 4.
2. Vid ett fel av två ges en tredje uppgift på samma nivå, så att ett slarvfel inte avgör.
3. Testet slutar när eleven har två fel på samma nivå, när tiden är ute eller när nivå 4 är klar.
4. Appen föreslår nivån där testet slutade, eller nivå 5 om alla fyra nivåer klarades.

Knappen "Vet inte" räknas som fel och minskar behovet av att gissa. Den som hoppar över testet börjar på nivå 1 men kan välja fritt.

### Regler för svårighetsgrad

| Läge | Regel |
| --- | --- |
| Höj | Minst fyra rätt av de fem senaste och mediantid inom måltiden |
| Sänk | Två fel av de tre senaste |
| Klockan avstängd | Endast träffsäkerheten räknas |

En omgång med tio uppgifter består normalt av sex från vald nivå, tre från tidigare misstag och en repetition från en lägre nivå. Saknas misstag eller lägre nivå fylls omgången med uppgifter från vald nivå.

Ett misstag återkommer först som samma uppgift och därefter med nya tal. Det stryks när eleven har svarat rätt två olika dagar.

## Svarssätt

Nivå 1–4 besvaras med appens egen knappsats och nivå 5 med flerval. Att jämföra bråk på nivå 2 besvaras genom att trycka på det största.

### Knappsats

Knappsatsen har siffrorna 0–9, decimalkomma, minustecken, bråk, radera och klar. Bråkknappen öppnar två fält, täljare och nämnare, och ett redan skrivet tal blir täljare. Telefonens eget tangentbord visas aldrig.

| Eleven svarar | Rätt svar | Bedömning |
| --- | --- | --- |
| 6/8 | 3/4 | Rätt, samma värde |
| 0,75 | 3/4 | Rätt, om uppgiften inte kräver bråkform |
| 6/8 i uppgiften "Förkorta" | 3/4 | "Rätt värde, förkorta mer", ett nytt försök |
| 0,33 | 1/3 | Fel, eftersom värdet är avrundat |

Bråk räknas med heltal i täljare och nämnare, så att avrundning aldrig ger felaktig rättning. Procenttecken och enheter står färdiga efter svarsfältet. Blandad form, till exempel 1 1/2, stöds inte i version 1.

### Flerval

Överslag och blandade uppgifter har fyra alternativ, varav ett är rätt. De felaktiga alternativen bygger på vanliga misstag. Om ett pris höjs med 20 % och sedan sänks med 20 % är rätt svar −4 %, och 0 % är ett av alternativen.

Jämförelser följer KVA: A) I är större, B) II är större, C) lika, D) informationen är otillräcklig. Med enbart tal blir D aldrig rätt, och eleven lär sig då att bortse från alternativet. Ungefär var tredje jämförelse hämtas därför från tolv mallar med variabler.

I åtta av mallarna är D rätt. I fyra går svaret att avgöra trots variabeln, så att eleven inte lär sig att variabel alltid betyder D.

| Mall | Villkor | Kvantitet I | Kvantitet II | Rätt | Motivering |
| --- | --- | --- | --- | --- | --- |
| 1 | x är ett reellt tal | x² | x | D | x = 2 ger I, x = 1/2 ger II |
| 2 | x > 0 | 1/x | x | D | x = 2 ger II, x = 1/2 ger I |
| 3 | x är ett reellt tal | 2x | x | D | x = 1 ger I, x = −1 ger II |
| 4 | x² = 49 | x | 7 | D | x = 7 ger lika, x = −7 ger II |
| 5 | a + b = 10 | a | b | D | a = 6 ger I, a = 4 ger II |
| 6 | x > 3 och y > 2 | x − y | 1 | D | x = 10, y = 3 ger I, x = 4, y = 3 ger lika |
| 7 | Ett pris höjs med p % och sänks sedan med q %, där p > q > 0 | Slutpriset | Ursprungspriset | D | p = 20, q = 10 ger I, p = 20, q = 19 ger II |
| 8 | a och b är heltal, 0 < a < b | a/b | (a + 1)/(b + 2) | D | 3/4 mot 4/6 ger I, 1/4 mot 2/6 ger II |
| 9 | x är ett reellt tal | (x + 1)² | x² + 2x | A | I är alltid 1 större |
| 10 | x > 1 | x² | x | A | Villkoret skiljer mallen från mall 1 |
| 11 | x > 0 | 20 % av x | x/5 | C | Samma uttryck |
| 12 | Ett pris x > 0 höjs med 10 % och sänks sedan med 10 % | Slutpriset | x | B | Slutpriset är 0,99x |

Talen i mall 4, 5, 6, 11 och 12 kan varieras av appen. Mallarna granskas av dig före släpp.

## Träningsomgång och resultat

Eleven väljer läge och 10, 20 eller 30 uppgifter. Skärmen visar en uppgift i taget, hur långt omgången har kommit och klockan om den är på.

| Läge | Innehåll | Klocka |
| --- | --- | --- |
| Träna | Vald nivå med anpassning | På, kan stängas av |
| Mina misstag | Endast tidigare fel | Av |
| HP-utmaning | 10 uppgifter från nivå 5 på 5 minuter | Alltid på |

Efter rätt svar kommer nästa uppgift automatiskt. Efter fel svar visas elevens svar och det rätta svaret tills eleven trycker på "Nästa".

### Resultatskärm

- Antal rätt och träffsäkerhet i procent
- Total tid och mediantid per uppgift
- Färdigheten som behöver mest träning, beräknad på de 20 senaste svaren per färdighet
- Personbästa för samma nivå och antal uppgifter

Personbästa kräver minst 80 % rätt, så att gissning inte lönar sig. Historiken visar träffsäkerhet och mediantid för de 30 senaste omgångarna i två separata diagram.

Om appen lämnas mitt i en omgång pausas den. Svaren sparas, men omgången räknas inte som personbästa.

## Installation, offline och lagring

Eleven behöver internet en gång, vid installationen. Därefter fungerar all träning i flygplansläge.

| Telefon | Installation |
| --- | --- |
| Android | Öppna länken i Chrome, välj "Installera app" |
| iPhone | Öppna länken i Safari, välj Dela och "Lägg till på hemskärmen" |

På iPhone visas installationsguiden före nivåtestet. Safari kan radera sparade data efter sju dagar utan användning, medan appar på hemskärmen är undantagna ([WebKit](https://webkit.org/tracking-prevention/)). Resultat från Safari följer inte heller säkert med till den installerade appen. Båda förhållandena kontrolleras på en fysisk iPhone före släpp.

### Data

- Resultat sparas i telefonens databas (IndexedDB). Appen frågar inte efter namn och skickar inga resultat.
- Eleven kan spara en säkerhetskopia som fil och läsa in den på en ny telefon.
- Om appen tas bort försvinner resultaten. Det står i appens inställningar.

### Teknik och uppdatering

Appen byggs i HTML, CSS och JavaScript utan ramverk och publiceras på GitHub Pages. Adressen väljs en gång, eftersom sparade resultat är knutna till den.

En ny version hämtas i bakgrunden när telefonen är uppkopplad och börjar gälla vid nästa start, aldrig under en pågående omgång.

## Vägval

Du valde väg B: gemensam motor och ett spår i taget, med HP först.

| Väg | Fördel | Nackdel |
| --- | --- | --- |
| A. Tre spår samtidigt | Alla elevgrupper får appen direkt | Mer att granska, dyrt om grunden är fel |
| B. Ett spår i taget (vald) | Elever testar tidigare, fel upptäcks billigare | Gymnasie- och grundskolespåren kommer senare |

## Kontroll före släpp

1. Varje färdighet testas med 1 000 skapade uppgifter vars svar räknas ut på ett andra, oberoende sätt.
2. Flervalsuppgifter kontrolleras så att exakt ett alternativ är rätt och inga alternativ är lika.
3. Du granskar 20 exempel per färdighet och de tolv mallarna.
4. Installation, flygplansläge och uppdatering testas på en iPhone och en Android-telefon.
5. Tre till fem elever använder appen i en vecka och skickar en skärmbild av historiken.

Elevtestet är godkänt om minst tre elever tränar minst fyra av sju dagar. Måltiderna per färdighet är uppskattningar tills de har justerats efter testet.

## Förslag att godkänna

Följande val är förslag och inte tidigare beslutade:

- [ ] Enkla ekvationer, räkneordning och negativa tal ingår, utöver det som tidigare nämnts för HP-spåret
- [ ] Klockan är på som standard i HP-spåret
- [ ] Personbästa kräver minst 80 % rätt
- [ ] HP-utmaningen har 10 uppgifter på 5 minuter
- [ ] Jämförelser innehåller variabelmallar som du granskar
