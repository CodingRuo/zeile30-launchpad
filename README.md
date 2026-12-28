# Zeile 30 Launchpad

Öffne dein Projekt an der letzten Cursorposition, wechsle zwischen Arbeitsansichten und behalte Git, Probleme und das letzte Prüfergebnis im Blick.

![Launchpad 2.0 mit Projekt-Hub, Smart Resume und Command Center](docs/basalt-2.png)

[Helle Darstellung](https://github.com/CodingRuo/zeile30-launchpad/blob/main/docs/kalkstein-2.png)

## Projektfarbe

Im aktuellen Projekt kannst du mit Zeile 30 Theme 2.0 die Projektfarbe des gesamten Arbeitsbereichs auswählen und zurücksetzen. Erst nach deiner Auswahl schreibt das Theme die Farben für Basalt und Kalkstein in die Workspace-Einstellungen. Die Markierung prüft keine Serververbindung.

## Öffnen

Launchpad erscheint beim Start mit leerer Tab-Leiste. Bestehende Tabs bleiben im Vordergrund. **Zeile 30 · Launchpad öffnen** ist jederzeit über die Befehlspalette erreichbar. Falls VS Code seine eigene Willkommensseite startet, kannst du **Workbench › Startup Editor** auf **none** setzen.

Mit **⌘K, dann ⇧L** auf dem Mac oder **Strg+K, dann Umschalt+L** auf Windows und Linux suchst du aus dem Editor heraus nach Projekten, Gruppen, Technologien, Ansichten und Aktionen. Im Launchpad filtert das Suchfeld direkt. Eingabe öffnet den ersten Treffer.

## Weiterarbeiten

- **Smart Resume** öffnet die zuletzt aktive Projektdatei und stellt die Cursorposition wieder her. Fehlt die Datei, öffnet sich die Dateisuche. Über den Stift kannst du eine lokale Notiz hinterlegen.
- Im **Projekt-Hub** wählst du ein Projekt aus. Der Pin hält es in der Liste, das Etikett vergibt eine Gruppe. Die Pfeile öffnen das Projekt im aktuellen oder in einem neuen Fenster. Die Uhr zeigt den vollständigen VS-Code-Verlauf.
- Das **Bergprofil** folgt der Auswahl. Grün steht für eine erfolgreiche Prüfung, Rot für einen Fehler und Orange für den neutralen Zustand. Die Pause gilt für diesen Tab. Launchpad folgt dem Farbmodus und respektiert reduzierte Bewegung.
- **Arbeitsansichten** verbinden ausgewählte offene Textdateien und ihre Editorgruppen mit Werkzeugen. Wähle im aktuellen Projekt **Speichern**, markiere die gewünschten Tabs und vergib einen Namen. Beim Wiederherstellen bleiben andere Tabs geöffnet. Fehlende Dateien werden gemeldet.
- Im **Command Center** öffnest du die Werkzeuge zum ausgewählten Projekt. Für ein anderes Projekt startet ein neues Fenster. Die Prüfungsauswahl in Pulse ist ein separater Schritt vor dem Start.

| Arbeitsansicht | Werkzeuge |
| --- | --- |
| Frontend | Integriertes Terminal |
| Backend | Mission Control |
| Debugging | Circuit-Seitenleiste und Pulse-Dashboard |
| Review | Quellcodeverwaltung, erster verfügbarer Git-Diff und Probleme |

## Integrationen

Alle Erweiterungen sind optional. [Pulse](https://github.com/CodingRuo/zeile30-pulse) und [Circuit](https://github.com/CodingRuo/zeile30-circuit) liefern ab Version 2.1 das letzte Prüfergebnis und den Rücksprung zur zuletzt untersuchten benannten Funktion. [Mission Control](https://github.com/CodingRuo/zeile30-mission-control) öffnet die Projektsteuerung. [Language Radar](https://github.com/CodingRuo/zeile30-language-radar) zeigt Übersetzungshinweise. Die Lichtspuren des [Themes](https://github.com/CodingRuo/zeile30-theme) lassen sich getrennt vom Bergprofil umschalten. Installierte [Zeile 30 Icons](https://github.com/CodingRuo/zeile30-icons) ergänzen die Projektsymbole.

## Verlauf und Datenschutz

Launchpad übernimmt den Verlauf aus Version 1 und behält die acht zuletzt benutzten lokalen Projekte zusätzlich zu allen Favoriten und Projekten mit Notiz oder eigener Arbeitsansicht. Eine gespeicherte Workspace-Datei zählt als ein Projekt. **Verlauf leeren** entfernt nach Rückfrage die ungeschützten Einträge. Das Kreuz entfernt nach Bestätigung auch einen einzelnen geschützten Eintrag mitsamt Notiz und Ansichten. Projektdateien und der native VS-Code-Verlauf bleiben dabei erhalten.

Der lokale Erweiterungsspeicher im VS-Code-Profil enthält Projekt- und Dateipfade, Cursorpositionen, Zeitstempel, Git-Zweig und Änderungszahl, Diagnosezahlen, Technologiemerkmale, Prüfergebnis, Funktionsname und Position sowie eigene Gruppen, Pins, Notizen und Ansichten. Ein Fensterwechsel verwendet einen einmaligen Öffnungsauftrag, der nach einer Minute verfällt. Launchpad speichert keine Dateiinhalte oder Terminalausgaben und synchronisiert den Verlauf nicht. Keine Telemetrie.

Nur vertrauenswürdige lokale Arbeitsbereiche werden erfasst. Die Technologieerkennung prüft die Wurzelverzeichnisse und kleine package.json-Dateien. Angaben für andere Projekte sind der zuletzt gespeicherte Stand. Die Fehlerzahl bezieht sich auf die aktuell von VS Code gemeldeten Diagnosen. Launchpad startet keine Projektaufgaben.

Mit **Language Radar 2.1** zeigt **AI Assist** beim Öffnen die Zahl der Lücken und der offenen Vorschläge im aktiven Arbeitsbereich. Ein Klick öffnet die Übersetzungsaufgaben. Modellanfragen starten erst nach Bestätigung in Radar.

## Lokal bauen

Das Paket benötigt keine Laufzeitabhängigkeiten. Für ein eigenes VSIX mit dem [offiziellen Packwerkzeug](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) im Stammordner ausführen.

```sh
npx @vscode/vsce@4.1.1 package --no-dependencies
```

## Lizenz

Der Code steht unter der MIT-Lizenz. Name, Marken und Logos von Zeile 30 sind ausgenommen. Die Einzelheiten stehen in der [Lizenz](https://github.com/CodingRuo/zeile30-launchpad/blob/main/LICENSE).
