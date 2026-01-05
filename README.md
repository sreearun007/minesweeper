# Minesweeper Game

A simple, modern implementation of the classic Minesweeper game with multiple difficulty levels and a clean interface.

## Features

- **Multiple Difficulty Levels**: Easy (9x9, 10 mines), Medium (16x16, 40 mines), Hard (30x16, 99 mines)
- **First-Click Safety**: First click is always safe and will never hit a mine
- **Statistics Tracking**: Win rate and best times are saved locally
- **Theme Toggle**: Switch between light and dark mode
- **Hint System**: Get help when stuck

## How to Play

1. **Open the Game**: Simply open `index.html` in any modern web browser
2. **Select Difficulty**: Choose from Easy, Medium, or Hard
3. **Left-Click**: Reveal a cell
4. **Right-Click**: Flag a cell as a mine

## No Server Required

This game is designed to run entirely in the browser without requiring a web server. Just open the HTML file directly to play.

## Controls

- **Face Button**: Start a new game
- **Hint Button**: Get a hint (limited number available)
- **Theme Toggle**: Switch between light and dark mode

## Project Structure

```
minesweeper/
├── index.html    # Main HTML file
├── styles.css    # CSS styles
├── js/
│   ├── game.js   # Core game logic
│   ├── ui.js     # UI controller
│   └── main.js   # Main entry point
└── README.md     # This file
```

Enjoy the game!
