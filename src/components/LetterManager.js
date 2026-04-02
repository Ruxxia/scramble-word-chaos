export class LetterManager {
    constructor(scene) {
        this.scene = scene;
        // Group for letter texts
        this.letters = this.scene.add.group({
            classType: Phaser.GameObjects.Text,
            maxSize: 30,
            runChildUpdate: false
        });

        // Timer for spawning letters
        this.spawnEvent = this.scene.time.addEvent({
            delay: 500,
            callback: this.spawnLetter,
            callbackScope: this,
            loop: true
        });

        // Standard English/Indonesian Alphabet
        this.charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        this.excludedChars = new Set();
    }

    setExcludedChars(chars) {
        this.excludedChars = new Set(chars.toUpperCase().split(''));
    }

    spawnLetter() {
        // Find first inactive letter in the pool
        let letter = this.letters.getFirstDead(false);
        if (!letter) {
            // Need to create a new one if pool is not full
            if (this.letters.getLength() < this.letters.maxSize) {
                letter = this.scene.add.text(0, 0, '', {
                    fontFamily: 'Arial',
                    fontSize: '64px',
                    color: '#ffffff',
                    fontStyle: 'bold',
                    stroke: '#000000',
                    strokeThickness: 6
                });
                this.scene.physics.add.existing(letter);
                this.letters.add(letter);
            } else {
                return; // Pool full
            }
        }

        // Reset properties
        letter.setActive(true).setVisible(true).setAlpha(1).setScale(0); // Start tiny for a "pop-in" effect
        letter.isDying = false; // Custom flag to prevent double-counting or glitches

        // Assign a random character, avoiding excluded ones
        let char = '';
        let attempts = 0;
        const wordValidator = this.scene.wordValidator;

        do {
            const word = wordValidator.getRandomSpawnWord();
            if (word) {
                char = word.charAt(Phaser.Math.Between(0, word.length - 1));
            } else {
                char = this.charset.charAt(Phaser.Math.Between(0, this.charset.length - 1));
            }
            attempts++;
        } while (this.excludedChars.has(char) && attempts < 10);

        letter.setText(char);

        // Edge spawn (further outside to prevent sudden pop-in)
        const edge = Phaser.Math.Between(0, 3);
        const cw = this.scene.cameras.main.width;
        const ch = this.scene.cameras.main.height;
        const offset = 80;

        let startX, startY, targetX, targetY;

        switch (edge) {
            case 0: // Top
                startX = Phaser.Math.Between(50, cw - 50);
                startY = -offset;
                targetX = Phaser.Math.Between(0, cw);
                targetY = ch + offset;
                break;
            case 1: // Right
                startX = cw + offset;
                startY = Phaser.Math.Between(50, ch - 50);
                targetX = -offset;
                targetY = Phaser.Math.Between(0, ch);
                break;
            case 2: // Bottom
                startX = Phaser.Math.Between(50, cw - 50);
                startY = ch + offset;
                targetX = Phaser.Math.Between(0, cw);
                targetY = -offset;
                break;
            case 3: // Left
                startX = -offset;
                startY = Phaser.Math.Between(50, ch - 50);
                targetX = cw + offset;
                targetY = Phaser.Math.Between(0, ch);
                break;
        }

        letter.setPosition(startX, startY);

        const angle = Phaser.Math.Angle.Between(startX, startY, targetX, targetY);
        const randomAngle = angle + Phaser.Math.FloatBetween(-0.5, 0.5);
        const speed = Phaser.Math.Between(80, 250);

        // Apply physics
        letter.body.setVelocity(Math.cos(randomAngle) * speed, Math.sin(randomAngle) * speed);
        letter.body.setAngularVelocity(Phaser.Math.Between(-150, 150));

        // Dynamic circular body
        const radius = Math.max(letter.width, letter.height) / 2;
        letter.body.setCircle(radius, (letter.width / 2) - radius, (letter.height / 2) - radius);

        letter.body.setCollideWorldBounds(true);
        letter.body.setBounce(1, 1);

        letter.spawnTime = this.scene.time.now;
        letter.lifetime = Phaser.Math.Between(10000, 20000);

        letter.setOrigin(0.5);

        // Smooth Appearance: scale up from 0 to 1
        this.scene.tweens.add({
            targets: letter,
            scale: 1,
            duration: 500,
            ease: 'Back.easeOut'
        });
    }

    update() {
        // Letters no longer expire naturally.
        // They stay until collected or recycled for solvability.

        // Ensure we always have 50 letters
        const activeCount = this.letters.getMatching('active', true).length;
        if (activeCount < 50) {
            this.spawnLetter();
        }
    }

    getActiveLetters() {
        return this.letters.getMatching('active', true).map(l => l.text);
    }

    canFormWord(wordList) {
        const counts = {};
        this.letters.children.iterate((l) => {
            if (l.active && !l.isDying) {
                counts[l.text] = (counts[l.text] || 0) + 1;
            }
        });

        for (const word of wordList) {
            const wordCounts = {};
            let possible = true;
            for (const char of word) {
                wordCounts[char] = (wordCounts[char] || 0) + 1;
                if (!counts[char] || wordCounts[char] > counts[char]) {
                    possible = false;
                    break;
                }
            }
            if (possible) return true;
        }
        return false;
    }

    ensureSolvability(wordValidator) {
        const wordList = wordValidator.wordsArray;
        if (this.canFormWord(wordList)) return;

        // Not solvable! Pick a random word and inject it.
        const targetWord = wordValidator.getRandomWord();
        if (!targetWord) return;

        console.log("Pool unsolvable. Injecting:", targetWord);

        // Deactivate some letters to make room
        const activeLetters = this.letters.getMatching('active', true);
        const toRecycle = Phaser.Math.Between(targetWord.length, Math.min(targetWord.length + 5, activeLetters.length));

        for (let i = 0; i < toRecycle; i++) {
            this.recycleLetter(activeLetters[i], 'instant');
        }

        // Spawn target word letters
        for (const char of targetWord) {
            this.spawnSpecificLetter(char);
        }
    }

    spawnSpecificLetter(char) {
        let letter = this.letters.getFirstDead(false);
        if (!letter) return;

        letter.setActive(true).setVisible(true).setAlpha(1).setScale(0);
        letter.isDying = false;
        letter.setText(char);

        // Random position logic (same as spawnLetter)
        const cw = this.scene.cameras.main.width;
        const ch = this.scene.cameras.main.height;
        letter.setPosition(Phaser.Math.Between(100, cw - 100), Phaser.Math.Between(100, ch - 100));

        this.scene.physics.add.existing(letter);
        const speed = Phaser.Math.Between(50, 150);
        const angle = Math.random() * Math.PI * 2;
        letter.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
        letter.body.setAngularVelocity(Phaser.Math.Between(-100, 100));

        const radius = Math.max(letter.width, letter.height) / 2;
        letter.body.setCircle(radius, (letter.width / 2) - radius, (letter.height / 2) - radius);
        letter.body.setCollideWorldBounds(true);
        letter.body.setBounce(1, 1);
        letter.setOrigin(0.5);

        this.scene.tweens.add({
            targets: letter,
            scale: 1,
            duration: 500,
            ease: 'Back.easeOut'
        });
    }

    consumeLetter(char) {
        let consumed = false;
        this.letters.children.iterate((letter) => {
            if (!consumed && letter && letter.active && !letter.isDying && letter.text === char) {
                this.recycleLetter(letter, 'pop');
                consumed = true;
            }
        });
        return consumed;
    }

    recycleLetter(letter, mode) {
        if (letter.isDying) return;
        letter.isDying = true;

        if (mode === 'pop') {
            // Player typed it! Shrink and pop away quickly
            this.scene.tweens.add({
                targets: letter,
                scale: 1.5,
                alpha: 0,
                duration: 200,
                onComplete: () => {
                    this.deactivateLetter(letter);
                }
            });
        } else if (mode === 'fade') {
            // Natural expiration
            this.scene.tweens.add({
                targets: letter,
                alpha: 0,
                scale: 0.5,
                duration: 1000,
                onComplete: () => {
                    this.deactivateLetter(letter);
                }
            });
        } else {
            // Off-screen or critical
            this.deactivateLetter(letter);
        }
    }

    deactivateLetter(letter) {
        letter.setActive(false).setVisible(false);
        letter.body.setVelocity(0, 0);
        letter.body.setAngularVelocity(0);
        letter.body.setCollideWorldBounds(false);
    }
}
