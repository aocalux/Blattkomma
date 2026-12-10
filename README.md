# Blattkomma

Blattkomma ist ein Browser-Editor für Arbeitsblätter und Klassenarbeiten. Die bearbeitbare Datei ist Markdown. Für den Druck oder die Weitergabe exportierst du ein PDF im A4-Format.

## Starten

1. Entpacke die ZIP-Datei vollständig.
2. Öffne im entpackten Ordner die Datei **index.html** in einem aktuellen Browser.
3. Lass die Dateien und Unterordner an ihrem Platz. Die HTML-Datei lädt die mitgelieferten CSS- und JavaScript-Dateien aus demselben Ordner.

Du brauchst keine Installation, keinen Server und keine Internetverbindung. Bilder und Dateien werden lokal im Browser verarbeitet. Blattkomma speichert Änderungen erst, wenn du eine Datei herunterlädst.

## Ein erstes Arbeitsblatt erstellen

1. Trage unter **Arbeitsblatt** den Titel und bei Bedarf einen Untertitel ein.
2. Schreibe unter **Hinweise und Hilfsmittel** zum Beispiel „Bearbeite die Aufgaben ohne Taschenrechner“. Der Hinweis erscheint oberhalb der Aufgaben in kleinerer, grauer Schrift.
3. Gib der ersten Aufgabe eine Überschrift und schreibe den Aufgabentext ins Feld darunter.
4. Wähle im unteren Teil des Aufgabenblocks unter **Schreibbereich** eine Zeilenanzahl und eine Darstellungsart. Bei null Zeilen entfällt der Schreibbereich.
5. Ergänze über **Block einfügen** weitere Inhalte. Öffne **Live-Vorschau**, um die Seitenaufteilung zu kontrollieren.
6. Bearbeite oben den **Dateinamen** und wähle **Datei → Datei speichern**. Über **PDF zur Weitergabe exportieren** erstellst du die Druckdatei.

## Blöcke einfügen und umsortieren

| Block | Verwendung |
| --- | --- |
| **Aufgabe** | Nummerierter Aufgabenblock mit optionaler Überschrift, Bildern, Punkten und Schreibbereich. |
| **Text / Abschnitt** | Freier Text mit optionaler eigener Überschrift. Geeignet für Erklärungen zwischen Aufgaben. |
| **Formel** | Eine abgesetzte Formel. Der Inhalt des Feldes steht direkt in Formelsyntax. |
| **Schreibbereich** | Eine eigenständige Fläche zum Schreiben, Rechnen oder Skizzieren. |
| **Spaltenumbruch** | Wechselt im zweispaltigen Layout zur nächsten Spalte. Nach der rechten Spalte beginnt eine neue Seite. |
| **Seitenumbruch** | Beginnt eine neue A4-Seite. |

In der Liste **Blöcke** springst du über den Namen zur entsprechenden Stelle. Ziehe einen Eintrag in der Liste, um ihn zu verschieben. Über das Positionsfeld kannst du die Reihenfolge auch ohne Ziehen ändern. **Entfernen** löscht einen Block aus dem Arbeitsblatt.

Mit **Ausblenden** legst du eine Aufgabe beiseite. Ihre Inhalte bleiben in der bearbeitbaren Markdown-Datei und können später wieder eingeblendet werden. Beim PDF-Export wird sie übersprungen. Die sichtbaren Aufgaben werden fortlaufend nummeriert.

### Schreibbereiche

- **Linien** eignen sich für schriftliche Antworten.
- **Karos** bilden ein Raster mit 5 mm Kantenlänge.
- **Punktiert** setzt Punkte mit 5 mm Abstand.
- **Freiraum** reserviert Platz ohne sichtbare Linien oder Punkte.

Die Zeilenanzahl bestimmt die Höhe des Bereichs.

### Bilder in Aufgaben

Wähle im Aufgabenblock **Bilder hinzufügen** und öffne eine oder mehrere PNG-, JPEG-, WebP- oder GIF-Dateien. Die Bilder erscheinen unter dem Aufgabentext. Für jedes Bild kannst du **Größe (%)** und Ausrichtung wählen. 100 % nutzt die maximal verfügbare Breite oder Höhe innerhalb der Seite beziehungsweise Spalte. 50 % halbiert die so berechnete Größe.

Bilder sind in der Markdown-Datei eingebettet. Nach dem Wiederöffnen stehen sie ohne die ursprünglichen Bilddateien zur Verfügung.

## Text und Formeln formatieren

Klicke in das Textfeld der gewünschten Aufgabe oder des Abschnitts und markiere den Text. Oben in der Menüleiste stehen **F** für fett, **K** für kursiv, **U** für unterstrichen, **Liste** und die Farbfelder. Die Werkzeuge arbeiten in dem zuletzt ausgewählten Textfeld.

Die Zeichen kannst du auch eintippen. Für mehrere Formatierungen verschachtelst du die Markierungen.

| Eingabe | Ergebnis |
| --- | --- |
| `**Wichtig**` | Fett |
| `*Hinweis*` | Kursiv |
| `__Begründung__` | Unterstrichen |
| `- Eintrag` am Zeilenanfang | Aufzählung |
| `[rot]Überprüfe dein Ergebnis.[/rot]` | Roter Text |
| `[blau]__***Merksatz***__[/blau]` | Blau, unterstrichen, fett und kursiv |

Verfügbare Farbwörter sind `rot`, `orange`, `gelb`, `grün`, `blau`, `lila`, `pink`, `grau` und `schwarz`. Die Schreibweisen für Farben und Unterstreichung sind Erweiterungen von Blattkomma. Andere Markdown-Programme können sie als Quelltext anzeigen.

### Mathematik eingeben

In einem Textblock oder einer Aufgabe steht eine Formel mitten im Satz zwischen einfachen Dollarzeichen, etwa `Berechne $x^2 + 1$.` Doppelte Dollarzeichen setzen eine Formel ab, etwa `$$\frac{3}{4} + \frac{1}{4}$$`. In einem eigenen **Formel**-Block schreibst du die Formel ohne Dollarzeichen.

Über **Formel einfügen** kannst du Bausteine für das zuletzt gewählte Feld einsetzen oder einen neuen Formelblock anlegen. Das **Cheat Sheet** in der Menüleiste zeigt die Schreibweisen direkt in der App.

| Zweck | Beispiele |
| --- | --- |
| Brüche, Potenzen und Wurzeln | `\frac{a}{b}`, `x^{n}`, `a_{n}`, `\sqrt{x}`, `\sqrt[3]{x}` |
| Rechenzeichen | `\cdot`, `\times`, `\div`, `\pm` |
| Vergleiche | `\le`, `\ge`, `\ne`, `\approx` |
| Griechische Buchstaben | `\alpha`, `\beta`, `\theta`, `\pi`, `\Delta`, `\Omega` |
| Zahlenmengen und Mengenzeichen | `\mathbb{N}`, `\mathbb{Z}`, `\mathbb{Q}`, `\mathbb{R}`, `\mathbb{C}`, `\in`, `\subseteq`, `\cup` |
| Kongruenz und Modulo | `8 \equiv 2 \pmod{3}`, `8 \bmod 3=2`, `ABC \cong DEF` |
| Analysis | `\sum_{k=1}^{n}k`, `\int_{0}^{1}x\,dx`, `\lim_{x\to0} f(x)` |
| Vektoren und Klammern | `\vec{v}`, `\left(\frac{a}{b}\right)` |
| Lücken zum Ausfüllen | `x + \luecke = 5`, `\frac{\luecke[2]}{3}` |

Für Matrizen und Fallunterscheidungen trennt `&` die Spalten und `\\` die Zeilen.

```latex
\begin{pmatrix} a & b \\ c & d \end{pmatrix}
\begin{cases} x & x \ge 0 \\ -x & x < 0 \end{cases}
```

Der integrierte Formelsatz unterstützt eine Auswahl an LaTeX-Befehlen. Kontrolliere komplexere Formeln in der Vorschau. Meldet der Export einen nicht unterstützten oder fehlerhaften Befehl, korrigiere ihn im genannten Block.

## Layout einstellen

Öffne **Layout**. Die aufklappbaren Abschnitte gliedern die Einstellungen:

| Abschnitt | Einstellungen |
| --- | --- |
| **Seitenmaße** | Seitenrand, eine oder zwei Spalten, Spaltenabstand und Abstände von den Blattkanten zu Kopf- und Fußzeile. Ein leeres Feld für den Kantenabstand übernimmt den Seitenrand. |
| **Schrift und Farbe** | Schriftfamilie, konkrete lokale Schriftart, Grundschriftgröße und Akzentfarbe. Je nach Browser kannst du installierte Schriften zusätzlich laden oder den Namen direkt eingeben. |
| **Kopfzeile** | Mehrzeiliger Text links, mittig und rechts. Optional gibt es ein Schullogo und Eintragsfelder für Name, Klasse, Datum und Fach. Die Trennlinie erscheint unter diesen Feldern. |
| **Titel und Hinweise** | Titel und Untertitel links oder zentriert ausrichten. Abstand vor und nach Titel und Hinweisen einstellen. |
| **Aufgaben und Blöcke** | Aufgabenbezeichnung und Abstände rund um Überschrift, Text, Bilder und Schreibbereiche. `Teil {nummer}` ergibt beispielsweise „Teil 1“. Wenn du das Feld leerst, entfällt die automatische Bezeichnung. |
| **Fußzeile** | Text links, mittig und rechts, optionale Trennlinie und frei formatierbare Seitenzahl. `Seite {seite} von {gesamt}` ergibt beispielsweise „Seite 1 von 3“. Steht rechts Fußtext, weicht die Seitenzahl nach unten aus. |
| **Klassenarbeit / Test** | Punktefelder an Aufgaben sowie Felder für erreichte Punkte, Gesamtpunkte und Note. |

### Klassenarbeit oder Test

1. Öffne **Layout → Klassenarbeit / Test** und aktiviere den Modus.
2. Wähle die Felder, die am Blattende erscheinen sollen.
3. Trage bei jeder Aufgabe eine Punktzahl ein. Auch null ist gültig. Ein roter Hinweis über den Blöcken meldet fehlende Punktzahlen.
4. Im **Punkteformat** kannst du zum Beispiel `{punkte} BE` eingeben. Der Standard nutzt mit `{einheit}` automatisch „Punkt“ oder „Punkte“. Ein leeres Format blendet die Angabe neben der Aufgabe aus.

Die Gesamtpunktzahl wird aus den sichtbaren Aufgaben berechnet. Die Felder für erreichte Punkte und Note sind zum handschriftlichen Eintragen vorgesehen.

## Live-Vorschau, Dateien und Vorlagen

**Live-Vorschau** öffnet ein separates Fenster und aktualisiert die Seiten bei Änderungen. Falls der Browser es blockiert, erlaube das Pop-up für die App. Mit **Vorschau zeigen** holst du das Fenster wieder nach vorne.

| Aktion im Dateimenü | Wann du sie verwendest |
| --- | --- |
| **Datei speichern** | Speichert das bearbeitbare Arbeitsblatt als `.md`, einschließlich Layout, Bildern und ausgeblendeten Aufgaben. |
| **Datei öffnen** | Öffnet ein gespeichertes Blatt. Hast du die Datei außerhalb der App umbenannt, wird der aktuelle Dateiname übernommen. |
| **PDF zur Weitergabe exportieren** | Erstellt ein A4-PDF mit den sichtbaren Seiten. Der PDF-Inhalt ist als Seitenbild gerendert. Bewahre die Markdown-Datei zum Weiterbearbeiten auf. |
| **Vorlage speichern** | Speichert Layout, Titel, Untertitel sowie Hinweise und Hilfsmittel unter `Dateiname.template.md`. Aufgaben werden dabei ausgelassen. |
| **Vorlage öffnen** | Erstellt aus einer Vorlagendatei ein neues Arbeitsblatt mit einem leeren Aufgabenblock und dem Namen `Untitled Worksheet.md`. |

Über **Layout → Vorlagenlink kopieren** kannst du die Layouteinstellungen per Link übertragen. Titel, Hinweise und Aufgaben bleiben außen vor. Wenn du die App lokal als Datei öffnest, verweist der Link auf diesen lokalen Speicherort. Für einen zwischen Geräten nutzbaren Link braucht die App eine erreichbare Webadresse. **Standardvorlage laden** setzt die Layouteinstellungen auf ihre Ausgangswerte zurück.

### In einem Texteditor weiterarbeiten

Eine Arbeitsblatt-Datei besteht aus einem lesbaren Dateikopf und den Texten der Blöcke. Der Dateikopf enthält englische Layoutschlüssel. Im Text markieren HTML-Kommentare den Anfang und das Ende eines Blocks, einer Formel oder eines Bildes. Änderungen am Aufgabentext bleiben beim Öffnen erhalten. Schreibbereiche stehen beim jeweiligen Block mit `style` und `lines`. Gültige Werte für `style` sind `lines`, `grid`, `dots` und `blank`.

Wenn du eine Datei außerhalb der App bearbeitest und später wieder in Blattkomma öffnen willst, lass die Abschnittsmarkierungen stehen. Titel und Untertitel änderst du dafür im Dateikopf unter `title` und `subtitle`. Markdown-Programme stellen Formeln und eingebettete Bilder je nach Unterstützung unterschiedlich dar.

## KI disclosure
Dieses Projekt wird mit unterstützt von KI entwickelt, allerdings gild für allen Code der App:
*Developed with AI assistance, reviewed and corrected by a human.*

**Lizenz:** MIT. Siehe die Datei `LICENSE` oder **Über** in der App.
