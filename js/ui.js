/**
 * Minesweeper UI Controller
 * Handles the user interface and interactions with the game
 */

class MinesweeperUI {
  /**
   * Create a new UI controller
   * @param {MinesweeperGame} game - The game instance
   */
  constructor(game) {
    this.game = game;
    this.boardElement = document.getElementById('board');
    this.faceButton = document.getElementById('face-btn');
    this.mineCountDisplay = document.getElementById('mine-count');
    this.flagCountDisplay = document.getElementById('flag-count');
    this.timerDisplay = document.getElementById('timer');
    this.gameStatusText = document.getElementById('game-status-text');
    this.hintButton = document.getElementById('hint-btn');
    // Remove references to elements that don't exist in our simplified UI
    this.pauseButton = null;
    this.autoFlagButton = null;
    this.gameOverlay = document.getElementById('game-overlay');
    this.overlayMessage = document.getElementById('overlay-message');
    this.newGameButton = document.getElementById('new-game-btn');
    
    // Statistics elements
    this.winRateElement = document.getElementById('win-rate');
    this.bestTimeElement = document.getElementById('best-time');
    // No games-played element in simplified UI
    this.gamesPlayedElement = null;
    
    // Cell elements
    this.cells = [];
    
    // Settings
    this.animationsEnabled = true;
    this.soundEnabled = true;
    this.currentDifficulty = 'easy';
    
    // Sound enabled flag (but no actual sounds to avoid server requirement)
    this.soundEnabled = false;
    
    // Register event handlers
    this.registerEventHandlers();
    
    // Initialize the UI
    this.initializeUI();
  }
  
  /**
   * Initialize the UI
   */
  initializeUI() {
    // Set up the board
    this.renderBoard();
    
    // Update displays
    this.updateMineCount();
    this.updateFlagCount();
    this.updateTimer(0);
    this.updateGameStatus('ready');
    this.updateHintCount();
    
    // Load statistics
    this.loadStatistics();
  }
  
  /**
   * Register event handlers
   */
  registerEventHandlers() {
    // Game events
    this.game.onReveal = (x, y, cell) => this.handleCellReveal(x, y, cell);
    this.game.onFlag = (x, y, flagged) => this.handleCellFlag(x, y, flagged);
    this.game.onQuestion = (x, y, questioned) => this.handleCellQuestion(x, y, questioned);
    this.game.onGameStateChange = (state) => this.handleGameStateChange(state);
    this.game.onTimerUpdate = (time) => this.updateTimer(time);
    this.game.onHintUsed = (remaining) => this.updateHintCount(remaining);
    
    // UI events
    this.faceButton.addEventListener('click', () => this.resetGame());
    this.hintButton.addEventListener('click', () => this.useHint());
    this.newGameButton.addEventListener('click', () => this.resetGame());
    
    // Difficulty buttons
    const difficultyButtons = document.querySelectorAll('.difficulty-btn');
    difficultyButtons.forEach(button => {
      button.addEventListener('click', () => {
        const difficulty = button.dataset.difficulty;
        this.setDifficulty(difficulty);
        
        // Update active state
        difficultyButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        
        // No custom settings in simplified UI
      });
    });
    
    // No custom settings in simplified UI
    
    // Settings buttons
    document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());
    document.getElementById('settings-btn').addEventListener('click', () => this.showSettings());
    
    // Modal close buttons
    document.querySelectorAll('.modal-close').forEach(button => {
      button.addEventListener('click', () => {
        document.querySelectorAll('.modal').forEach(modal => {
          modal.style.display = 'none';
        });
      });
    });
    
    // Settings form
    document.getElementById('sound-enabled').addEventListener('change', (e) => {
      this.soundEnabled = e.target.checked;
      this.saveSettings();
    });
    
    document.getElementById('animations-enabled').addEventListener('change', (e) => {
      this.animationsEnabled = e.target.checked;
      document.body.classList.toggle('no-animations', !e.target.checked);
      this.saveSettings();
    });
    
    document.getElementById('question-marks-enabled').addEventListener('change', (e) => {
      this.game.questionMarksEnabled = e.target.checked;
      this.saveSettings();
    });
    
    document.getElementById('auto-flag-enabled').addEventListener('change', (e) => {
      this.game.autoFlagEnabled = e.target.checked;
      this.saveSettings();
    });
    
    document.getElementById('reset-stats').addEventListener('click', () => {
      if (confirm('Are you sure you want to reset all statistics?')) {
        this.resetStatistics();
      }
    });
    
    // Keyboard navigation
    document.addEventListener('keydown', (e) => this.handleKeyDown(e));
    
    // Prevent context menu on right-click
    this.boardElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  
  /**
   * Render the game board
   */
  renderBoard() {
    // Clear the board
    this.boardElement.innerHTML = '';
    this.cells = [];
    
    // Set grid template
    this.boardElement.style.gridTemplateColumns = `repeat(${this.game.width}, var(--cell-size))`;
    
    // Create cells
    for (let y = 0; y < this.game.height; y++) {
      const row = [];
      
      for (let x = 0; x < this.game.width; x++) {
        const cellElement = document.createElement('div');
        cellElement.className = 'cell';
        cellElement.dataset.x = x;
        cellElement.dataset.y = y;
        cellElement.tabIndex = 0; // Make focusable for keyboard navigation
        cellElement.setAttribute('role', 'button');
        cellElement.setAttribute('aria-label', `Cell at row ${y + 1}, column ${x + 1}`);
        
        // Add event listeners
        cellElement.addEventListener('click', () => this.handleCellClick(x, y));
        cellElement.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          this.handleCellRightClick(x, y);
        });
        cellElement.addEventListener('keydown', (e) => this.handleCellKeyDown(e, x, y));
        
        this.boardElement.appendChild(cellElement);
        row.push(cellElement);
      }
      
      this.cells.push(row);
    }
  }
  
  /**
   * Handle cell click
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   */
  handleCellClick(x, y) {
    const result = this.game.revealCell(x, y);
    
    if (result.success && this.soundEnabled) {
      this.playSound('click');
    }
  }
  
  /**
   * Handle cell right click
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   */
  handleCellRightClick(x, y) {
    const result = this.game.toggleFlag(x, y);
    
    if (result.success && this.soundEnabled) {
      this.playSound('flag');
    }
  }
  
  /**
   * Handle cell keyboard navigation
   * @param {Event} e - Keyboard event
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   */
  handleCellKeyDown(e, x, y) {
    switch (e.key) {
      case ' ':
      case 'Enter':
        e.preventDefault();
        this.handleCellClick(x, y);
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        this.handleCellRightClick(x, y);
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (y > 0) this.cells[y - 1][x].focus();
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (y < this.game.height - 1) this.cells[y + 1][x].focus();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (x > 0) this.cells[y][x - 1].focus();
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (x < this.game.width - 1) this.cells[y][x + 1].focus();
        break;
    }
  }
  
  /**
   * Handle global keyboard navigation
   * @param {Event} e - Keyboard event
   */
  handleKeyDown(e) {
    switch (e.key) {
      case 'r':
      case 'R':
        if (e.ctrlKey) {
          e.preventDefault();
          this.resetGame();
        }
        break;
      case 'p':
      case 'P':
        e.preventDefault();
        this.togglePause();
        break;
      case 'h':
      case 'H':
        e.preventDefault();
        this.useHint();
        break;
      case 'a':
      case 'A':
        e.preventDefault();
        this.autoFlag();
        break;
    }
  }
  
  /**
   * Handle cell reveal event
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {Object} cell - Cell data
   */
  handleCellReveal(x, y, cell) {
    const cellElement = this.cells[y][x];
    cellElement.classList.add('revealed');
    
    if (cell.isMine) {
      cellElement.classList.add('mine');
      cellElement.textContent = '💣';
      
      // Add exploded class for animation
      if (this.animationsEnabled) {
        cellElement.classList.add('exploded');
      }
      
      // Play sound
      if (this.soundEnabled) {
        this.playSound('lose');
      }
    } else if (cell.isWrongFlag) {
      cellElement.classList.add('wrong-flag');
      cellElement.textContent = '❌';
    } else if (cell.neighborMines > 0) {
      cellElement.textContent = cell.neighborMines;
      cellElement.classList.add(`num${cell.neighborMines}`);
      
      // Play reveal sound
      if (this.soundEnabled) {
        this.playSound('reveal');
      }
    } else {
      // Empty cell
      cellElement.textContent = '';
    }
    
    // Update accessibility attributes
    cellElement.setAttribute('aria-pressed', 'true');
    
    if (cell.isMine) {
      cellElement.setAttribute('aria-label', 'Mine');
    } else if (cell.neighborMines > 0) {
      cellElement.setAttribute('aria-label', `${cell.neighborMines} neighboring mines`);
    } else {
      cellElement.setAttribute('aria-label', 'Empty cell');
    }
  }
  
  /**
   * Handle cell flag event
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {boolean} flagged - Whether the cell is flagged
   */
  handleCellFlag(x, y, flagged) {
    const cellElement = this.cells[y][x];
    
    if (flagged) {
      cellElement.classList.add('flagged');
      cellElement.textContent = '🚩';
      cellElement.setAttribute('aria-label', 'Flagged cell');
    } else {
      cellElement.classList.remove('flagged');
      cellElement.textContent = '';
      cellElement.setAttribute('aria-label', `Cell at row ${y + 1}, column ${x + 1}`);
    }
    
    this.updateFlagCount();
  }
  
  /**
   * Handle cell question mark event
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {boolean} questioned - Whether the cell has a question mark
   */
  handleCellQuestion(x, y, questioned) {
    const cellElement = this.cells[y][x];
    
    if (questioned) {
      cellElement.classList.add('question');
      cellElement.textContent = '?';
      cellElement.setAttribute('aria-label', 'Cell marked with question');
    } else {
      cellElement.classList.remove('question');
      cellElement.textContent = '';
      cellElement.setAttribute('aria-label', `Cell at row ${y + 1}, column ${x + 1}`);
    }
  }
  
  /**
   * Handle game state change
   * @param {string} state - New game state
   */
  handleGameStateChange(state) {
    this.updateGameStatus(state);
    
    switch (state) {
      case 'ready':
        this.faceButton.textContent = '🙂';
        this.gameOverlay.style.display = 'none';
        break;
        
      case 'playing':
        this.faceButton.textContent = '🙂';
        this.gameOverlay.style.display = 'none';
        break;
        
      case 'paused':
        this.faceButton.textContent = '😴';
        this.gameOverlay.style.display = 'flex';
        this.overlayMessage.textContent = 'Game Paused';
        break;
        
      case 'won':
        this.faceButton.textContent = '😎';
        this.gameOverlay.style.display = 'flex';
        this.overlayMessage.textContent = '🎉 You Won! 🎉';
        
        // Play win sound
        if (this.soundEnabled) {
          this.playSound('win');
        }
        
        // Update statistics
        this.updateStatistics(true);
        break;
        
      case 'lost':
        this.faceButton.textContent = '😵';
        this.gameOverlay.style.display = 'flex';
        this.overlayMessage.textContent = '💥 Game Over 💥';
        
        // Update statistics
        this.updateStatistics(false);
        break;
    }
  }
  
  /**
   * Update the mine count display
   */
  updateMineCount() {
    this.mineCountDisplay.textContent = this.game.mineCount;
  }
  
  /**
   * Update the flag count display
   */
  updateFlagCount() {
    this.flagCountDisplay.textContent = this.game.flagPositions.size;
  }
  
  /**
   * Update the timer display
   * @param {number} time - Elapsed time in seconds
   */
  updateTimer(time) {
    // Format time as 000
    const formattedTime = time.toString().padStart(3, '0');
    this.timerDisplay.textContent = formattedTime;
  }
  
  /**
   * Update the game status text
   * @param {string} state - Game state
   */
  updateGameStatus(state) {
    switch (state) {
      case 'ready':
        this.gameStatusText.textContent = 'Ready to play';
        break;
      case 'playing':
        this.gameStatusText.textContent = 'Game in progress';
        break;
      case 'paused':
        this.gameStatusText.textContent = 'Game paused';
        break;
      case 'won':
        this.gameStatusText.textContent = 'You won!';
        break;
      case 'lost':
        this.gameStatusText.textContent = 'Game over';
        break;
    }
  }
  
  /**
   * Update the hint count display
   */
  updateHintCount() {
    this.hintButton.textContent = `💡 ${this.game.hintsRemaining}`;
    this.hintButton.disabled = this.game.hintsRemaining <= 0;
  }
  
  /**
   * Reset the game
   */
  resetGame() {
    this.game.resetGame();
    this.renderBoard();
    this.updateMineCount();
    this.updateFlagCount();
    this.updateTimer(0);
  }
  
  /**
   * Toggle pause state
   */
  togglePause() {
    if (this.game.gameState === 'playing') {
      this.game.pauseGame();
    } else if (this.game.gameState === 'paused') {
      this.game.resumeGame();
    }
  }
  
  /**
   * Use a hint
   */
  useHint() {
    const result = this.game.useHint();
    
    if (result.success) {
      const { x, y } = result.cell;
      this.game.revealCell(x, y);
      this.updateHintCount();
    }
  }
  
  /**
   * Auto-flag obvious mines
   */
  autoFlag() {
    const result = this.game.autoFlag();
    return result;
  }
  
  /**
   * Set the game difficulty
   * @param {string} difficulty - Difficulty level
   */
  setDifficulty(difficulty) {
    let config = {};
    
    switch (difficulty) {
      case 'easy':
        config = { width: 9, height: 9, mines: 10 };
        break;
      case 'medium':
        config = { width: 16, height: 16, mines: 40 };
        break;
      case 'hard':
        config = { width: 30, height: 16, mines: 99 };
        break;
      case 'custom':
        // Don't change config yet, wait for custom settings
        return;
    }
    
    this.currentDifficulty = difficulty;
    this.applyDifficultyConfig(config);
    this.saveSettings();
  }
  
  /**
   * Set a custom difficulty
   * @param {number} width - Board width
   * @param {number} height - Board height
   * @param {number} mines - Number of mines
   */
  setCustomDifficulty(width, height, mines) {
    // Validate inputs
    width = Math.max(5, Math.min(50, width));
    height = Math.max(5, Math.min(30, height));
    
    // Ensure mines is valid (between 1 and width*height-1)
    const maxMines = width * height - 1;
    mines = Math.max(1, Math.min(maxMines, mines));
    
    const config = { width, height, mines };
    this.currentDifficulty = 'custom';
    this.applyDifficultyConfig(config);
    this.saveSettings();
  }
  
  /**
   * Apply a difficulty configuration
   * @param {Object} config - Game configuration
   */
  applyDifficultyConfig(config) {
    // Create a new game with the configuration
    this.game = new MinesweeperGame(config, {
      firstClickSafe: true,
      questionMarksEnabled: this.game.questionMarksEnabled,
      autoFlagEnabled: this.game.autoFlagEnabled
    });
    
    // Re-register event handlers
    this.registerEventHandlers();
    
    // Initialize the UI
    this.initializeUI();
  }
  
  /**
   * Toggle theme
   */
  toggleTheme() {
    const body = document.body;
    const themeToggle = document.getElementById('theme-toggle');
    
    if (body.getAttribute('data-theme') === 'dark') {
      body.removeAttribute('data-theme');
      themeToggle.textContent = '🌙';
    } else {
      body.setAttribute('data-theme', 'dark');
      themeToggle.textContent = '☀️';
    }
    
    this.saveSettings();
  }
  
  /**
   * Toggle sound
   */
  toggleSound() {
    const soundToggle = document.getElementById('sound-toggle');
    this.soundEnabled = !this.soundEnabled;
    
    soundToggle.textContent = this.soundEnabled ? '🔊' : '🔇';
    document.getElementById('sound-enabled').checked = this.soundEnabled;
    
    this.saveSettings();
  }
  
  /**
   * Show statistics modal
   */
  showStats() {
    const statsModal = document.getElementById('stats-modal');
    const detailedStats = document.getElementById('detailed-stats');
    
    // Load statistics
    const stats = this.loadStatistics();
    
    // Create detailed stats HTML
    let statsHtml = '<div class="stats-container">';
    
    // Overall stats
    statsHtml += '<div class="stats-section"><h3>Overall Statistics</h3>';
    statsHtml += `<p>Games Played: ${stats.gamesPlayed}</p>`;
    statsHtml += `<p>Games Won: ${stats.gamesWon}</p>`;
    statsHtml += `<p>Win Rate: ${stats.winRate}%</p></div>`;
    
    // Difficulty stats
    statsHtml += '<div class="stats-section"><h3>Best Times</h3>';
    statsHtml += '<table class="stats-table"><tr><th>Difficulty</th><th>Best Time</th><th>Date</th></tr>';
    
    ['easy', 'medium', 'hard', 'custom'].forEach(diff => {
      const bestTime = stats.bestTimes[diff];
      statsHtml += `<tr><td>${diff.charAt(0).toUpperCase() + diff.slice(1)}</td>`;
      
      if (bestTime && bestTime.time) {
        const date = new Date(bestTime.date).toLocaleDateString();
        statsHtml += `<td>${bestTime.time} seconds</td><td>${date}</td>`;
      } else {
        statsHtml += '<td>--:--</td><td>--</td>';
      }
      
      statsHtml += '</tr>';
    });
    
    statsHtml += '</table></div>';
    statsHtml += '</div>';
    
    detailedStats.innerHTML = statsHtml;
    statsModal.style.display = 'flex';
  }
  
  /**
   * Show settings modal
   */
  showSettings() {
    const settingsModal = document.getElementById('settings-modal');
    
    // Update settings form
    document.getElementById('sound-enabled').checked = this.soundEnabled;
    document.getElementById('animations-enabled').checked = this.animationsEnabled;
    document.getElementById('question-marks-enabled').checked = this.game.questionMarksEnabled;
    document.getElementById('auto-flag-enabled').checked = this.game.autoFlagEnabled;
    
    settingsModal.style.display = 'flex';
  }
  
  /**
   * Update statistics
   * @param {boolean} won - Whether the game was won
   */
  updateStatistics(won) {
    const stats = this.loadStatistics();
    
    // Update overall stats
    stats.gamesPlayed++;
    if (won) {
      stats.gamesWon++;
      
      // Update best time if better
      const currentTime = this.game.elapsedTime;
      const difficulty = this.currentDifficulty;
      
      if (!stats.bestTimes[difficulty] || currentTime < stats.bestTimes[difficulty].time) {
        stats.bestTimes[difficulty] = {
          time: currentTime,
          date: new Date().toISOString()
        };
      }
    }
    
    // Calculate win rate
    stats.winRate = Math.round((stats.gamesWon / stats.gamesPlayed) * 100);
    
    // Save updated stats
    localStorage.setItem('minesweeper_stats', JSON.stringify(stats));
    
    // Update UI
    this.updateStatsDisplay(stats);
  }
  
  /**
   * Load statistics from local storage
   * @returns {Object} - Statistics object
   */
  loadStatistics() {
    const defaultStats = {
      gamesPlayed: 0,
      gamesWon: 0,
      winRate: 0,
      bestTimes: {
        easy: null,
        medium: null,
        hard: null,
        custom: null
      }
    };
    
    const savedStats = localStorage.getItem('minesweeper_stats');
    const stats = savedStats ? JSON.parse(savedStats) : defaultStats;
    
    // Update UI
    this.updateStatsDisplay(stats);
    
    return stats;
  }
  
  /**
   * Update statistics display
   * @param {Object} stats - Statistics object
   */
  updateStatsDisplay(stats) {
    // Update win rate
    this.winRateElement.textContent = `${stats.winRate}%`;
    
    // Best time for current difficulty
    const bestTime = stats.bestTimes[this.currentDifficulty];
    if (bestTime && bestTime.time) {
      this.bestTimeElement.textContent = `${bestTime.time}s`;
    } else {
      this.bestTimeElement.textContent = '--:--';
    }
  }
  
  /**
   * Reset statistics
   */
  resetStatistics() {
    const defaultStats = {
      gamesPlayed: 0,
      gamesWon: 0,
      winRate: 0,
      bestTimes: {
        easy: null,
        medium: null,
        hard: null,
        custom: null
      }
    };
    
    localStorage.setItem('minesweeper_stats', JSON.stringify(defaultStats));
    this.updateStatsDisplay(defaultStats);
  }
  
  /**
   * Save settings to local storage
   */
  saveSettings() {
    const settings = {
      theme: document.body.getAttribute('data-theme') || 'light',
      soundEnabled: this.soundEnabled,
      animationsEnabled: this.animationsEnabled,
      questionMarksEnabled: this.game.questionMarksEnabled,
      autoFlagEnabled: this.game.autoFlagEnabled,
      difficulty: this.currentDifficulty
    };
    
    localStorage.setItem('minesweeper_settings', JSON.stringify(settings));
  }
  
  /**
   * Load settings from local storage
   */
  loadSettings() {
    const savedSettings = localStorage.getItem('minesweeper_settings');
    
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      
      // Apply theme
      if (settings.theme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        document.getElementById('theme-toggle').textContent = '☀️';
      }
      
      // Apply sound setting
      this.soundEnabled = settings.soundEnabled;
      document.getElementById('sound-toggle').textContent = this.soundEnabled ? '🔊' : '🔇';
      
      // Apply animations setting
      this.animationsEnabled = settings.animationsEnabled;
      document.body.classList.toggle('no-animations', !settings.animationsEnabled);
      
      // Apply game settings
      this.game.questionMarksEnabled = settings.questionMarksEnabled;
      this.game.autoFlagEnabled = settings.autoFlagEnabled;
      
      // Apply difficulty
      if (settings.difficulty) {
        // Update active button
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.difficulty === settings.difficulty);
        });
        
        // Show/hide custom settings
        const customSettings = document.getElementById('custom-settings');
        customSettings.style.display = settings.difficulty === 'custom' ? 'block' : 'none';
        
        // Set difficulty if not custom
        if (settings.difficulty !== 'custom') {
          this.setDifficulty(settings.difficulty);
        }
      }
    }
  }
  
  /**
   * Play a sound
   * @param {string} sound - Sound name
   */
  playSound(sound) {
    // No-op function since we're not using actual sounds
    // This could be enhanced later with actual sound files
    return;
  }
}

// Export the class for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MinesweeperUI };
}
