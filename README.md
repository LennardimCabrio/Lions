# ANKLEBREAKER '26 — 1v1 Indie Streetball

Ein stylisches **1v1 Streetball-Spiel im Indie-Stil** („2K-Feeling trifft Comedy & Anklebreaker“), gebaut ohne Build-Schritt als statische Web-App mit **Three.js (ES6-Importmap)** – direkt lauffähig über **GitHub Pages**.

> **Modus:** Strikt **1v1 Mensch vs. Bot** (kein lokaler oder Online-Multiplayer).

## Features
- **Sunset Half-Court in Low-Poly 3D:** Warme Sunset-Atmosphäre, Flutlichter, Maschendrahtzaun, Graffiti-Wände, Boombox, federnder Korb-Ring und animiertes Netz.
- **2K-ähnliche Steuerung & Physik:** Bewegung mit Momentum/Masseträgheit, Pro-Stick-Dribble-Moves (Crossover, Stepback, Spin/Behind-the-Back), Pump-Fakes, gebogener Shot-Meter mit Green Window und `% CONTESTED`-Anzeige.
- **Eskalierende Anklebreaker:** Zieht dem Verteidiger Balance ab → Slow-Mo + Kamerazoom, Comic-Sturz, fliegende Sneaker (Gegner humpelt kurz zurück) und witzige Popups (*„ANKLEBREAKER!“*, *„KRANKENWAGEN!“*, *„RIP KNÖCHEL!“*).
- **4 Dunk-Animationen & Posterizer:** One-Hand Tomahawk, Windmill, Two-Hand Power Slam & 360° Dunk mit dynamischer Kamera, Slow-Mo am höchsten Punkt, Ring-Spring-Physik und Posterizer-Knockback.
- **Echte Defense:** Clamps Stance, aktiver Contest, zeitbasiertes Blocken mit 3D-Hitbox (*„SWATTED!“*), Steals mit Cooldown und faire Rebound-Sprünge.
- **Bot-KI (3 Stufen):** *Rookie*, *Street* und *Tryhard* mit Reaction-Lag, Pump-Fake-Bites und Clear-Rule-Verhalten.
- **Locker Room (Live-3D-Vorschau + `localStorage`):** Hautfarbe, Frisur, Bart, Stirnband, Brille, Arm-Sleeve, Trikotfarben/Muster/Nummer (0–99), 6 Ball-Skins (inkl. Meme-Smiley), 6 Ballspuren, 5 Green-Release-FX und kontrastierendes Bot-Preset.
- **Streetball-Regeln & HUD:** Zielpunktzahl 11 oder 21, optional *Win by 2*, 14-Sekunden Shot Clock (Buzzer & Flash bei `0`), Clear-Regel mit 3PT-Boden-Highlight, Takeover-Anzeige, On-Fire-Streak, prozeduraler Web-Audio-Sound mit Mute-Button (`M`) und Match-Stats-Screen.

## Steuerung

| Aktion | Xbox / PlayStation | Tastatur-Fallback |
| :--- | :--- | :--- |
| Bewegung (mit Momentum) | Linker Stick | `WASD` / Pfeiltasten |
| Sprint (+ Zone = Dunk!) | `RT` / `R2` | `Shift` |
| Crossover / Stepback / Spin | Rechter Stick (Pro-Stick) | `E` (Cross) / `Q` (Stepback) / `F` (Spin) |
| Wurf (halten) / Tap Pump-Fake | `X` / `□` | `Leertaste` (oder `F` im Stand) |
| Clamps Stance (Defense) | `LT` / `L2` | `Q` |
| Aktiver Contest (Defense) | Rechter Stick hoch | `F` |
| Steal (Defense) | `X` / `□` | `E` |
| Block-Sprung (Defense) | `Y` / `△` | `Leertaste` |
| Check-Ball / Schnell aufstehen | `A` / `✕` | `Leertaste` / `Enter` |
| Pause / Ton umschalten | `Start` / `Options` | `Esc` / `P` · `M` (Mute) |

## Modulstruktur (`/src/`)
- `src/main.js` — Game Loop (`dt <= 0.05`), State-Machine, Regeln, Hitstop/Slow-Mo
- `src/input.js` — HTML5 Gamepad API (Xbox/PS, ~0.15 Deadzone) + Tastatur-Fallback
- `src/customization.js` — Locker-Room-Optionen, Presets, `localStorage`, Canvas2D-Trikot- & Ball-Texturen
- `src/renderer.js` — Three.js Sunset-Szene, 2K-/Cinematic-Kamera, Charakter-Rigs, Trails & FX
- `src/moves.js` — Bewegung, Dribbling, Shot-Meter, Green Window & Anklebreaker
- `src/dunks.js` — 4 Dunk-Typen, Ring-Slam & Posterizer-Logik
- `src/defense.js` — Clamps, Contest %, 3D-Block-Hitbox, Steals & Rebounds
- `src/ai.js` — 1v1 Bot-KI (*Rookie*, *Street*, *Tryhard*)
- `src/physics.js` — Court-Maße, Ball-Parabel, Rim-/Brett-Kollision & Clear-Regel
- `src/hud.js` — Animiertes Scoreboard, Shot Clock, SVG-Shot-Meter, Locker Room & Stats
- `src/audio.js` — Prozedurale Web-Audio-Sounds inkl. Mute-Button

## Court & Balancing leicht anpassen
- **Spielfeldmaße, Korb & Schwerkraft:** `COURT` in [`src/physics.js`](src/physics.js)
- **Geschwindigkeit, Inertia, Green Window, Ausdauer & Anklebreaker:** `BALANCE_CONFIG` in [`src/moves.js`](src/moves.js)
- **Bot-Reaktionszeit, Block- & Fake-Verhalten:** `DIFFICULTY_PROFILES` in [`src/ai.js`](src/ai.js)
- **Shot Clock (14s):** `SHOT_CLOCK_SECONDS` in [`src/main.js`](src/main.js)

## Lokal starten & GitHub Pages
Da keine Build-Tools nötig sind, einfach über einen lokalen HTTP-Server öffnen (z. B. `python3 -m http.server 8000`) oder GitHub Pages auf das Repository-Root aktivieren.