"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MemoryStore = void 0;
const sqlite3_1 = __importDefault(require("sqlite3"));
const sqlite_1 = require("sqlite");
const uuid_1 = require("uuid");
class MemoryStore {
    constructor(dbPath = './memory.db') {
        this.init(dbPath).catch(console.error);
    }
    async init(dbPath) {
        try {
            this.db = await (0, sqlite_1.open)({ filename: dbPath, driver: sqlite3_1.default.Database });
            await this.db.exec(`
        CREATE TABLE IF NOT EXISTS memories (
          id TEXT PRIMARY KEY,
          type TEXT,
          key TEXT,
          value TEXT,
          confidence REAL,
          usageCount INTEGER DEFAULT 0,
          lastUsed TEXT,
          vendor TEXT,
          resolution TEXT
        )
      `);
            console.log('MemoryStore initialized.');
        }
        catch (err) {
            console.error('DB init failed:', err);
            throw err; // Re-throw for await to catch
        }
    }
    async recall(key, vendor, minConfidence = 0.6) {
        if (!this.db)
            return [];
        try {
            const query = `SELECT * FROM memories WHERE key LIKE ? AND (vendor = ? OR vendor IS NULL) AND confidence >= ? ORDER BY usageCount DESC LIMIT 10`;
            const rows = await this.db.all(query, [`%${key}%`, vendor || '', minConfidence]);
            return rows.map(row => ({
                ...row,
                value: JSON.parse(row.value || '{}'),
                lastUsed: new Date(row.lastUsed)
            }));
        }
        catch (err) {
            console.error('Recall failed:', err);
            return [];
        }
    }
    async store(entry) {
        if (!this.db)
            return;
        try {
            const id = (0, uuid_1.v4)();
            await this.db.run(`INSERT OR REPLACE INTO memories (id, type, key, value, confidence, usageCount, lastUsed, vendor, resolution) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
                id,
                entry.type,
                entry.key,
                JSON.stringify(entry.value),
                entry.confidence,
                entry.usageCount,
                entry.lastUsed.toISOString(),
                entry.vendor,
                entry.resolution
            ]);
        }
        catch (err) {
            console.error('Store failed:', err);
        }
    }
    async updateConfidence(id, delta, usageInc = true) {
        if (!this.db)
            return;
        try {
            const entry = await this.db.get('SELECT * FROM memories WHERE id = ?', [id]);
            if (!entry)
                return;
            const newConf = Math.max(0, Math.min(1, entry.confidence + delta));
            const newUsage = usageInc ? entry.usageCount + 1 : entry.usageCount;
            const now = new Date();
            await this.db.run('UPDATE memories SET confidence = ?, usageCount = ?, lastUsed = ? WHERE id = ?', [newConf, newUsage, now.toISOString(), id]);
        }
        catch (err) {
            console.error('Update failed:', err);
        }
    }
    async decayUnused(days = 30) {
        if (!this.db)
            return;
        try {
            const cutoff = new Date(Date.now() - days * 86400000).toISOString();
            await this.db.run('UPDATE memories SET confidence = MAX(0, confidence - 0.01) WHERE lastUsed < ?', [cutoff]);
        }
        catch (err) {
            console.error('Decay failed:', err);
        }
    }
}
exports.MemoryStore = MemoryStore;
