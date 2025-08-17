Anleitung — DVD Katalog PWA

1. Entpacke die ZIP-Datei auf deinem Rechner.
2. Kopiere den Ordner auf einen Webserver oder öffne die Datei index.html lokal im Safari auf deinem iPhone (lokales Öffnen kann Einschränkungen haben; ideal ist ein einfacher Webserver).
   - Einfacher Weg: die Dateien auf einen kleinen Hosting-Dienst oder in einen lokalen Webserver (z.B. mit `python -m http.server`) legen.
3. Öffne die URL in Safari auf deinem iPhone.
4. Tippe auf Teilen → "Zum Home-Bildschirm" um die PWA wie eine App zu installieren.
5. Du kannst nun Einträge hinzufügen, Bilder als Cover hochladen und offline nutzen.

Hinweis:
- Cover-Bilder werden als Data-URL in IndexedDB gespeichert.
- Beim Editieren kann das bisherige Cover nicht automatisch in das Datei-Input zurückgeladen werden (Browser-Sicherheitsbeschränkung). Du kannst ein neues Bild auswählen.
