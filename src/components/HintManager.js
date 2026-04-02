export class HintManager {
    constructor(scene, validator) {
        this.scene = scene;
        this.validator = validator;
        this.hints = this.scene.add.group();

        // Spawn hints every 30 seconds
        this.scene.time.addEvent({
            delay: 30000,
            callback: this.spawnHint,
            callbackScope: this,
            loop: true
        });
    }

    updateExclusions() {
        let allChars = "";
        this.hints.children.iterate((hint) => {
            if (hint.active) {
                // Only exclude non-placeholder characters
                allChars += hint.text.replace(/_/g, "");
            }
        });
        this.scene.letterManager.setExcludedChars(allChars);
    }

    spawnHint() {
        const word = this.validator.getRandomWord();
        if (!word) return;

        const cw = this.scene.cameras.main.width;
        const ch = this.scene.cameras.main.height;

        // Choose side: 0 = Left to Right, 1 = Right to Left
        const side = Phaser.Math.Between(0, 1);
        const startX = side === 0 ? -200 : cw + 200;
        const targetX = side === 0 ? cw + 400 : -400;
        const startY = Phaser.Math.Between(150, ch - 150);

        const hintText = this.scene.add.text(startX, startY, word, {
            fontFamily: 'Arial Black',
            fontSize: '84px',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(-5).setAlpha(0.05); // Between background and letters

        // Wavy motion logic:
        // Use a tween for x movement and update y based on sine in the update loop or using a custom property
        hintText.startY = startY;
        hintText.waveOffset = Math.random() * Math.PI * 2;

        this.scene.tweens.add({
            targets: hintText,
            x: targetX,
            duration: Phaser.Math.Between(8000, 12000),
            ease: 'Linear',
            onUpdate: (tween, target) => {
                // Sinusoidal movement
                const time = this.scene.time.now / 500;
                target.y = target.startY + Math.sin(time + target.waveOffset) * 50;
            },
            onComplete: () => {
                hintText.destroy();
                this.updateExclusions();
            }
        });

        this.hints.add(hintText);
        this.updateExclusions();
    }

    consumeLetter(char) {
        let consumed = false;
        const upperChar = char.toUpperCase();

        this.hints.children.iterate((hint) => {
            if (consumed) return;

            const text = hint.text;
            const index = text.indexOf(upperChar);

            // Only consume if the character is not already an underscore (placeholder)
            if (index !== -1 && text[index] !== '_') {
                // Replace the character at index with '_'
                const newText = text.substring(0, index) + '_' + text.substring(index + 1);
                hint.setText(newText);

                // Visual feedback: brief scale up
                this.scene.tweens.add({
                    targets: hint,
                    scale: 1.2,
                    duration: 100,
                    yoyo: true
                });

                consumed = true;
                this.updateExclusions();
            }
        });

        return consumed;
    }

    update() {
        // Most logic handled by tweens, but we could add cleanup here if needed
    }
}
