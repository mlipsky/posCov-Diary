# Tagebuch

Kleine Web-App für ein tägliches Befinden-Tagebuch: Energie, Schlaf, Beschwerden, Aktivität, Verlauf und ein PDF-Bericht für Arzttermine. Läuft offline, ohne Konto, ohne Server.

## Das Wichtigste zuerst

**In dieses Repo gehört nur Code.** Echte Einträge, Backups, Berichte und Screenshots mit echten Werten nie einchecken, auch nicht kurz zum Testen. Git behält alte Stände. Zum Testen gibt es die Beispielansicht: Adresse mit `?demo=1` öffnen.

Die Einträge liegen nur im Speicher des Geräts, auf dem die App benutzt wird.

## Veröffentlichen mit GitHub Pages

1. Im Repo **Settings → Pages** öffnen.
2. Bei **Source** „Deploy from a branch“ wählen, Branch `main`, Ordner `/ (root)`, dann **Save**.
3. Nach ein bis zwei Minuten zeigt die Seite die Adresse der App an.

Die Adresse danach nicht mehr ändern. Der Speicher hängt an der Adresse: Wird das Repo umbenannt, startet die App leer, und die Einträge müssen per Backup übernommen werden.

## Auf dem iPhone einrichten

1. Adresse in **Safari** öffnen.
2. **Teilen → Zum Home-Bildschirm**.
3. Ab jetzt nur das neue Symbol benutzen. Safari und die Homescreen-App speichern getrennt.

Vor dem Löschen der App, einem Handywechsel oder größeren Updates unter **Mehr → Backup machen** sichern.

## Weiterentwickeln

```bash
git clone https://github.com/mlipsky/posCov-Diary.git
cd posCov-Diary
npm start        # http://localhost:8000/?demo=1
npm test         # Tests, braucht Node 20 oder neuer
```

Am Anfang `git pull`, am Ende `git add -A`, `git commit -m "Was sich geändert hat"` und `git push`. Es gibt keinen Build-Schritt und keine Abhängigkeiten. Jeder Push auf `main` geht live. Die App holt sich neue Versionen beim nächsten Öffnen mit Internet.

| Datei | Aufgabe |
|---|---|
| `js/app.js` | Ansichten und Ablauf |
| `js/ui.js` | Regler, Auswahl, Fenster, Teilen |
| `js/store.js` | Speichern auf dem Gerät, Prüfung importierter Daten |
| `js/stats.js` | Auswertung: Belastung, Crash-Phasen, Mittelwerte |
| `js/crash.js` | Freiwillige Crash-Details |
| `js/did.js` | Tätigkeiten des Tages und Vorschläge |
| `js/window.js` | Zeitfenster für Treffen, Kalenderdatei |
| `js/meds.js` | Medikamentenliste und ihre Änderungen |
| `js/chart.js` | Diagramm im Verlauf |
| `js/report.js`, `js/pdf.js` | Arztbericht |
| `js/backup.js` | Verschlüsseltes Backup, Zusammenführen, CSV |
| `js/guide.js` | Ratgeber-Texte mit Quellen. `CHECKED` nach jeder Prüfung anpassen |
| `js/demo.js` | Erfundene Beispieldaten |
| `sw.js` | Offline-Betrieb. Neue Dateien hier in `FILES` eintragen |

## Grenzen

- Keine Daten von Uhr oder Apple Health. Die App kann nicht selbst klingeln, Zeitfenster erinnern über den Kalender. Dafür bräuchte es eine native App oder einen Server.
- Einträge sind in der App nicht extra gesperrt. Schutz bietet der Gerätecode.
- Alle Seiten unter derselben `github.io`-Adresse teilen sich den Browserspeicher. Andere eigene Projekte dort sollten keinen fremden Code laden.
- Der Ratgeber ist allgemein gehalten und noch nicht ärztlich gegengelesen. Vor einer öffentlichen Verteilung nachholen und Quellen neu prüfen.
- Die App wertet nur aus, was eingetragen wurde. Sie stellt keine Diagnosen.
