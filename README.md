# Wettkampf-Programm Schulsport Bayern

Badminton, Tischtennis, Volleyball, Handball und Basketball in einem Programm. Die Sportart wird oben umgeschaltet. Badminton und Tischtennis liegen im Hauptordner, die drei Ballsportarten in **ballspiele/** (Quelltexte: ballspiele/quellen, Bau mit `python3 bauen.py`).

- **index.html** – Auswertung für die Zentrale (PC/Mac): Rahmendaten, Mannschaften, Spielbögen, Spielfelder, Endergebnis, Druck, Ergebnis-Scanner per Webcam
- **zaehler.html** – Zähl-App für die iPads an den Feldern (wird über den Laufzettel-QR geöffnet)
- **betreuer.html** – Seite für die Betreuer (über den Betreuer-QR): Name, Ersatz für kranke Spieler, Aufstellung je Begegnung → QR an die Turnierleitung
- **meldebogen-vorlage.html** – Vorlage für den Meldebogen, den die Auswertung per Knopfdruck erzeugt (Datei per E-Mail an die Schulen, Rücklauf als .json)
- **sw.js** – sorgt dafür, dass beide Seiten nach dem ersten Öffnen auch ohne Internet laufen
- **lib/** – QR-Bibliotheken (qrcode-generator, MIT, © Kazuhiko Arase; jsQR, Apache-2.0, © Cosmo Wolfe), pdf-lib (MIT, © Andrew Dillon) und die unveränderten Formulare „Schülerliste“ (schuelerliste.pdf) und „Rangliste Badminton“ (rangliste.pdf) der Landesstelle für den Schulsport, die der Meldebogen ausfüllt

Alle Wettkampf- und Schülerdaten bleiben im Browser der Geräte. In diesem Ordner liegen keine personenbezogenen Daten.

Auswertungslogik nach dem Excel-Auswertungsprogramm „Badminton 2er–5er-Begegnung“ von Jochen Wöhlte.
