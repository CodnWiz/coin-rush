import React, { useState, useRef, useCallback, useEffect } from 'react';
import './App.css';

// Coin Rush Game Component
function App() {
  // Advanced Game State
  const [gameState, setGameState] = useState({
    // Core gameplay
    timeLeft: 60,
    score: 0,
    coins: [],
    combo: 0,
    multiplier: 1,
    gameActive: false,
    
    // Player progression
    player: { 
      name: 'Player', 
      level: 1, 
      experience: 0,
      totalCoins: 0,
      highScore: 0 
    },
    
    // Visual effects
    particles: [],
    screenShake: 0
  });

  const gameLoopRef = useRef(null);
  const audioContextRef = useRef(null);
  const lastSpawnTime = useRef(0);
  const lastSecond = useRef(0);

  // Professional coin types with rarity and values
  const coinTypes = {
    gold: { 
      value: 2, 
      color: '#FFD700', 
      size: 40,
      glow: true,
      rarity: 0.6,
      sound: 'gold'
    },
    silver: { 
      value: 1, 
      color: '#C0C0C0', 
      size: 35,
      glow: false,
      rarity: 0.3,
      sound: 'silver'
    },
    diamond: { 
      value: 10, 
      color: '#B9F2FF', 
      size: 45,
      glow: true,
      rarity: 0.07,
      sound: 'diamond'
    },
    ruby: { 
      value: 5, 
      color: '#E0115F', 
      size: 42,
      glow: true,
      rarity: 0.025,
      sound: 'ruby'
    },
    cursed: { 
      value: -3, 
      color: '#8B0000', 
      size: 38,
      glow: false,
      rarity: 0.005,
      sound: 'cursed'
    }
  };

  // Advanced audio system
  const playCoinSound = useCallback((coinType, xPosition) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }

    const context = audioContextRef.current;
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    // Different frequencies for different coins
    const frequencies = {
      gold: 523.25,
      silver: 392.00,
      diamond: 1046.50,
      ruby: 783.99,
      cursed: 246.94
    };

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);

    oscillator.frequency.value = frequencies[coinType];
    oscillator.type = 'triangle';
    
    // Quick, satisfying sound
    gainNode.gain.setValueAtTime(0.3, context.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.3);
    
    oscillator.start(context.currentTime);
    oscillator.stop(context.currentTime + 0.3);
  }, []);

  // Particle effect system
  const createParticles = useCallback((x, y, color, count = 8) => {
    const newParticles = [];
    for (let i = 0; i < count; i++) {
      newParticles.push({
        id: Date.now() + Math.random(),
        x,
        y,
        color,
        size: 3 + Math.random() * 4,
        velocityX: (Math.random() - 0.5) * 10,
        velocityY: (Math.random() - 0.5) * 10,
        life: 1.0
      });
    }
    
    setGameState(prev => ({
      ...prev,
      particles: [...prev.particles, ...newParticles]
    }));
  }, []);

  // Coin spawning system
  const spawnCoin = useCallback(() => {
    const now = Date.now();
    if (now - lastSpawnTime.current < 500) return;
    
    lastSpawnTime.current = now;

    // Weighted random selection based on rarity
    const rand = Math.random();
    let selectedType = 'gold';
    
    if (rand < 0.005) selectedType = 'cursed';
    else if (rand < 0.03) selectedType = 'ruby';
    else if (rand < 0.1) selectedType = 'diamond';
    else if (rand < 0.4) selectedType = 'silver';

    const coinType = coinTypes[selectedType];
    
    const newCoin = {
      id: Date.now() + Math.random(),
      type: selectedType,
      x: Math.random() * 85 + 7.5,
      y: -20,
      value: coinType.value,
      size: coinType.size,
      color: coinType.color,
      glow: coinType.glow,
      velocity: 1 + Math.random() * 2,
      rotation: Math.random() * 360,
      spawnTime: now
    };

    setGameState(prev => ({
      ...prev,
      coins: [...prev.coins, newCoin]
    }));
  }, [coinTypes]);

  // Coin collection handler
  const collectCoin = useCallback((coinId, coinType, value, x, y) => {
    playCoinSound(coinType, x);
    createParticles(x, y, coinTypes[coinType].color);

    setGameState(prev => {
      const newCombo = prev.combo + 1;
      const comboMultiplier = 1 + Math.floor(newCombo / 5) * 0.5;
      const scoreIncrease = value * comboMultiplier * prev.multiplier;

      // Screen shake for valuable coins
      const shakeAmount = Math.abs(value) * 0.5;

      return {
        ...prev,
        score: Math.max(0, prev.score + scoreIncrease),
        combo: value > 0 ? newCombo : 0,
        coins: prev.coins.filter(coin => coin.id !== coinId),
        screenShake: prev.screenShake + shakeAmount,
        player: {
          ...prev.player,
          totalCoins: prev.player.totalCoins + Math.max(0, value),
          highScore: Math.max(prev.player.highScore, prev.score + scoreIncrease)
        }
      };
    });
  }, [playCoinSound, createParticles, coinTypes]);

  // Main game loop
  const gameLoop = useCallback(() => {
    if (!gameState.gameActive) return;

    setGameState(prev => {
      // Update time
      const newTimeLeft = Math.max(0, prev.timeLeft - 0.016);
      
      // Spawn coins
      if (Math.random() < 0.1) spawnCoin();
      
      // Update coin positions
      const updatedCoins = prev.coins.map(coin => ({
        ...coin,
        y: coin.y + coin.velocity,
        rotation: coin.rotation + 2
      })).filter(coin => coin.y < 120);

      // Update particles
      const updatedParticles = prev.particles
        .map(particle => ({
          ...particle,
          x: particle.x + particle.velocityX,
          y: particle.y + particle.velocityY,
          life: particle.life - 0.03
        }))
        .filter(particle => particle.life > 0);

      // Screen shake effect
      const newScreenShake = Math.max(0, prev.screenShake - 0.1);

      return {
        ...prev,
        timeLeft: newTimeLeft,
        coins: updatedCoins,
        particles: updatedParticles,
        screenShake: newScreenShake,
        gameActive: newTimeLeft > 0
      };
    });

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameState.gameActive, spawnCoin]);

  // Game controls
  const startGame = () => {
    setGameState(prev => ({
      ...prev,
      gameActive: true,
      timeLeft: 60,
      score: 0,
      coins: [],
      combo: 0,
      multiplier: 1,
      particles: [],
      screenShake: 0
    }));
    
    // Initialize audio on first user interaction
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    gameLoopRef.current = requestAnimationFrame(gameLoop);
  };

  const pauseGame = () => {
    setGameState(prev => ({ ...prev, gameActive: false }));
    if (gameLoopRef.current) {
      cancelAnimationFrame(gameLoopRef.current);
    }
  };

  const resetGame = () => {
    setGameState(prev => ({
      ...prev,
      gameActive: false,
      timeLeft: 60,
      score: 0,
      coins: [],
      combo: 0,
      particles: [],
      screenShake: 0
    }));
    
    if (gameLoopRef.current) {
      cancelAnimationFrame(gameLoopRef.current);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, []);

  return (
    <div className="coin-rush-container" style={{
      transform: `translate(${Math.random() * gameState.screenShake}px, ${Math.random() * gameState.screenShake}px)`
    }}>
      {/* Game Header */}
      <div className="game-header">
        <div className="game-stats">
          <div className="stat">Time: {Math.ceil(gameState.timeLeft)}s</div>
          <div className="stat">Score: {Math.round(gameState.score)}</div>
          <div className="stat">Combo: {gameState.combo}x</div>
          <div className="stat">High Score: {Math.round(gameState.player.highScore)}</div>
        </div>
        
        <div className="game-controls">
          {!gameState.gameActive ? (
            <button className="start-button" onClick={startGame}>
              🎮 Start Coin Rush!
            </button>
          ) : (
            <button className="pause-button" onClick={pauseGame}>
              ⏸️ Pause
            </button>
          )}
          <button className="reset-button" onClick={resetGame}>
            🔄 Reset
          </button>
        </div>
      </div>

      {/* Game Area */}
      <div className="game-area">
        {/* Coins */}
        {gameState.coins.map(coin => (
          <div
            key={coin.id}
            className={`coin ${coin.type} ${coin.glow ? 'glow' : ''}`}
            style={{
              left: `${coin.x}%`,
              top: `${coin.y}%`,
              width: `${coin.size}px`,
              height: `${coin.size}px`,
              backgroundColor: coin.color,
              transform: `rotate(${coin.rotation}deg)`,
              boxShadow: coin.glow ? `0 0 20px ${coin.color}` : 'none'
            }}
            onClick={() => collectCoin(coin.id, coin.type, coin.value, coin.x, coin.y)}
          />
        ))}

        {/* Particles */}
        {gameState.particles.map(particle => (
          <div
            key={particle.id}
            className="particle"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}%`,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              backgroundColor: particle.color,
              opacity: particle.life
            }}
          />
        ))}

        {/* Game Instructions */}
        {!gameState.gameActive && gameState.coins.length === 0 && (
          <div className="game-instructions">
            <h2>🎯 Coin Rush Game</h2>
            <p>Click falling coins to collect them!</p>
            <p>• Gold: 2 points</p>
            <p>• Silver: 1 point</p>
            <p>• Diamond: 10 points (Rare!)</p>
            <p>• Ruby: 5 points</p>
            <p>• Cursed: -3 points (Avoid!)</p>
            <p>Build combos for multiplier bonuses!</p>
          </div>
        )}
      </div>

      {/* Player Info */}
      <div className="player-info">
        <div className="level">Player Level: {gameState.player.level}</div>
        <div className="total-coins">Total Coins: {gameState.player.totalCoins}</div>
      </div>
    </div>
  );
}

export default App;
