import React, { useState, useRef, useCallback, useEffect } from 'react';
import './App.css';

function App() {
  const [gameState, setGameState] = useState({
    timeLeft: 60,
    score: 0,
    coins: [],
    combo: 0,
    multiplier: 1,
    gameActive: false,
    player: { 
      name: 'Player', 
      level: 1, 
      experience: 0,
      totalCoins: 0,
      highScore: 0 
    },
    particles: [],
    screenShake: 0
  });

  const gameLoopRef = useRef(null);
  const audioContextRef = useRef(null);
  const lastSpawnTime = useRef(0);

  const coinTypes = {
    gold: { value: 2, color: '#FFD700', size: 40, glow: true },
    silver: { value: 1, color: '#C0C0C0', size: 35, glow: false },
    diamond: { value: 10, color: '#B9F2FF', size: 45, glow: true },
    ruby: { value: 5, color: '#E0115F', size: 42, glow: true },
    cursed: { value: -3, color: '#8B0000', size: 38, glow: false }
  };

  const playCoinSound = useCallback((coinType) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    const context = audioContextRef.current;
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    
    const frequencies = { gold: 523.25, silver: 392.00, diamond: 1046.50, ruby: 783.99, cursed: 246.94 };
    
    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.frequency.value = frequencies[coinType];
    oscillator.type = 'triangle';
    gainNode.gain.setValueAtTime(0.3, context.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.3);
    oscillator.start(context.currentTime);
    oscillator.stop(context.currentTime + 0.3);
  }, []);

  const createParticles = useCallback((x, y, color) => {
    const newParticles = [];
    for (let i = 0; i < 8; i++) {
      newParticles.push({
        id: Date.now() + Math.random(),
        x, y, color,
        size: 3 + Math.random() * 4,
        velocityX: (Math.random() - 0.5) * 10,
        velocityY: (Math.random() - 0.5) * 10,
        life: 1.0
      });
    }
    setGameState(prev => ({ ...prev, particles: [...prev.particles, ...newParticles] }));
  }, []);

  const spawnCoin = useCallback(() => {
    const now = Date.now();
    if (now - lastSpawnTime.current < 500) return;
    lastSpawnTime.current = now;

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
      rotation: Math.random() * 360
    };

    setGameState(prev => ({ ...prev, coins: [...prev.coins, newCoin] }));
  }, [coinTypes]);

  const collectCoin = useCallback((coinId, coinType, value, x, y) => {
    playCoinSound(coinType);
    createParticles(x, y, coinTypes[coinType].color);

    setGameState(prev => {
      const newCombo = prev.combo + 1;
      const comboMultiplier = 1 + Math.floor(newCombo / 5) * 0.5;
      const scoreIncrease = value * comboMultiplier * prev.multiplier;

      return {
        ...prev,
        score: Math.max(0, prev.score + scoreIncrease),
        combo: value > 0 ? newCombo : 0,
        coins: prev.coins.filter(coin => coin.id !== coinId),
        screenShake: prev.screenShake + Math.abs(value) * 0.5,
        player: {
          ...prev.player,
          totalCoins: prev.player.totalCoins + Math.max(0, value),
          highScore: Math.max(prev.player.highScore, prev.score + scoreIncrease)
        }
      };
    });
  }, [playCoinSound, createParticles, coinTypes]);

  const gameLoop = useCallback(() => {
    if (!gameState.gameActive) return;

    setGameState(prev => {
      if (Math.random() < 0.1) spawnCoin();
      
      const updatedCoins = prev.coins.map(coin => ({
        ...coin,
        y: coin.y + coin.velocity,
        rotation: coin.rotation + 2
      })).filter(coin => coin.y < 120);

      const updatedParticles = prev.particles
        .map(particle => ({
          ...particle,
          x: particle.x + particle.velocityX,
          y: particle.y + particle.velocityY,
          life: particle.life - 0.03
        }))
        .filter(particle => particle.life > 0);

      return {
        ...prev,
        timeLeft: Math.max(0, prev.timeLeft - 0.016),
        coins: updatedCoins,
        particles: updatedParticles,
        screenShake: Math.max(0, prev.screenShake - 0.1),
        gameActive: prev.timeLeft > 0.016
      };
    });

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameState.gameActive, spawnCoin]);

  const startGame = () => {
    setGameState(prev => ({
      ...prev,
      gameActive: true,
      timeLeft: 60,
      score: 0,
      coins: [],
      combo: 0,
      particles: [],
      screenShake: 0
    }));
    
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    gameLoopRef.current = requestAnimationFrame(gameLoop);
  };

  useEffect(() => {
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, []);

  return (
    <div className="coin-rush-container" style={{
      transform: `translate(${Math.random() * gameState.screenShake}px, ${Math.random() * gameState.screenShake}px)`
    }}>
      <div className="game-header">
        <div className="game-stats">
          <div className="stat">Time: {Math.ceil(gameState.timeLeft)}s</div>
          <div className="stat">Score: {Math.round(gameState.score)}</div>
          <div className="stat">Combo: {gameState.combo}x</div>
        </div>
        <div className="game-controls">
          {!gameState.gameActive ? (
            <button className="start-button" onClick={startGame}>🎮 Start Game</button>
          ) : (
            <button className="pause-button" onClick={() => setGameState(prev => ({ ...prev, gameActive: false }))}>
              ⏸️ Pause
            </button>
          )}
        </div>
      </div>

      <div className="game-area">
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

        {!gameState.gameActive && gameState.coins.length === 0 && (
          <div className="game-instructions">
            <h2>🎯 Coin Rush</h2>
            <p>Click falling coins to collect points!</p>
            <p>Gold: 2 pts • Silver: 1 pt • Diamond: 10 pts</p>
            <p>Ruby: 5 pts • Cursed: -3 pts</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
