/**
 * Main entry point for the Minesweeper game
 * Initializes the game and UI controllers
 */

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
  // Initialize the game immediately
  initializeGame();
});

/**
 * Initialize the game
 */
function initializeGame() {
  // Create game instance with default settings
  const game = new MinesweeperGame(
    { width: 9, height: 9, mines: 10 },
    { firstClickSafe: true }
  );
  
  // Create UI controller
  const ui = new MinesweeperUI(game);
  
  // Load saved settings
  ui.loadSettings();
  
  // Make available globally for debugging
  window.minesweeperGame = game;
  window.minesweeperUI = ui;
}
