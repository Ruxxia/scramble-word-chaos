export class Start extends Phaser.Scene {

    constructor() {
        super('Start');
    }

    preload() {
        this.load.image('background', 'assets/space.png');

        // Load Curated Dictionaries from local assets
        this.load.json('dict_en', 'assets/dict_en.json');
        this.load.json('dict_id', 'assets/dict_id.json');

        // Load Audio
        this.load.audio('correct', 'assets/correct.mp3');
        this.load.audio('wrong', 'assets/wrong.mp3');
        this.load.audio('muchWrong1', 'assets/muchWrong1.mp3');
        this.load.audio('muchWrong2', 'assets/muchWrong2.mp3');
        this.load.audio('intro_music', 'assets/intro_music.mp3');
        this.load.audio('game_over', 'assets/game_over.mp3');
        this.load.audio('level_music', 'assets/level_music.mp3');
    }

    create() {
        this.background = this.add.tileSprite(640, 360, 1280, 720, 'background');

        // Play Intro Music
        if (!this.introMusic) {
            this.introMusic = this.sound.add('intro_music', { loop: true, volume: 0.5 });
            this.introMusic.play();
        } else if (!this.introMusic.isPlaying) {
            this.introMusic.play();
        }

        this.title = this.add.text(640, 150, 'SCRAMBLE WORD CHAOS', {
            fontFamily: 'Arial',
            fontSize: '64px',
            fontStyle: 'bold',
            color: '#ffcc00',
            stroke: '#000000',
            strokeThickness: 8,
            shadow: { offsetX: 4, offsetY: 4, color: '#000', blur: 0, stroke: true, fill: true }
        }).setOrigin(0.5);

        this.showModeSelection();
    }

    showModeSelection() {
        if (this.menuGroup) this.menuGroup.destroy(true);
        this.menuGroup = this.add.group();

        const modes = [
            { label: 'KEJAR WAKTU', color: '#00ffcc', mode: 'TIME_ATTACK' },
            { label: 'MODE SKOR', color: '#ff66cc', mode: 'SCORE_MODE' },
            { label: 'JUMLAH KATA', color: '#ffff00', mode: 'WORD_COUNT' }
        ];

        modes.forEach((m, index) => {
            const btn = this.createButton(640, 320 + (index * 110), m.label, m.color, () => {
                if (m.mode === 'TIME_ATTACK') {
                    this.showTimeSelection();
                } else if (m.mode === 'SCORE_MODE') {
                    this.showScoreSelection();
                } else if (m.mode === 'WORD_COUNT') {
                    this.showWordCountSelection();
                }
            });
            this.menuGroup.add(btn);

            // Animation in
            btn.setScale(0);
            this.tweens.add({
                targets: btn,
                scale: 1,
                duration: 500,
                delay: 200 + (index * 100),
                ease: 'Back.easeOut'
            });
        });
    }

    showTimeSelection() {
        if (this.menuGroup) this.menuGroup.destroy(true);
        this.menuGroup = this.add.group();

        const subTitle = this.add.text(640, 250, 'Pilih Durasi', {
            fontFamily: 'Arial',
            fontSize: '32px',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        this.menuGroup.add(subTitle);

        const times = [
            { label: '3 MENIT', value: 180 },
            { label: '5 MENIT', value: 300 },
            { label: '10 MENIT', value: 600 },
            { label: '15 MENIT', value: 900 }
        ];

        times.forEach((t, index) => {
            const btn = this.createButton(640, 340 + (index * 85), t.label, '#00ffcc', () => {
                this.startGame('TIME_ATTACK', t.value);
            }, 36);
            this.menuGroup.add(btn);
        });

        this.addBackButton();
    }

    showScoreSelection() {
        if (this.menuGroup) this.menuGroup.destroy(true);
        this.menuGroup = this.add.group();

        const subTitle = this.add.text(640, 250, 'Pilih Target Skor', {
            fontFamily: 'Arial',
            fontSize: '32px',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        this.menuGroup.add(subTitle);

        const scores = [250, 500, 1000, 2000];

        scores.forEach((s, index) => {
            const btn = this.createButton(640, 340 + (index * 85), `${s} Poin`, '#ff66cc', () => {
                this.startGame('SCORE_MODE', s);
            }, 36);
            this.menuGroup.add(btn);
        });

        this.addBackButton();
    }

    showWordCountSelection() {
        if (this.menuGroup) this.menuGroup.destroy(true);
        this.menuGroup = this.add.group();

        const subTitle = this.add.text(640, 250, 'Pilih Target Kata', {
            fontFamily: 'Arial',
            fontSize: '32px',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        this.menuGroup.add(subTitle);

        const counts = [10, 20, 50, 100];

        counts.forEach((c, index) => {
            const btn = this.createButton(640, 340 + (index * 85), `${c} Kata`, '#ffff00', () => {
                this.startGame('WORD_COUNT', c);
            }, 36);
            this.menuGroup.add(btn);
        });

        this.addBackButton();
    }

    addBackButton() {
        const backBtn = this.add.text(640, 680, 'Kembali', {
            fontSize: '24px',
            color: '#aaaaaa'
        })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        backBtn.on('pointerover', () => backBtn.setColor('#ffffff'));
        backBtn.on('pointerout', () => backBtn.setColor('#aaaaaa'));
        backBtn.on('pointerdown', () => this.showModeSelection());

        this.menuGroup.add(backBtn);
    }

    createButton(x, y, label, color, callback, fontSize = 48) {
        const btn = this.add.text(x, y, label, {
            fontFamily: 'Arial',
            fontSize: `${fontSize}px`,
            color: color,
            padding: { x: 40, y: 15 },
            fontStyle: 'bold'
        })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        // Rounded background mock using stroke and background
        btn.setStroke('#000000', 8);
        btn.setBackgroundColor('rgba(0, 34, 68, 0.8)');

        btn.on('pointerdown', () => {
            this.sound.play('correct', { volume: 0.3 }); // Use a subtle feedback sound
            callback();
        });

        btn.on('pointerover', () => {
            this.tweens.add({
                targets: btn,
                scale: 1.1,
                duration: 100,
                ease: 'Power2'
            });
            btn.setColor('#ffffff');
        });

        btn.on('pointerout', () => {
            this.tweens.add({
                targets: btn,
                scale: 1.0,
                duration: 100,
                ease: 'Power2'
            });
            btn.setColor(color);
        });

        return btn;
    }

    startGame(mode, targetValue = 0) {
        if (this.introMusic) this.introMusic.stop();

        this.scene.start('Game', {
            language: 'dict_id',
            mode: mode,
            targetValue: targetValue
        });
    }

    update() {
        this.background.tilePositionX += 1;
    }
}
