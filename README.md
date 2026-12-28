# Zeile 30 Launchpad

Ein Startbildschirm mit animiertem Zeile-30-Logo, einem leuchtenden Bergprofil und deinen letzten acht lokalen Projekten.

![Launchpad im dunklen Editor](docs/preview.png)

[Helle Darstellung](https://github.com/CodingRuo/zeile30-launchpad/blob/main/docs/kalkstein.png)

## Öffnen

Die Startseite erscheint beim Start mit leerer Tab-Leiste. Bestehende Tabs bleiben im Vordergrund. Über **Zeile 30 · Launchpad öffnen** ist sie jederzeit erreichbar. Falls VS Code seine eigene Willkommensseite startet, kannst du in den Einstellungen **Workbench › Startup Editor** auf **none** setzen.

- **Ordner öffnen** und **Neue Datei** starten die entsprechenden VS-Code-Aktionen.
- **Zuletzt geöffnet** zeigt den vollständigen Verlauf von VS Code, auch für Projekte vor der Installation.
- Unter **Projekte** öffnet ein Klick den lokalen Ordner oder Arbeitsbereich in einem neuen Fenster.
- Bei installiertem [Mission Control](https://github.com/CodingRuo/zeile30-mission-control) gelangst du direkt zur Seitenleiste.

## Verlauf und Datenschutz

Launchpad speichert ab der Installation maximal acht lokale Ordner- oder Workspace-Pfade im Erweiterungsspeicher deines VS-Code-Profils. Bei einem gespeicherten Arbeitsbereich zählt die Workspace-Datei als ein Eintrag. Keine Telemetrie, keine Synchronisierung durch Launchpad. **Verlauf leeren** entfernt nach Rückfrage nur diese Liste. Die Projekte und die native Liste bleiben erhalten. Ein neu geöffnetes Projekt wird wieder eingetragen.

## Lokal bauen

Das Paket benötigt keine Laufzeitabhängigkeiten. Für ein eigenes VSIX mit dem [offiziellen Packwerkzeug](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) im Stammordner ausführen.

```sh
npx @vscode/vsce@4.1.1 package --no-dependencies
```

## Lizenz

Der Code steht unter der MIT-Lizenz. Name, Marken und Logos von Zeile 30 sind ausgenommen. Die Einzelheiten stehen in der [Lizenz](https://github.com/CodingRuo/zeile30-launchpad/blob/main/LICENSE).
