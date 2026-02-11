<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Chromatic Quest: Uno RPG</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=MedievalSharp&family=Inter:wght@400;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --red: #ef4444;
            --yellow: #f59e0b;
            --blue: #3b82f6;
        }
        body {
            font-family: 'Inter', sans-serif;
            background-color: #0f172a;
            color: #f8fafc;
            overflow: hidden;
            user-select: none;
        }
        h1, h2, h3, .fantasy-font {
            font-family: 'MedievalSharp', cursive;
        }
        .card-red { background-color: var(--red); box-shadow: 0 0 15px rgba(239, 68, 68, 0.4); }
        .card-yellow { background-color: var(--yellow); box-shadow: 0 0 15px rgba(245, 158, 11, 0.4); text-shadow: 0 1px 2px rgba(0,0,0,0.3); }
        .card-blue { background-color: var(--blue); box-shadow: 0 0 15px rgba(59, 130, 246, 0.4); }
        
        .health-bar-bg { background: rgba(0,0,0,0.5); border: 1px solid rgba(255,255,255,0.2); }
        
        .charge-pip {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            border: 1px solid rgba(255,255,255,0.3);
            background: rgba(0,0,0,0.4);
        }
        .charge-pip.active {
            background: white;
            box-shadow: 0 0 8px white;
        }

        .playing-card {
            transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            cursor: pointer;
        }
        .playing-card:hover:not(.disabled) {
            transform: translateY(-10px) scale(1.05);
            z-index: 10;
        }
        .disabled {
            opacity: 0.5;
            cursor: not-allowed;
            filter: grayscale(0.5);
        }

        @keyframes damage-shake {
            0% { transform: translateX(0); }
            25% { transform: translateX(-5px); }
            50% { transform: translateX(5px); }
            75% { transform: translateX(-5px); }
            100% { transform: translateX(0); }
        }
        .damage-animate { animation: damage-shake 0.3s ease-in-out; }

        .item-ready {
            animation: pulse 1.5s infinite;
            border: 2px solid white !important;
        }
        @keyframes pulse {
            0%, 100% { transform: scale(1); box-shadow: 0 0 0px white; }
            50% { transform: scale(1.05); box-shadow: 0 0 15px white; }
        }

        .log-entry {
            border-left: 3px solid transparent;
            animation: slideIn 0.3s ease-out;
        }
        @keyframes slideIn {
            from { opacity: 0; transform: translateX(-20px); }
            to { opacity: 1; transform: translateX(0); }
        }
    </style>
</head>
<body class="h-screen w-screen flex items-center justify-center p-4">

    <!-- SETUP SCREEN -->
    <div id="setup-screen" class="bg-slate-800 p-8 rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-700">
        <h1 class="text-4xl text-center mb-6 text-yellow-500">Party Equipment</h1>
        <p class="text-center text-slate-400 mb-8">Equip each hero with an artifact. Items trigger after 3 matching-color card plays.</p>
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <!-- Red Hero Setup -->
            <div class="hero-setup-card bg-slate-900/50 p-4 rounded-xl border-t-4 border-red-500">
                <h3 class="text-red-400 text-xl mb-3 text-center">Flame Warrior</h3>
                <select id="item-red" class="w-full bg-slate-800 p-2 rounded border border-slate-600 text-sm">
                    <option value="volcano">Greatsword of Magma: +20 Dmg to All</option>
                    <option value="burn">Berserk Draught: Double Card Value (1 Turn)</option>
                </select>
            </div>
            <!-- Yellow Hero Setup -->
            <div class="hero-setup-card bg-slate-900/50 p-4 rounded-xl border-t-4 border-yellow-500">
                <h3 class="text-yellow-400 text-xl mb-3 text-center">Solar Guardian</h3>
                <select id="item-yellow" class="w-full bg-slate-800 p-2 rounded border border-slate-600 text-sm">
                    <option value="heal">Holy Relic: Heal Party 30 HP</option>
                    <option value="shield">Iron Aegis: -50% Damage taken (2 Turns)</option>
                </select>
            </div>
            <!-- Blue Hero Setup -->
            <div class="hero-setup-card bg-slate-900/50 p-4 rounded-xl border-t-4 border-blue-500">
                <h3 class="text-blue-400 text-xl mb-3 text-center">Azure Mystic</h3>
                <select id="item-blue" class="w-full bg-slate-800 p-2 rounded border border-slate-600 text-sm">
                    <option value="freeze">Scepter of Frost: Skip Enemy Turn</option>
                    <option value="wild">Prism Orb: Next Card is always a Match</option>
                </select>
            </div>
        </div>

        <button onclick="startGame()" class="w-full bg-yellow-600 hover:bg-yellow-500 text-white py-4 rounded-xl text-2xl fantasy-font transition-all transform hover:scale-105">
            Enter the Arena
        </button>
    </div>

    <!-- BATTLE SCREEN -->
    <div id="battle-screen" class="hidden h-full w-full flex flex-col gap-4">
        
        <!-- Opponent Field -->
        <div id="enemy-field" class="flex justify-center gap-8 py-4">
            <!-- CPU Units -->
            <div id="enemy-unit-0" class="unit flex flex-col items-center">
                <div class="unit-card w-20 h-28 card-red rounded-lg flex items-center justify-center border-2 border-white/20 relative">
                    <span class="text-3xl">👺</span>
                    <div id="enemy-hp-0" class="absolute -top-6 text-sm font-bold text-red-400">100/100</div>
                </div>
                <div class="w-24 h-2 health-bar-bg rounded-full mt-2 overflow-hidden">
                    <div id="enemy-bar-0" class="h-full bg-red-500 transition-all duration-500" style="width: 100%"></div>
                </div>
            </div>
            <div id="enemy-unit-1" class="unit flex flex-col items-center">
                <div class="unit-card w-20 h-28 card-yellow rounded-lg flex items-center justify-center border-2 border-white/20 relative">
                    <span class="text-3xl">🐲</span>
                    <div id="enemy-hp-1" class="absolute -top-6 text-sm font-bold text-yellow-400">100/100</div>
                </div>
                <div class="w-24 h-2 health-bar-bg rounded-full mt-2 overflow-hidden">
                    <div id="enemy-bar-1" class="h-full bg-yellow-500 transition-all duration-500" style="width: 100%"></div>
                </div>
            </div>
            <div id="enemy-unit-2" class="unit flex flex-col items-center">
                <div class="unit-card w-20 h-28 card-blue rounded-lg flex items-center justify-center border-2 border-white/20 relative">
                    <span class="text-3xl">🐺</span>
                    <div id="enemy-hp-2" class="absolute -top-6 text-sm font-bold text-blue-400">100/100</div>
                </div>
                <div class="w-24 h-2 health-bar-bg rounded-full mt-2 overflow-hidden">
                    <div id="enemy-bar-2" class="h-full bg-blue-500 transition-all duration-500" style="width: 100%"></div>
                </div>
            </div>
        </div>

        <!-- Center Display: Discard Pile & Log -->
        <div class="flex-grow grid grid-cols-3 items-center">
            <div class="p-4">
                <div id="battle-log" class="bg-black/40 h-48 rounded-lg p-3 text-xs overflow-y-auto border border-white/10">
                    <div class="text-yellow-500 font-bold mb-1 underline">Battle Log</div>
                </div>
            </div>
            
            <div class="flex flex-col items-center gap-2">
                <p class="text-xs uppercase tracking-widest text-slate-500">Current Lead</p>
                <div id="discard-card" class="w-24 h-36 rounded-xl flex items-center justify-center text-4xl font-bold shadow-2xl border-4 border-white/50 transform rotate-3">
                    ?
                </div>
            </div>

            <div class="p-4 text-center">
                <div id="turn-indicator" class="text-2xl fantasy-font text-white bg-slate-800/80 px-4 py-2 rounded-full inline-block border border-white/20">
                    Your Turn
                </div>
            </div>
        </div>

        <!-- Player Field -->
        <div id="player-field" class="flex justify-center gap-8 py-2">
            <!-- Player Units -->
            <div id="player-unit-0" class="unit flex flex-col items-center">
                <div id="item-node-0" class="mb-2 flex gap-1 bg-slate-800 p-1 rounded-full border border-white/10">
                    <div class="charge-pip"></div><div class="charge-pip"></div><div class="charge-pip"></div>
                </div>
                <div class="unit-card w-20 h-28 card-red rounded-lg flex items-center justify-center border-2 border-white/20 relative">
                    <span class="text-3xl">⚔️</span>
                    <div id="player-hp-0" class="absolute -top-6 text-sm font-bold text-red-400">100/100</div>
                    <div id="player-item-0" class="hidden absolute -bottom-4 bg-white text-red-600 text-[10px] px-2 py-0.5 rounded-full font-bold shadow-lg">READY</div>
                </div>
                <div class="w-24 h-2 health-bar-bg rounded-full mt-2 overflow-hidden">
                    <div id="player-bar-0" class="h-full bg-red-500 transition-all duration-500" style="width: 100%"></div>
                </div>
            </div>
            <div id="player-unit-1" class="unit flex flex-col items-center">
                <div id="item-node-1" class="mb-2 flex gap-1 bg-slate-800 p-1 rounded-full border border-white/10">
                    <div class="charge-pip"></div><div class="charge-pip"></div><div class="charge-pip"></div>
                </div>
                <div class="unit-card w-20 h-28 card-yellow rounded-lg flex items-center justify-center border-2 border-white/20 relative">
                    <span class="text-3xl">🛡️</span>
                    <div id="player-hp-1" class="absolute -top-6 text-sm font-bold text-yellow-400">100/100</div>
                    <div id="player-item-1" class="hidden absolute -bottom-4 bg-white text-yellow-600 text-[10px] px-2 py-0.5 rounded-full font-bold shadow-lg">READY</div>
                </div>
                <div class="w-24 h-2 health-bar-bg rounded-full mt-2 overflow-hidden">
                    <div id="player-bar-1" class="h-full bg-yellow-500 transition-all duration-500" style="width: 100%"></div>
                </div>
            </div>
            <div id="player-unit-2" class="unit flex flex-col items-center">
                <div id="item-node-2" class="mb-2 flex gap-1 bg-slate-800 p-1 rounded-full border border-white/10">
                    <div class="charge-pip"></div><div class="charge-pip"></div><div class="charge-pip"></div>
                </div>
                <div class="unit-card w-20 h-28 card-blue rounded-lg flex items-center justify-center border-2 border-white/20 relative">
                    <span class="text-3xl">🔮</span>
                    <div id="player-hp-2" class="absolute -top-6 text-sm font-bold text-blue-400">100/100</div>
                    <div id="player-item-2" class="hidden absolute -bottom-4 bg-white text-blue-600 text-[10px] px-2 py-0.5 rounded-full font-bold shadow-lg">READY</div>
                </div>
                <div class="w-24 h-2 health-bar-bg rounded-full mt-2 overflow-hidden">
                    <div id="player-bar-2" class="h-full bg-blue-500 transition-all duration-500" style="width: 100%"></div>
                </div>
            </div>
        </div>

        <!-- Hand Display -->
        <div id="player-hand" class="flex justify-center gap-2 p-4 bg-slate-900/50 rounded-t-3xl border-t border-white/10">
            <!-- Cards populated by JS -->
        </div>

    </div>

    <!-- MODAL OVERLAYS -->
    <div id="game-over" class="hidden fixed inset-0 bg-black/90 flex flex-col items-center justify-center z-50 p-10">
        <h2 id="result-text" class="text-6xl fantasy-font text-yellow-500 mb-4">VICTORY</h2>
        <p id="result-subtext" class="text-slate-400 mb-8">You have conquered the chromatic realm.</p>
        <button onclick="location.reload()" class="bg-white text-black px-8 py-3 rounded-full font-bold hover:bg-slate-200">New Journey</button>
    </div>

    <script>
        const COLORS = ['red', 'yellow', 'blue'];
        const GAME_DATA = {
            player: {
                hp: [100, 100, 100],
                charges: [0, 0, 0],
                items: ['volcano', 'heal', 'freeze'],
                hand: [],
                statuses: { shield: 0, rage: 0, wild: false }
            },
            enemy: {
                hp: [100, 100, 100],
                charges: [0, 0, 0],
                items: ['volcano', 'shield', 'freeze'],
                hand: [],
                statuses: { shield: 0, rage: 0, wild: false }
            },
            discard: null,
            isPlayerTurn: true,
            isGameOver: false
        };

        function startGame() {
            // Get selected items
            GAME_DATA.player.items[0] = document.getElementById('item-red').value;
            GAME_DATA.player.items[1] = document.getElementById('item-yellow').value;
            GAME_DATA.player.items[2] = document.getElementById('item-blue').value;

            document.getElementById('setup-screen').classList.add('hidden');
            document.getElementById('battle-screen').classList.remove('hidden');
            
            initDeck();
            renderHand();
            updateUI();
            logMessage("The battle begins!", "yellow");
        }

        function initDeck() {
            // First discard card
            GAME_DATA.discard = { color: COLORS[Math.floor(Math.random() * 3)], number: Math.floor(Math.random() * 3) + 3 };
            
            // Player hand (8 cards)
            GAME_DATA.player.hand = [];
            for(let i=0; i<8; i++) {
                GAME_DATA.player.hand.push(generateCard());
            }
            // Enemy hand (8 cards)
            GAME_DATA.enemy.hand = [];
            for(let i=0; i<8; i++) {
                GAME_DATA.enemy.hand.push(generateCard());
            }
        }

        function generateCard() {
            return {
                color: COLORS[Math.floor(Math.random() * 3)],
                number: Math.floor(Math.random() * 3) + 3
            };
        }

        function playCard(index) {
            if(!GAME_DATA.isPlayerTurn || GAME_DATA.isGameOver) return;

            const card = GAME_DATA.player.hand[index];
            processTurn('player', card, index);
            
            if(!GAME_DATA.isGameOver) {
                GAME_DATA.isPlayerTurn = false;
                const indicator = document.getElementById('turn-indicator');
                indicator.innerText = "Enemy's Turn";
                indicator.className = "text-2xl fantasy-font text-white bg-red-900/80 px-4 py-2 rounded-full inline-block border border-white/20";
                
                setTimeout(cpuTurn, 1200);
            }
        }

        function cpuTurn() {
            if(GAME_DATA.isGameOver) return;

            // Simple AI: tries to match if possible, otherwise plays first card
            let cardIndex = 0;
            const matches = GAME_DATA.enemy.hand.findIndex(c => c.color === GAME_DATA.discard.color || c.number === GAME_DATA.discard.number);
            if(matches !== -1) cardIndex = matches;

            const card = GAME_DATA.enemy.hand[cardIndex];
            processTurn('enemy', card, cardIndex);

            if (!GAME_DATA.isGameOver) {
                GAME_DATA.isPlayerTurn = true;
                const indicator = document.getElementById('turn-indicator');
                indicator.innerText = "Your Turn";
                indicator.className = "text-2xl fantasy-font text-white bg-slate-800/80 px-4 py-2 rounded-full inline-block border border-white/20";
            }
        }

        function processTurn(side, card, cardIndex) {
            const opponent = side === 'player' ? 'enemy' : 'player';
            const isMatch = card.color === GAME_DATA.discard.color || card.number === GAME_DATA.discard.number || GAME_DATA[side].statuses.wild;
            
            let damageBase = card.number;
            if(GAME_DATA[side].statuses.rage > 0) {
                damageBase *= 2;
                GAME_DATA[side].statuses.rage--;
            }

            logMessage(`${side.toUpperCase()} played ${card.color} ${card.number}`, isMatch ? 'white' : 'slate-500');

            // Apply Damage
            GAME_DATA[opponent].hp.forEach((hp, i) => {
                if(hp <= 0) return;

                let dmg = 1;
                if(isMatch) {
                    dmg = (COLORS[i] === card.color) ? damageBase : 1;
                }

                // Status effects
                if(GAME_DATA[opponent].statuses.shield > 0) dmg = Math.ceil(dmg / 2);

                GAME_DATA[opponent].hp[i] = Math.max(0, hp - dmg);
                animateDamage(opponent, i);
            });

            // Handle Item Charges
            if(isMatch) {
                const colorIndex = COLORS.indexOf(card.color);
                if(GAME_DATA[side].charges[colorIndex] < 3) {
                    GAME_DATA[side].charges[colorIndex]++;
                }
                
                // Trigger item automatically if ready
                if(GAME_DATA[side].charges[colorIndex] === 3) {
                    triggerItem(side, colorIndex);
                    GAME_DATA[side].charges[colorIndex] = 0;
                }
            }

            // Cleanup
            GAME_DATA[side].statuses.wild = false;
            if(GAME_DATA[opponent].statuses.shield > 0) GAME_DATA[opponent].statuses.shield--;

            GAME_DATA.discard = card;
            GAME_DATA[side].hand.splice(cardIndex, 1);
            GAME_DATA[side].hand.push(generateCard());

            updateUI();
            checkVictory();
        }

        function triggerItem(side, colorIndex) {
            const itemKey = GAME_DATA[side].items[colorIndex];
            const opponent = side === 'player' ? 'enemy' : 'player';
            
            logMessage(`✨ ${side.toUpperCase()} triggered ${itemKey.toUpperCase()}!`, 'cyan-400');

            switch(itemKey) {
                case 'volcano':
                    GAME_DATA[opponent].hp = GAME_DATA[opponent].hp.map((hp, i) => {
                        if (hp > 0) animateDamage(opponent, i);
                        return Math.max(0, hp - 20);
                    });
                    break;
                case 'burn':
                    GAME_DATA[side].statuses.rage = 2;
                    break;
                case 'heal':
                    GAME_DATA[side].hp = GAME_DATA[side].hp.map((hp, i) => {
                        if(hp <= 0) return 0;
                        return Math.min(100, hp + 30);
                    });
                    break;
                case 'shield':
                    GAME_DATA[side].statuses.shield = 2;
                    break;
                case 'freeze':
                    if(side === 'player') {
                        setTimeout(() => {
                            GAME_DATA.isPlayerTurn = true;
                            const indicator = document.getElementById('turn-indicator');
                            indicator.innerText = "EXTRA TURN!";
                            logMessage("Enemy is frozen!", "blue-400");
                        }, 500);
                    } else {
                        GAME_DATA.isPlayerTurn = false;
                        logMessage("You are frozen!", "blue-400");
                    }
                    break;
                case 'wild':
                    GAME_DATA[side].statuses.wild = true;
                    break;
            }
        }

        function renderHand() {
            const handDiv = document.getElementById('player-hand');
            if (!handDiv) return;
            handDiv.innerHTML = '';
            
            GAME_DATA.player.hand.forEach((card, i) => {
                const cardEl = document.createElement('div');
                cardEl.className = `playing-card w-16 h-24 rounded-lg flex items-center justify-center text-2xl font-bold card-${card.color} border-2 border-white/30`;
                cardEl.innerText = card.number;
                cardEl.onclick = () => playCard(i);
                
                // Visual match hint
                const isMatch = card.color === GAME_DATA.discard.color || card.number === GAME_DATA.discard.number;
                if(!isMatch) cardEl.classList.add('opacity-80', 'scale-90');
                
                handDiv.appendChild(cardEl);
            });
        }

        function updateUI() {
            // Update Discard
            const dc = document.getElementById('discard-card');
            if (dc && GAME_DATA.discard) {
                dc.className = `w-24 h-36 rounded-xl flex items-center justify-center text-4xl font-bold shadow-2xl border-4 border-white/50 transform rotate-3 card-${GAME_DATA.discard.color}`;
                dc.innerText = GAME_DATA.discard.number;
            }

            // Update HP Bars and Text
            ['player', 'enemy'].forEach(side => {
                GAME_DATA[side].hp.forEach((hp, i) => {
                    const hpText = document.getElementById(`${side}-hp-${i}`);
                    const hpBar = document.getElementById(`${side}-bar-${i}`);
                    const unitContainer = document.getElementById(`${side}-unit-${i}`);
                    
                    if (hpText) hpText.innerText = `${hp}/100`;
                    if (hpBar) hpBar.style.width = `${hp}%`;
                    
                    if(unitContainer && hp <= 0) {
                        const cardElement = unitContainer.querySelector('.unit-card');
                        if (cardElement) cardElement.classList.add('grayscale', 'opacity-50');
                    } else if (unitContainer) {
                         const cardElement = unitContainer.querySelector('.unit-card');
                         if (cardElement) cardElement.classList.remove('grayscale', 'opacity-50');
                    }
                });

                // Update Charges
                if(side === 'player') {
                    GAME_DATA.player.charges.forEach((c, i) => {
                        const pips = document.querySelectorAll(`#item-node-${i} .charge-pip`);
                        pips.forEach((p, pi) => {
                            if(pi < c) p.classList.add('active');
                            else p.classList.remove('active');
                        });
                        
                        const readyTag = document.getElementById(`player-item-${i}`);
                        if(readyTag) {
                            if(c === 3) readyTag.classList.remove('hidden');
                            else readyTag.classList.add('hidden');
                        }
                    });
                }
            });

            renderHand();
        }

        function animateDamage(side, index) {
            const el = document.getElementById(`${side}-unit-${index}`);
            if (el) {
                el.classList.add('damage-animate');
                setTimeout(() => el.classList.remove('damage-animate'), 300);
            }
        }

        function logMessage(msg, colorClass) {
            const log = document.getElementById('battle-log');
            if (!log) return;
            const entry = document.createElement('div');
            entry.className = `log-entry mb-1 text-${colorClass}`;
            entry.innerText = `> ${msg}`;
            log.prepend(entry);
        }

        function checkVictory() {
            const playerDead = GAME_DATA.player.hp.every(hp => hp <= 0);
            const enemyDead = GAME_DATA.enemy.hp.every(hp => hp <= 0);

            if(playerDead || enemyDead) {
                GAME_DATA.isGameOver = true;
                const modal = document.getElementById('game-over');
                const title = document.getElementById('result-text');
                const sub = document.getElementById('result-subtext');
                
                if (modal) {
                    modal.classList.remove('hidden');
                    if(enemyDead) {
                        title.innerText = "VICTORY";
                        sub.innerText = "The Chromatic Realm is safe once more.";
                    } else {
                        title.innerText = "DEFEAT";
                        title.className = "text-6xl fantasy-font text-red-500 mb-4";
                        sub.innerText = "The shadows have overtaken the colors.";
                    }
                }
            }
        }
    </script>
</body>
</html>
