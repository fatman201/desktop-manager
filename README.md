# Desktop Manager

Egy operációs rendszerhez hasonló asztal Windowsra: tálca, Start menü, keresés, ablakok, feladatok, naptár,
jegyzetek, fájlok és számológép, magyar és angol felülettel. Elindítja a telepített programokat, és a tálcáján
mutatja a megnyitott ablakaikat.

## Mappák

| Mappa | Mi van benne |
| --- | --- |
| `src/` | az asztal maga (HTML, CSS, JavaScript) |
| `program/` | a Windows-program kerete (Electron) és a telepítő készítése |
| `update/` | innen frissülnek a telepített programok |

## Frissítés kiadása

1. Módosítsd a `src/` mappát, és növeld a `VERSION` értékét a `src/js/settings.js` fájlban.
2. `python3 program/build.py && python3 program/feed.py`
3. Commit és push a `main` ágra.

A program indulás után és 3 óránként megnézi az `update/update.json` fájlt, letölti a változott fájlokat, ellenőrzi az
ujjlenyomatukat (SHA-256), és a következő indításkor már az új változatot használja. Ha az nem jön be rendesen,
visszatér a beépített változatra. Ami az `update/` mappába kerül, az lefut a telepített gépeken.

## Telepítő készítése

```
cd program
npm install
python3 build.py
npx electron-builder --win --x64
```

Új telepítő csak akkor kell, ha a `program/` mappa változik. A YouTube lejátszóhoz legalább az 5.10-es telepítő kell; régebbi
programban a YouTube fül ezt írja ki, a többi rész ugyanúgy működik.

`npx electron test` (és `npx electron test/wall.js` a háttérkép mozgásához) kipróbálja a zene oldalsávot az igazi YouTube-bal (saját adatmappával, másfél perc alatt), és az
eredményt a `DM_OUT` mappába írja.
