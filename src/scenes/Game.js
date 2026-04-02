import { LetterManager } from '../components/LetterManager.js';
import { WordValidator } from '../components/WordValidator.js';
import { HintManager } from '../components/HintManager.js';

export class Game extends Phaser.Scene {
    constructor() {
        super('Game');
    }

    init(data) {
        this.languageKey = data.language || 'dict_id';
        this.gameMode = data.mode || 'TIME_ATTACK';
        this.targetValue = data.targetValue || 0;

        // Mode specific initialization
        if (this.gameMode === 'TIME_ATTACK') {
            this.timeLeft = this.targetValue || 180;
        }

        this.score = 0;
        this.combo = 1;
        this.wordCount = 0;
        this.buffer = '';
        this.isGameOver = false;
    }

    create() {
        // Space background
        this.background = this.add.tileSprite(640, 360, 1280, 720, 'background').setDepth(-10);

        // WordValidator now loads locally from the preloaded JSON cache
        this.wordValidator = new WordValidator(this, this.languageKey);

        // Initialize Letter Spawner
        this.letterManager = new LetterManager(this);

        // Initialize Hint Manager
        this.hintManager = new HintManager(this, this.wordValidator);

        // Periodic Solvability Check (every 10 seconds)
        this.time.addEvent({
            delay: 10000,
            callback: () => this.letterManager.ensureSolvability(this.wordValidator),
            callbackScope: this,
            loop: true
        });

        // Start Level Music
        this.levelMusic = this.sound.add('level_music', { loop: true, volume: 0.5 });
        this.levelMusic.play();

        // Setup the UI Containers
        this.createGlassPanel(20, 20, 260, 110);

        this.scoreText = this.add.text(40, 40, 'Skor: 0', {
            fontFamily: 'Arial',
            fontSize: '32px',
            color: '#ffffff',
            fontStyle: 'bold'
        });

        this.comboText = this.add.text(40, 80, 'Kombo: 1x', {
            fontFamily: 'Arial',
            fontSize: '32px',
            color: '#ffcc00',
            fontStyle: 'bold'
        });

        // Mode Display
        let modeLabel = '';
        switch (this.gameMode) {
            case 'TIME_ATTACK': modeLabel = `Kejar Waktu (${this.formatTime(this.targetValue)})`; break;
            case 'SCORE_MODE': modeLabel = `Target Skor: ${this.targetValue}`; break;
            case 'WORD_COUNT': modeLabel = `Target Kata: ${this.targetValue}`; break;
        }

        this.modeText = this.add.text(1260, 20, modeLabel, {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#00ffcc',
            align: 'right',
            stroke: '#000',
            strokeThickness: 3
        }).setOrigin(1, 0);

        // Timer Display (only for Time Attack)
        if (this.gameMode === 'TIME_ATTACK') {
            this.createGlassPanel(540, 10, 200, 80);
            this.timerText = this.add.text(640, 50, this.formatTime(this.timeLeft), {
                fontFamily: 'Arial',
                fontSize: '48px',
                color: '#ffffff',
                fontStyle: 'bold'
            }).setOrigin(0.5);

            this.timeEvent = this.time.addEvent({
                delay: 1000,
                callback: this.onTick,
                callbackScope: this,
                loop: true
            });
        }

        // Buffer UI (Word being typed)
        this.bufferPanel = this.add.rectangle(640, 650, 600, 80, 0x002244, 0.8).setStrokeStyle(4, 0x00ffcc);
        this.bufferText = this.add.text(640, 650, '', {
            fontFamily: 'Arial',
            fontSize: '48px',
            color: '#00ffcc',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // Bind keyboard input globally
        this.input.keyboard.on('keydown', this.handleInput, this);

        // Mobile Keyboard Proxy
        this.createHiddenInput();

        // Canvas focus trigger for mobile
        this.input.on('pointerdown', () => {
            if (this.hiddenInput) {
                this.hiddenInput.focus();
                // If it was already focused, this might reopen it
            }
        });

        // Mobile help text
        if (!this.sys.game.device.os.desktop) {
            this.add.text(640, 600, 'Ketuk layar untuk mengetik', {
                fontFamily: 'Arial',
                fontSize: '20px',
                color: '#aaaaaa'
            }).setOrigin(0.5);
        }
    }

    createGlassPanel(x, y, width, height) {
        const graphics = this.add.graphics();
        graphics.fillStyle(0x000000, 0.4);
        graphics.fillRoundedRect(x, y, width, height, 16);
        graphics.lineStyle(2, 0xffffff, 0.3);
        graphics.strokeRoundedRect(x, y, width, height, 16);
        return graphics;
    }

    createHiddenInput() {
        // Create hidden element to trigger mobile keyboard
        this.hiddenInput = document.createElement('input');
        this.hiddenInput.type = 'text';
        this.hiddenInput.style.position = 'absolute';
        this.hiddenInput.style.top = '-100px';
        this.hiddenInput.style.left = '-100px';
        this.hiddenInput.style.opacity = '0';
        this.hiddenInput.style.width = '1px';
        this.hiddenInput.style.height = '1px';
        this.hiddenInput.style.fontSize = '16px'; // Prevent zoom on iOS
        this.hiddenInput.id = 'mobile-keyboard-proxy';

        document.body.appendChild(this.hiddenInput);
        this.hiddenInput.value = ' '; // Initialize with placeholder to ensure backspace always triggers events

        // Relay events to the existing handleInput
        this.hiddenInput.addEventListener('keydown', (e) => {
            // Keep Enter handling via keydown
            if (e.keyCode === Phaser.Input.Keyboard.KeyCodes.ENTER) {
                this.handleInput(e);
            }
        });

        this.hiddenInput.addEventListener('input', (e) => {
            // Handle Backspace via inputType detection (reliable on mobile)
            if (e.inputType === 'deleteContentBackward') {
                this.handleInput({
                    keyCode: Phaser.Input.Keyboard.KeyCodes.BACKSPACE,
                    preventDefault: () => { }
                });
            } else if (e.data) {
                const char = e.data.toUpperCase();
                this.handleInput({
                    keyCode: char.charCodeAt(0),
                    key: char,
                    preventDefault: () => { }
                });
            }
            // Always reset to placeholder
            this.hiddenInput.value = ' ';
        });

        // Clean up on scene shutdown
        this.events.once('shutdown', () => {
            if (this.hiddenInput) {
                this.hiddenInput.remove();
                this.hiddenInput = null;
            }
        });
    }

    handleInput(event) {
        if (this.isGameOver) return;

        // Handle Backspace
        if (event.keyCode === Phaser.Input.Keyboard.KeyCodes.BACKSPACE) {
            if (this.buffer.length > 0) {
                const removedChar = this.buffer[this.buffer.length - 1].toUpperCase();
                this.buffer = this.buffer.slice(0, -1);
                this.updateBufferUI();

                // Return character to screen
                this.letterManager.spawnSpecificLetter(removedChar);
            }
            return;
        }

        // Handle Enter submission
        if (event.keyCode === Phaser.Input.Keyboard.KeyCodes.ENTER) {
            if (this.buffer.length > 0) {
                this.submitWord();
            }
            return;
        }

        // Handle Alphabetic Letters (A-Z)
        if (event.keyCode >= Phaser.Input.Keyboard.KeyCodes.A && event.keyCode <= Phaser.Input.Keyboard.KeyCodes.Z) {
            const char = String.fromCharCode(event.keyCode);

            // Check LetterManager: if letter is on screen, consume it
            if (this.letterManager.consumeLetter(char)) {
                this.buffer += char;
                this.updateBufferUI();
            } else if (this.hintManager.consumeLetter(char)) {
                // Fallback: check the floating background hints
                this.buffer += char;
                this.updateBufferUI();
            } else {
                // Invalid stroke: blink screen slightly red to indicate letter not found
                this.cameras.main.flash(150, 255, 0, 0, 0.3);
            }
        }
    }

    submitWord() {
        if (this.wordValidator.isValid(this.buffer)) {
            // Success!
            const word = this.buffer.toUpperCase();
            const points = word.length * 10 * this.combo; // Reverting to original multiplier for better feedback
            this.score += points;
            this.combo++;
            this.wordCount++;

            this.sound.play('correct');

            // Success Animation: Text grows and fades
            this.tweens.add({
                targets: this.bufferText,
                scale: 1.5,
                alpha: 0,
                duration: 200,
                onComplete: () => {
                    this.buffer = '';
                    this.updateBufferUI();
                    this.bufferText.setScale(1).setAlpha(1).setColor('#00ffcc');
                }
            });

            // Combo Pop Effect
            this.tweens.add({
                targets: this.comboText,
                scale: 1.3,
                duration: 100,
                yoyo: true
            });

            // Mechanic Integration
            for (const char of word) {
                this.letterManager.consumeLetter(char);
            }
            this.letterManager.ensureSolvability(this.wordValidator);

            // Check Win Conditions
            if (this.gameMode === 'SCORE_MODE' && this.score >= this.targetValue) {
                this.gameOver('Target Skor Tercapai!');
            } else if (this.gameMode === 'WORD_COUNT' && this.wordCount >= this.targetValue) {
                this.gameOver('Target Jumlah Kata Tercapai!');
            }
        } else {
            // Failure! Reset combo to 1x
            this.combo = 1;
            this.sound.play('wrong');

            // Shake screen
            this.cameras.main.shake(200, 0.01);
            this.bufferText.setColor('#ff0000');

            this.tweens.add({
                targets: this.bufferText,
                x: '+=10',
                duration: 50,
                yoyo: true,
                repeat: 3,
                onComplete: () => {
                    this.buffer = '';
                    this.updateBufferUI();
                    this.bufferText.setColor('#00ffcc');
                    this.bufferText.setX(640);
                }
            });
        }

        this.updateScoreUI();
    }

    updateBufferUI() {
        if (this.buffer.length === 0) {
            this.bufferText.setText(' '); // Space ensures background layout persists nicely
        } else {
            this.bufferText.setText(this.buffer);
        }
    }

    updateScoreUI() {
        this.scoreText.setText(`Skor: ${this.score}`);
        this.comboText.setText(`Kombo: ${this.combo}x`);
    }

    update(time, delta) {
        if (this.isGameOver) return;
        this.background.tilePositionX += 1;
        this.letterManager.update();
        this.hintManager.update();
    }

    onTick() {
        if (this.isGameOver) return;
        this.timeLeft--;
        this.timerText.setText(this.formatTime(this.timeLeft));

        if (this.timeLeft <= 0) {
            this.gameOver('Waktu Habis!');
        }
    }

    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const partInSeconds = seconds % 60;
        const displaySeconds = partInSeconds.toString().padStart(2, '0');
        return `${minutes}:${displaySeconds}`;
    }

    gameOver(reason) {
        if (this.isGameOver) return;
        this.isGameOver = true;

        if (this.levelMusic) this.levelMusic.stop();
        this.sound.play('game_over', { volume: 0.6 });

        if (this.timeEvent) this.timeEvent.remove();

        // Darken screen
        this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.7);

        this.add.text(640, 250, 'PERMAINAN SELESAI', {
            fontSize: '84px',
            fontStyle: 'bold',
            color: '#ff0000',
            stroke: '#fff',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(640, 330, reason, {
            fontSize: '32px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const statsText = `Skor Akhir: ${this.score} | Kata: ${this.wordCount}`;
        this.add.text(640, 400, statsText, {
            fontSize: '32px',
            color: '#00ffcc'
        }).setOrigin(0.5);

        const restartBtn = this.add.text(640, 500, '> Menu Utama <', {
            fontSize: '48px',
            color: '#ffcc00',
            backgroundColor: '#002244',
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        restartBtn.on('pointerdown', () => {
            this.scene.start('Start');
        });
    }
}
