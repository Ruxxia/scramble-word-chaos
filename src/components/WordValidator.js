export class WordValidator {
    constructor(scene, languageDataKey) {
        this.scene = scene;
        const data = this.scene.cache.json.get(languageDataKey);

        if (!data) {
            console.error(`Dictionary ${languageDataKey} not found in cache!`);
            this.validWords = new Set();
            this.spawnWords = [];
            this.wordsArray = [];
            return;
        }

        let words = [];
        let toSpawn = [];

        // Support both plain array and object { words, toSpawn }
        if (Array.isArray(data)) {
            words = data;
            toSpawn = data;
        } else {
            words = data.words || [];
            toSpawn = data.toSpawn || [];
        }

        // Use a Set for O(1) lookup, uppercase everything
        this.validWords = new Set();
        words.forEach(w => this.validWords.add(w.toUpperCase()));
        toSpawn.forEach(w => this.validWords.add(w.toUpperCase())); // Both are valid for submission

        this.wordsArray = Array.from(this.validWords); // For general random access (solvability)
        this.spawnWords = toSpawn.map(w => w.toUpperCase()); // For recruitment
    }

    getRandomWord() {
        if (this.wordsArray.length === 0) return null;
        return this.wordsArray[Phaser.Math.Between(0, this.wordsArray.length - 1)];
    }

    getRandomSpawnWord() {
        if (this.spawnWords.length === 0) return this.getRandomWord();
        return this.spawnWords[Phaser.Math.Between(0, this.spawnWords.length - 1)];
    }

    isValid(word) {
        if (!word) return false;
        return this.validWords.has(word.toUpperCase());
    }
}
