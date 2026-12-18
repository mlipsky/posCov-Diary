# Regeln für dieses Projekt

- Nie echte Einträge, Namen oder Diagnosen ins Repo, in Tests, Commits oder Issues. Nur erfundene Daten (`js/demo.js`).
- Keine Server, kein Tracking, keine externen Skripte oder Schriften. Die Content-Security-Policy in `index.html` nicht lockern.
- Bedienung muss auch an sehr schlechten Tagen gehen: ein Eintrag in etwa einer Minute, große Tippflächen, keine Animationen, alles freiwillig.
- Schriftgrößen nur in rem oder em, damit die Textgröße des iPhones gilt. Ausnahme ist die Leiste unten. Auch mit 28 px und 40 px Grundgröße darf nichts seitlich überlaufen.
- Keine Angabe ist etwas anderes als 0. Leere Werte nie mit 0 oder 5 füllen.
- Bestehende Einträge müssen nach jedem Update lesbar bleiben. Bei Änderungen am Datenformat `cleanEntry` in `js/store.js` und den Backup-Import mitziehen.
- Texte auf Deutsch, per Du, kurz.
- Keine persönlichen Empfehlungen, Warnungen, Grenzwerte oder Deutungen aus den Einträgen. Sonst kann die App als Medizinprodukt gelten.
- Allgemeine Gesundheitsinformationen nur im Ratgeber (`js/guide.js`): eigene Worte, verlässliche Quelle, Prüfdatum. Der Ratgeber darf nicht auf Einträge zugreifen. Keine Medikamente oder Trainingspläne empfehlen.
- Nirgends erwähnen, für welche Person die App entstanden ist.
- Zielgerät ist ein iPhone (Safari, Homescreen-App). Nach Änderungen `npm test` und die Ansicht `?demo=1` bei 375 px prüfen.
