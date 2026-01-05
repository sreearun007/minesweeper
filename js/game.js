/**
 * Minesweeper Game Core Logic
 * Contains the main game logic and state management
 */

class MinesweeperGame {
  /**
   * Create a new Minesweeper game
   * @param {Object} config - Game configuration
   * @param {number} config.width - Board width
   * @param {number} config.height - Board height
   * @param {number} config.mines - Number of mines
   * @param {Object} options - Game options
   */
  constructor(config = {}, options = {}) {
    // Game configuration
    this.width = config.width || 9;
    this.height = config.height || 9;
    this.mineCount = config.mines || 10;
    
    // Game options
    this.firstClickSafe = options.firstClickSafe !== false;
    this.questionMarksEnabled = options.questionMarksEnabled || false;
    this.autoFlagEnabled = options.autoFlagEnabled || false;
    
    // Game state
    this.board = [];
    this.minePositions = [];
    this.flagPositions = new Set();
    this.questionPositions = new Set();
    this.revealedCount = 0;
    this.gameState = 'ready'; // 'ready', 'playing', 'won', 'lost', 'paused'
    this.startTime = null;
    this.endTime = null;
    this.elapsedTime = 0;
    this.timerInterval = null;
    this.firstClick = true;
    this.hintsRemaining = 3;
    
    // Event callbacks
    this.onReveal = null;
    this.onFlag = null;
    this.onQuestion = null;
    this.onGameStateChange = null;
    this.onTimerUpdate = null;
    this.onHintUsed = null;
    
    // Initialize the board
    this.initializeBoard();
  }
  
  /**
   * Initialize the game board
   * Creates a 2D array representing the board
   */
  initializeBoard() {
    this.board = [];
    this.minePositions = [];
    this.flagPositions = new Set();
    this.questionPositions = new Set();
    this.revealedCount = 0;
    this.firstClick = true;
    this.gameState = 'ready';
    
    // Create empty board
    for (let y = 0; y < this.height; y++) {
      const row = [];
      for (let x = 0; x < this.width; x++) {
        row.push({
          x,
          y,
          isMine: false,
          isRevealed: false,
          isFlagged: false,
          isQuestion: false,
          neighborMines: 0
        });
      }
      this.board.push(row);
    }
  }
  
  /**
   * Start the game by placing mines
   * @param {number} firstClickX - X coordinate of first click
   * @param {number} firstClickY - Y coordinate of first click
   */
  startGame(firstClickX, firstClickY) {
    if (this.gameState !== 'ready') return;
    
    // Place mines, avoiding the first click
    this.placeMines(firstClickX, firstClickY);
    
    // Calculate neighbor mines for each cell
    this.calculateNeighborMines();
    
    // Start the timer
    this.startTimer();
    
    // Update game state
    this.gameState = 'playing';
    this.notifyGameStateChange();
  }
  
  /**
   * Place mines on the board
   * @param {number} safeX - X coordinate to avoid placing a mine
   * @param {number} safeY - Y coordinate to avoid placing a mine
   */
  placeMines(safeX, safeY) {
    const totalCells = this.width * this.height;
    const mineCount = Math.min(this.mineCount, totalCells - 9); // Ensure we don't have too many mines
    
    // Create a safe zone around the first click
    const safeZone = [];
    if (this.firstClickSafe) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = safeX + dx;
          const ny = safeY + dy;
          if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
            safeZone.push(ny * this.width + nx);
          }
        }
      }
    } else {
      safeZone.push(safeY * this.width + safeX);
    }
    
    // Place mines randomly
    let minesPlaced = 0;
    while (minesPlaced < mineCount) {
      const pos = Math.floor(Math.random() * totalCells);
      const x = pos % this.width;
      const y = Math.floor(pos / this.width);
      
      // Skip if this position is in the safe zone or already has a mine
      if (safeZone.includes(pos) || this.board[y][x].isMine) {
        continue;
      }
      
      // Place a mine
      this.board[y][x].isMine = true;
      this.minePositions.push(pos);
      minesPlaced++;
    }
  }
  
  /**
   * Calculate the number of neighboring mines for each cell
   */
  calculateNeighborMines() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.board[y][x].isMine) continue;
        
        this.board[y][x].neighborMines = this.countNeighborMines(x, y);
      }
    }
  }
  
  /**
   * Count the number of mines adjacent to a cell
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @returns {number} - Number of adjacent mines
   */
  countNeighborMines(x, y) {
    let count = 0;
    
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        
        const nx = x + dx;
        const ny = y + dy;
        
        if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
          if (this.board[ny][nx].isMine) {
            count++;
          }
        }
      }
    }
    
    return count;
  }
  
  /**
   * Get all neighboring cells
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @returns {Array} - Array of neighboring cell coordinates
   */
  getNeighbors(x, y) {
    const neighbors = [];
    
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        
        const nx = x + dx;
        const ny = y + dy;
        
        if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
          neighbors.push({ x: nx, y: ny });
        }
      }
    }
    
    return neighbors;
  }
  
  /**
   * Reveal a cell
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @returns {Object} - Result of the reveal action
   */
  revealCell(x, y) {
    // Validate coordinates
    if (!this.isValidCoordinate(x, y)) {
      return { success: false, message: 'Invalid coordinates' };
    }
    
    const cell = this.board[y][x];
    
    // Can't reveal flagged cells or if game is over
    if (cell.isFlagged || cell.isQuestion || cell.isRevealed || 
        this.gameState === 'won' || this.gameState === 'lost' || this.gameState === 'paused') {
      return { success: false, message: 'Cannot reveal this cell' };
    }
    
    // Handle first click
    if (this.firstClick) {
      this.firstClick = false;
      this.startGame(x, y);
    }
    
    // Reveal the cell
    cell.isRevealed = true;
    this.revealedCount++;
    
    // Notify listeners
    if (this.onReveal) {
      this.onReveal(x, y, cell);
    }
    
    // Check if it's a mine
    if (cell.isMine) {
      this.gameOver(false);
      return { success: true, message: 'Game over', gameOver: true };
    }
    
    // If it's a zero, reveal neighbors
    if (cell.neighborMines === 0) {
      this.revealNeighbors(x, y);
    }
    
    // Check for win condition
    this.checkWinCondition();
    
    return { 
      success: true, 
      message: 'Cell revealed',
      neighborMines: cell.neighborMines
    };
  }
  
  /**
   * Recursively reveal neighboring cells for zero cells
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   */
  revealNeighbors(x, y) {
    const neighbors = this.getNeighbors(x, y);
    
    for (const neighbor of neighbors) {
      const nx = neighbor.x;
      const ny = neighbor.y;
      const cell = this.board[ny][nx];
      
      if (!cell.isRevealed && !cell.isFlagged && !cell.isQuestion) {
        cell.isRevealed = true;
        this.revealedCount++;
        
        // Notify listeners
        if (this.onReveal) {
          this.onReveal(nx, ny, cell);
        }
        
        // Continue revealing neighbors if this is also a zero
        if (cell.neighborMines === 0) {
          this.revealNeighbors(nx, ny);
        }
      }
    }
  }
  
  /**
   * Toggle flag on a cell
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @returns {Object} - Result of the flag action
   */
  toggleFlag(x, y) {
    // Validate coordinates
    if (!this.isValidCoordinate(x, y)) {
      return { success: false, message: 'Invalid coordinates' };
    }
    
    const cell = this.board[y][x];
    
    // Can't flag revealed cells or if game is over
    if (cell.isRevealed || this.gameState === 'won' || this.gameState === 'lost') {
      return { success: false, message: 'Cannot flag this cell' };
    }
    
    // Start the game if this is the first action
    if (this.gameState === 'ready') {
      this.gameState = 'playing';
      this.startTimer();
      this.notifyGameStateChange();
    }
    
    // Toggle flag state
    if (this.questionMarksEnabled) {
      if (!cell.isFlagged && !cell.isQuestion) {
        // Add flag
        cell.isFlagged = true;
        this.flagPositions.add(y * this.width + x);
        
        if (this.onFlag) {
          this.onFlag(x, y, true);
        }
        
        return { success: true, message: 'Cell flagged', flagged: true };
      } else if (cell.isFlagged) {
        // Replace flag with question mark
        cell.isFlagged = false;
        cell.isQuestion = true;
        this.flagPositions.delete(y * this.width + x);
        this.questionPositions.add(y * this.width + x);
        
        if (this.onFlag) {
          this.onFlag(x, y, false);
        }
        
        if (this.onQuestion) {
          this.onQuestion(x, y, true);
        }
        
        return { success: true, message: 'Cell marked with question', question: true };
      } else {
        // Remove question mark
        cell.isQuestion = false;
        this.questionPositions.delete(y * this.width + x);
        
        if (this.onQuestion) {
          this.onQuestion(x, y, false);
        }
        
        return { success: true, message: 'Cell unmarked', unmarked: true };
      }
    } else {
      // Simple flag toggle without question marks
      cell.isFlagged = !cell.isFlagged;
      
      if (cell.isFlagged) {
        this.flagPositions.add(y * this.width + x);
      } else {
        this.flagPositions.delete(y * this.width + x);
      }
      
      if (this.onFlag) {
        this.onFlag(x, y, cell.isFlagged);
      }
      
      return { 
        success: true, 
        message: cell.isFlagged ? 'Cell flagged' : 'Flag removed',
        flagged: cell.isFlagged
      };
    }
  }
  
  /**
   * Check if the game has been won
   */
  checkWinCondition() {
    if (this.gameState !== 'playing') return;
    
    // Win condition: all non-mine cells are revealed
    if (this.revealedCount === (this.width * this.height - this.mineCount)) {
      this.gameOver(true);
    }
  }
  
  /**
   * End the game
   * @param {boolean} won - Whether the player won
   */
  gameOver(won) {
    this.stopTimer();
    this.gameState = won ? 'won' : 'lost';
    
    // If lost, reveal all mines
    if (!won) {
      this.revealAllMines();
    } else {
      // If won, flag all remaining mines
      this.flagAllMines();
    }
    
    this.notifyGameStateChange();
  }
  
  /**
   * Reveal all mines on the board
   */
  revealAllMines() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.board[y][x];
        
        if (cell.isMine && !cell.isRevealed) {
          cell.isRevealed = true;
          
          if (this.onReveal) {
            this.onReveal(x, y, cell);
          }
        } else if (!cell.isMine && cell.isFlagged) {
          // Mark incorrectly flagged cells
          cell.isRevealed = true;
          cell.isWrongFlag = true;
          
          if (this.onReveal) {
            this.onReveal(x, y, { ...cell, isWrongFlag: true });
          }
        }
      }
    }
  }
  
  /**
   * Flag all mines on the board (for win condition)
   */
  flagAllMines() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.board[y][x];
        
        if (cell.isMine && !cell.isFlagged) {
          cell.isFlagged = true;
          this.flagPositions.add(y * this.width + x);
          
          if (this.onFlag) {
            this.onFlag(x, y, true);
          }
        }
      }
    }
  }
  
  /**
   * Start the game timer
   */
  startTimer() {
    this.startTime = Date.now();
    this.elapsedTime = 0;
    
    this.timerInterval = setInterval(() => {
      this.elapsedTime = Math.floor((Date.now() - this.startTime) / 1000);
      
      if (this.onTimerUpdate) {
        this.onTimerUpdate(this.elapsedTime);
      }
    }, 1000);
  }
  
  /**
   * Stop the game timer
   */
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    
    if (this.startTime) {
      this.endTime = Date.now();
      this.elapsedTime = Math.floor((this.endTime - this.startTime) / 1000);
    }
  }
  
  /**
   * Pause the game
   */
  pauseGame() {
    if (this.gameState !== 'playing') return;
    
    this.gameState = 'paused';
    this.stopTimer();
    this.notifyGameStateChange();
  }
  
  /**
   * Resume the game
   */
  resumeGame() {
    if (this.gameState !== 'paused') return;
    
    this.gameState = 'playing';
    
    // Adjust start time to account for pause duration
    this.startTime = Date.now() - (this.elapsedTime * 1000);
    this.startTimer();
    
    this.notifyGameStateChange();
  }
  
  /**
   * Reset the game
   */
  resetGame() {
    this.stopTimer();
    this.initializeBoard();
    this.notifyGameStateChange();
  }
  
  /**
   * Use a hint to reveal a safe cell
   * @returns {Object} - Result of the hint action
   */
  useHint() {
    if (this.gameState !== 'playing' || this.hintsRemaining <= 0) {
      return { success: false, message: 'Cannot use hint' };
    }
    
    // Find all unrevealed safe cells
    const safeCells = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.board[y][x];
        if (!cell.isRevealed && !cell.isFlagged && !cell.isQuestion && !cell.isMine) {
          safeCells.push({ x, y });
        }
      }
    }
    
    if (safeCells.length === 0) {
      return { success: false, message: 'No safe cells to reveal' };
    }
    
    // Choose a random safe cell
    const randomIndex = Math.floor(Math.random() * safeCells.length);
    const hintCell = safeCells[randomIndex];
    
    // Reveal the cell
    this.hintsRemaining--;
    
    if (this.onHintUsed) {
      this.onHintUsed(this.hintsRemaining);
    }
    
    return {
      success: true,
      message: 'Hint used',
      cell: hintCell,
      hintsRemaining: this.hintsRemaining
    };
  }
  
  /**
   * Auto-flag obvious mines around revealed cells
   * @returns {Object} - Result of the auto-flag action
   */
  autoFlag() {
    if (this.gameState !== 'playing' || !this.autoFlagEnabled) {
      return { success: false, message: 'Auto-flag not available' };
    }
    
    const flaggedCells = [];
    
    // Check each revealed cell with neighbors
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.board[y][x];
        
        if (cell.isRevealed && cell.neighborMines > 0) {
          // Count unrevealed and flagged neighbors
          const neighbors = this.getNeighbors(x, y);
          let unrevealedCount = 0;
          let flaggedCount = 0;
          
          for (const neighbor of neighbors) {
            const nx = neighbor.x;
            const ny = neighbor.y;
            const neighborCell = this.board[ny][nx];
            
            if (!neighborCell.isRevealed) {
              unrevealedCount++;
            }
            
            if (neighborCell.isFlagged) {
              flaggedCount++;
            }
          }
          
          // If unrevealed count equals neighbor mines and not all are flagged,
          // flag all unrevealed neighbors
          if (unrevealedCount === cell.neighborMines && flaggedCount < cell.neighborMines) {
            for (const neighbor of neighbors) {
              const nx = neighbor.x;
              const ny = neighbor.y;
              const neighborCell = this.board[ny][nx];
              
              if (!neighborCell.isRevealed && !neighborCell.isFlagged) {
                neighborCell.isFlagged = true;
                this.flagPositions.add(ny * this.width + nx);
                
                if (this.onFlag) {
                  this.onFlag(nx, ny, true);
                }
                
                flaggedCells.push({ x: nx, y: ny });
              }
            }
          }
        }
      }
    }
    
    return {
      success: true,
      message: `Auto-flagged ${flaggedCells.length} cells`,
      flaggedCells
    };
  }
  
  /**
   * Check if coordinates are valid
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @returns {boolean} - Whether the coordinates are valid
   */
  isValidCoordinate(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }
  
  /**
   * Notify game state change
   */
  notifyGameStateChange() {
    if (this.onGameStateChange) {
      this.onGameStateChange(this.gameState);
    }
  }
  
  /**
   * Get the current game state
   * @returns {Object} - Current game state
   */
  getGameState() {
    return {
      width: this.width,
      height: this.height,
      mineCount: this.mineCount,
      flagCount: this.flagPositions.size,
      questionCount: this.questionPositions.size,
      revealedCount: this.revealedCount,
      gameState: this.gameState,
      elapsedTime: this.elapsedTime,
      hintsRemaining: this.hintsRemaining
    };
  }
}

// Export the class for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MinesweeperGame };
}
