// ============================================
// JOGO DE TRIVIA - LÓGICA COMPLETA
// ============================================

// Remover tela de carregamento
window.addEventListener('load', () => {
    setTimeout(() => {
        const loading = document.getElementById('loading-screen');
        if (loading) loading.style.display = 'none';
    }, 500);
});

// Banco de Perguntas (100 perguntas!)
;

// Estado do Jogo
let gameState = {
    questions: [],
    currentIndex: 0,
    score: 0,
    lives: 3,
    correctCount: 0,
    totalQuestions: 10,
    timer: 30,
    isActive: false,
    powerUps: {
        fifty: 3,
        skip: 2,
        extraTime: 1
    }
};

// Sistema de Progressão e Moedas
let userProgress = {
    coins: parseInt(localStorage.getItem('trivia_coins') || '0'),
    highScore: parseInt(localStorage.getItem('trivia_highscore') || '0'),
    gamesPlayed: parseInt(localStorage.getItem('trivia_games') || '0')
};

// Sistema Premium (simulado)
const PREMIUM_PRICE = 9.90;
let isPremium = localStorage.getItem('trivia_premium') === 'true';

// Inicializar Jogo
function initGame() {
    // Selecionar 10 perguntas aleatórias
    const shuffled = [...questionBank].sort(() => Math.random() - 0.5);
    gameState.questions = shuffled.slice(0, gameState.totalQuestions);
    gameState.currentIndex = 0;
    gameState.score = 0;
    gameState.lives = 3;
    gameState.correctCount = 0;
    gameState.timer = 30;
    gameState.isActive = true;
    gameState.powerUps = {
        fifty: isPremium ? 5 : 3,
        skip: isPremium ? 3 : 2,
        extraTime: isPremium ? 3 : 1
    };
    
    renderGame();
    loadQuestion();
    startTimer();
}

// Renderizar Tela do Jogo
function renderGame() {
    const app = document.getElementById('app');
    app.innerHTML = `
        <div class="game-container">
            <div class="header">
                <h1>🎯 Jogo de Trivia</h1>
                ${isPremium ? '<div class="premium-badge">👑 Premium</div>' : ''}
                <p class="subtitle">Pergunta ${gameState.currentIndex + 1} de ${gameState.totalQuestions}</p>
            </div>

            <div class="game-stats">
                <div class="stat">
                    <div class="stat-label">Vidas</div>
                    <div class="stat-value lives" id="lives">❤️❤️❤️</div>
                </div>
                <div class="stat">
                    <div class="stat-label">Pontos</div>
                    <div class="stat-value" id="score">0</div>
                </div>
                <div class="stat">
                    <div class="stat-label">Tempo</div>
                    <div class="stat-value">⏱️ <span id="timer">30</span>s</div>
                </div>
            </div>

            <div class="power-ups">
                <button class="power-btn" onclick="usePowerUp('fifty')" id="fiftyBtn">
                    🎯 50/50 (<span id="fiftyCount">${gameState.powerUps.fifty}</span>)
                </button>
                <button class="power-btn" onclick="usePowerUp('skip')" id="skipBtn">
                    ⏭️ Pular (<span id="skipCount">${gameState.powerUps.skip}</span>)
                </button>
                <button class="power-btn" onclick="usePowerUp('extraTime')" id="extraTimeBtn" style="grid-column: 1 / -1;">
                    ⏰ +10s (<span id="extraTimeCount">${gameState.powerUps.extraTime}</span>)
                </button>
            </div>

            <div id="questionArea">
                <div class="category-badge" id="category"></div>
                <div class="question" id="question"></div>
                <div class="options" id="options"></div>
                <div id="feedback"></div>
                <div id="nextButton"></div>
            </div>

            ${!isPremium ? `
                <div style="text-align: center; margin-top: 20px;">
                    <button class="power-btn" onclick="showPremiumOffer()" style="background: linear-gradient(135deg, #ffd700, #ffb900); color: #333; border: none; padding: 10px 20px;">
                        👑 Premium - R$ ${PREMIUM_PRICE.toFixed(2)}/mês
                    </button>
                </div>
            ` : ''}
        </div>
    `;
}

// Carregar Pergunta
function loadQuestion() {
    if (gameState.currentIndex >= gameState.questions.length) {
        endGame(true);
        return;
    }

    const q = gameState.questions[gameState.currentIndex];
    
    document.getElementById('category').textContent = q.category;
    document.getElementById('question').textContent = q.question;
    
    const optionsDiv = document.getElementById('options');
    optionsDiv.innerHTML = '';
    
    q.options.forEach((option, index) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.textContent = `${String.fromCharCode(65 + index)}) ${option}`;
        btn.onclick = () => selectAnswer(index);
        btn.id = `option-${index}`;
        optionsDiv.appendChild(btn);
    });

    document.getElementById('feedback').innerHTML = '';
    document.getElementById('nextButton').innerHTML = '';
    
    updateStats();
}

// Selecionar Resposta
function selectAnswer(index) {
    if (!gameState.isActive) return;
    
    gameState.isActive = false;
    clearInterval(window.timerInterval);
    
    const q = gameState.questions[gameState.currentIndex];
    const isCorrect = index === q.correct;
    
    // Destacar respostas
    document.getElementById(`option-${q.correct}`).classList.add('correct');
    if (!isCorrect) {
        document.getElementById(`option-${index}`).classList.add('wrong');
    }
    
    // Desabilitar botões
    document.querySelectorAll('.option-btn').forEach(btn => btn.disabled = true);
    
    // Atualizar pontuação
    if (isCorrect) {
        gameState.score += getPoints(q.difficulty);
        gameState.correctCount++;
        // Ganhar moedas
        userProgress.coins += 10;
        saveProgress();
    } else {
        gameState.lives--;
    }
    
    // Feedback
    const feedback = document.getElementById('feedback');
    if (isCorrect) {
        feedback.innerHTML = `<div class="feedback correct"><strong>✅ Correto!</strong><br>${q.explanation}</div>`;
    } else {
        feedback.innerHTML = `<div class="feedback wrong"><strong>❌ Errado!</strong><br>${q.explanation}</div>`;
    }
    
    updateStats();
    
    // Verificar fim de jogo
    if (gameState.lives <= 0) {
        setTimeout(() => endGame(false), 2000);
    } else {
        document.getElementById('nextButton').innerHTML = `
            <button class="next-btn" onclick="nextQuestion()">Próxima Pergunta →</button>
        `;
    }
}

// Timer
function startTimer() {
    clearInterval(window.timerInterval);
    gameState.timer = 30;
    
    window.timerInterval = setInterval(() => {
        gameState.timer--;
        const timerEl = document.getElementById('timer');
        if (timerEl) timerEl.textContent = gameState.timer;
        
        if (gameState.timer <= 0) {
            clearInterval(window.timerInterval);
            timeUp();
        }
    }, 1000);
}

function timeUp() {
    if (!gameState.isActive) return;
    
    gameState.isActive = false;
    gameState.lives--;
    
    const q = gameState.questions[gameState.currentIndex];
    document.getElementById(`option-${q.correct}`).classList.add('correct');
    document.querySelectorAll('.option-btn').forEach(btn => btn.disabled = true);
    
    document.getElementById('feedback').innerHTML = `
        <div class="feedback wrong"><strong>⏰ Tempo esgotado!</strong></div>
    `;
    
    updateStats();
    
    if (gameState.lives <= 0) {
        setTimeout(() => endGame(false), 2000);
    } else {
        document.getElementById('nextButton').innerHTML = `
            <button class="next-btn" onclick="nextQuestion()">Próxima Pergunta →</button>
        `;
    }
}

// Próxima Pergunta
function nextQuestion() {
    gameState.currentIndex++;
    gameState.isActive = true;
    gameState.timer = 30;
    
    renderGame();
    loadQuestion();
    startTimer();
}

// Power-ups
function usePowerUp(type) {
    if (!gameState.isActive) return;
    
    if (type === 'fifty' && gameState.powerUps.fifty > 0) {
        gameState.powerUps.fifty--;
        const q = gameState.questions[gameState.currentIndex];
        const wrongIndexes = q.options.map((_, i) => i).filter(i => i !== q.correct);
        const toRemove = wrongIndexes.sort(() => Math.random() - 0.5).slice(0, 2);
        toRemove.forEach(i => {
            const btn = document.getElementById(`option-${i}`);
            if (btn) btn.style.display = 'none';
        });
        updatePowerUpButtons();
    }
    
    if (type === 'skip' && gameState.powerUps.skip > 0) {
        gameState.powerUps.skip--;
        clearInterval(window.timerInterval);
        nextQuestion();
    }
    
    if (type === 'extraTime' && gameState.powerUps.extraTime > 0) {
        gameState.powerUps.extraTime--;
        gameState.timer += 10;
        document.getElementById('timer').textContent = gameState.timer;
        updatePowerUpButtons();
    }
}

function updatePowerUpButtons() {
    document.getElementById('fiftyCount').textContent = gameState.powerUps.fifty;
    document.getElementById('skipCount').textContent = gameState.powerUps.skip;
    document.getElementById('extraTimeCount').textContent = gameState.powerUps.extraTime;
    
    document.getElementById('fiftyBtn').disabled = gameState.powerUps.fifty <= 0;
    document.getElementById('skipBtn').disabled = gameState.powerUps.skip <= 0;
    document.getElementById('extraTimeBtn').disabled = gameState.powerUps.extraTime <= 0;
}

// Sistema de Pontuação
function getPoints(difficulty) {
    const points = { 'fácil': 10, 'médio': 20, 'difícil': 30 };
    const multiplier = isPremium ? 2 : 1;
    return (points[difficulty] || 10) * multiplier;
}

// Atualizar Estatísticas
function updateStats() {
    document.getElementById('lives').textContent = '❤️'.repeat(gameState.lives) + '🖤'.repeat(3 - gameState.lives);
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('timer').textContent = gameState.timer;
}

// Salvar Progresso
function saveProgress() {
    localStorage.setItem('trivia_coins', userProgress.coins);
    localStorage.setItem('trivia_highscore', userProgress.highScore);
    localStorage.setItem('trivia_games', userProgress.gamesPlayed);
}

// Fim de Jogo
function endGame(completed) {
    clearInterval(window.timerInterval);
    gameState.isActive = false;
    
    // Atualizar recordes
    if (gameState.score > userProgress.highScore) {
        userProgress.highScore = gameState.score;
    }
    userProgress.gamesPlayed++;
    userProgress.coins += gameState.correctCount * 5;
    saveProgress();
    
    const accuracy = gameState.totalQuestions > 0 
        ? ((gameState.correctCount / gameState.totalQuestions) * 100).toFixed(1)
        : 0;
    
    const emoji = accuracy >= 80 ? '🏆' : accuracy >= 50 ? '👍' : '💪';
    
    document.getElementById('app').innerHTML = `
        <div class="game-container">
            <div class="game-over-screen">
                <div class="game-over-emoji">${emoji}</div>
                <h1>Fim de Jogo!</h1>
                <div class="final-score">${gameState.score}</div>
                <div class="final-score-label">pontos</div>
                
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-desc">Acertos</div>
                        <div class="stat-number">${gameState.correctCount}/${gameState.totalQuestions}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-desc">Precisão</div>
                        <div class="stat-number">${accuracy}%</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-desc">Recorde</div>
                        <div class="stat-number">${userProgress.highScore}</div>
                    </div>
                </div>
                
                <div style="margin: 20px 0;">
                    <p>🪙 Moedas ganhas: <strong>${gameState.correctCount * 5}</strong></p>
                    <p>💰 Total de moedas: <strong>${userProgress.coins}</strong></p>
                </div>
                
                <button class="restart-btn" onclick="initGame()">🔄 Jogar Novamente</button>
                <button class="share-btn" onclick="shareScore()">📤 Compartilhar</button>
                
                ${!isPremium ? `
                    <div style="margin-top: 20px;">
                        <p>Quer ganhar <strong>2x mais pontos</strong>?</p>
                        <button onclick="showPremiumOffer()" style="padding: 10px 30px; background: linear-gradient(135deg, #ffd700, #ffb900); color: #333; border: none; border-radius: 20px; cursor: pointer; font-size: 1rem; font-weight: bold;">
                            👑 Premium - R$ ${PREMIUM_PRICE.toFixed(2)}/mês
                        </button>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

// Compartilhar
function shareScore() {
    const text = `🎯 Fiz ${gameState.score} pontos no Jogo de Trivia! Consegue me superar?`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Jogo de Trivia',
            text: text,
            url: window.location.href
        }).catch(() => {});
    } else {
        // Fallback: copiar para área de transferência
        navigator.clipboard.writeText(text + ' ' + window.location.href)
            .then(() => alert('📋 Link copiado! Compartilhe com seus amigos!'))
            .catch(() => {});
    }
}

// Premium
function showPremiumOffer() {
    const offer = confirm(
        `👑 Jogo de Trivia Premium\n\n` +
        `Benefícios:\n` +
        `✅ 2x mais pontos\n` +
        `✅ 2x mais moedas\n` +
        `✅ Power-ups extras\n` +
        `✅ Sem anúncios\n` +
        `✅ Estatísticas avançadas\n\n` +
        `Preço: R$ ${PREMIUM_PRICE.toFixed(2)}/mês\n\n` +
        `Deseja assinar agora?\n\n` +
        `(Redirecionar para pagamento)`
    );
    
    if (offer) {
        // Aqui você integraria com Kiwify, Hotmart, Stripe, etc.
        alert('🔗 Redirecionando para página de pagamento...\n\n(Configure sua integração de pagamento aqui)');
        
        // Simular ativação premium (para testes)
        // localStorage.setItem('trivia_premium', 'true');
        // isPremium = true;
        // initGame();
    }
}

// Iniciar
initGame();