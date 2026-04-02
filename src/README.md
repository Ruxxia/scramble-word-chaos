# Scramble Word Chaos

![Thumbnail](thumbnail.png)

A fast-paced, space-themed arcade word game built with **Phaser 3**. Test your vocabulary and typing speed in a chaotic field of floating letters!

## 🚀 Overview

In **Scramble Word Chaos**, letters spawn from the edges of the screen and float across the space-void. Your goal is to harvest these letters by typing valid words. The game features a dynamic solvability engine that ensures the field always contains enough letters to form at least one valid word.

### Key Features
- **Currently Indonesia Language Support**: High-performance dictionaries for **Indonesian** (28,000+ words).
- **Vocabulary-Biased Spawning**: Letters spawn based on high-frequency "target" words, making the chaos more intuitive.
- **Dynamic Game Modes**:
  - **Kejar Waktu (Time Attack)**: Score as much as possible before the clock hits zero.
  - **Mode Skor (Score Mode)**: Race to reach a target score.
  - **Jumlah Kata (Word Count)**: Reach a specific count of valid words.
- **Interactive Hint System**: Catch wavy background hints to harvest much-needed letters.
- **Persistent Letter Pool**: A max of 50 letters stay on screen, with an intelligent recycling system to maintain solvability.
- **Premium UI/UX**: Glassmorphism HUD, smooth hover effects, screen shakes, and physics-based animations.
- **Full Audio Score**: Immersive intro, level, and game-over music with responsive sound effects.

## 🛠 Tech Stack
- **Engine**: [Phaser 3](https://phaser.io/)
- **Language**: JavaScript (ES6)
- **Styling**: Vanilla CSS & Phaser Graphics API
- **Data**: JSON-based dictionaries

## 📂 Project Structure

```text
├── assets/             # Game assets (Images, Audio, JSON Dictionaries)
│   ├── dict_id.json    # Indonesian dictionary (words & toSpawn lists)
│   ├── dict_en.json    # English dictionary
│   └── *.mp3           # Soundtrack and SFX
├── src/
│   ├── components/     # Core game logic modules
│   │   ├── LetterManager.js  # Spawning, physics, and solvability
│   │   ├── WordValidator.js  # Dictionary O(1) lookup logic
│   │   └── HintManager.js    # Background hint harvesting
│   └── scenes/         # Phaser Scene definitions
│       ├── Start.js    # Main Menu and Mode Selection
│       └── Game.js     # Main Gameplay Loop
├── index.html          # Web entry point
├── phaser.js           # Phaser Engine library
└── project.config      # Application config
```

## 🎮 How to Play
1. **Launch**: Open `index.html` in a modern web browser.
2. **Select Mode**: Choose between Time Attack, Score Mode, or Word Count.
3. **Type**: Type any valid word using the letters visible on screen.
4. **Submit**: Press **Enter** to submit your word. Correct words grant points and increase your **Kombo**!
5. **Recover**: Press **Backspace** to return a typed letter back to the game field.
6. **Harvest**: Click/type characters from the faint background hints if you're stuck.

## 🔧 Local Development

1. **Clone the Repo**:
   ```bash
   git clone <repository-url>
   cd "Scramble Word Chaos"
   ```
2. **Run with a Local Server**:
   Since it loads JSON and Audio via XHR/Fetch, you need a local server (e.g., Live Server for VS Code, or `python -m http.server`).
3. **Customize Dictionaries**:
   Modify `assets/dict_id.json` to add new "spawn-priority" words in the `toSpawn` array.

## ✨ Credits
- **Developer**: Ruxxia AG
- **Engine**: Phaser 3
