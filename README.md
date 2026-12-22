# Dranbleiben

Android-App, die ein- bis zweimal am Tag an dein Workout erinnert. Mit jedem Satz klaust du dem Schweinehund Kraft: Du wächst, er schrumpft.

![Heute mit halb besiegtem Schweinehund, Krafttest und Fortschritt](docs/app.png)

## Was sie kann

- **Tägliches Workout:** Die Workouts wechseln sich ab. Du hakst Satz für Satz ab, Pausen und Haltezeiten laufen als Timer.
- **Erinnerungen:** Zwei Uhrzeiten pro Tag. Ist das Workout abgehakt, bleibt die zweite stumm.
- **Krafttest in Kilogramm:** Einmal im Monat ein schwerer Satz pro Übung. Die App schätzt daraus das Maximum und schlägt passende Trainingsgewichte vor.
- **Fitnesstest der Schweizer Armee:** Trainingsplan für alle fünf Disziplinen und ein Punkterechner nach der Tabelle des BASPO von 2025.
- **Workouts aus TikTok:** Video mit der App teilen, sie erkennt die Übungen in der Beschreibung.
- **Schritte:** Tagesziel mit den Schritten aus Health Connect (ab Android 14).
- **Rückblick:** Monat und Jahr als kleine Show.

![Rückblick auf einen Monat mit Workouts, Serie, bewegten Kilogramm und Schritten](docs/rueckblick.png)

Die Zahlen auf den Bildern sind Beispiele.

## Wie sie gebaut ist

Die Oberfläche besteht aus HTML, CSS und JavaScript ohne Framework und läuft in einer WebView. Ein kleiner Java-Teil kümmert sich um Alarme, Benachrichtigungen, das Teilen aus TikTok und Health Connect. Es gibt keinen Server und kein Konto.

Die Chrom-Figuren sind keine Bilder, sondern SVG-Formen, die ein Filter mit Licht und Spiegelung in flüssiges Metall verwandelt.

| Ordner | Inhalt |
| --- | --- |
| `assets/` | Oberfläche. `core.js` enthält die Logik ohne Oberfläche, `app.js` die Ansichten. |
| `src/` | Android-Teil in Java 8 ohne Lambdas, weil `dx` sie nicht übersetzt. |
| `test/` | Tests für die Logik in JavaScript und Java. |
| `design/` | Entwürfe, aus denen der heutige Look entstanden ist. |

Beim Ändern beachten:

- `Core.pick()` und `Logic.pick()` wählen das Workout des Tages, `Core.performed()` und `Logic.performed()` halten die Gewichte fest. Beide Paare müssen gleich bleiben.
- `Core.upgrade()` hebt gespeicherte Daten auf den neuen Stand.
- Das Maximum im Krafttest ist mit der Formel von Epley geschätzt.

## Entwürfe

Vor dem heutigen Look gab es fünf Vorlagen. Die Spielidee kommt aus der ersten, das Chrom aus der dritten.

![Fünf Entwürfe: Schweinehund, Muscle Beach, Flüssigchrom, Grosse Zahl, Sternbild](docs/entwuerfe.png)

## Bauen

Android Studio ist nicht nötig. Die Voraussetzungen stehen oben in `build.sh`.

```bash
ANDROID_JAR=/pfad/zu/android.jar KEYSTORE_PASSWORD=… ./build.sh <versionCode> <versionName>
```

Beim ersten Mal entsteht ein eigener Signaturschlüssel. Er gehört nicht ins Repo, und ohne ihn lassen sich installierte Apps nicht aktualisieren. Der `versionCode` muss bei jedem Update steigen.

```bash
node --test test/core.test.js
```

`test/LogicTest.java` braucht zusätzlich `org.json` im Klassenpfad.

## Schriften

Unbounded und Instrument Sans stehen unter der SIL Open Font License, siehe `assets/fonts-LICENSE.txt`.
