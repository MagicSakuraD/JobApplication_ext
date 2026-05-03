const LogLevel = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
    NONE: 4
};

const LogLevelNames = {
    0: 'DEBUG',
    1: 'INFO',
    2: 'WARN',
    3: 'ERROR',
    4: 'NONE'
};

const DEFAULT_CONFIG = {
    minLevel: LogLevel.INFO,
    maxLogs: 1000,
    enableConsole: true,
    enableStorage: true,
    storageKey: 'jobapp_logs',
    enableTimestamp: true,
    enableLevel: true
};

class Logger {
    constructor(options = {}) {
        this.config = { ...DEFAULT_CONFIG, ...options };
        this.logs = [];
        this._initialized = false;
        this._pendingLogs = [];
    }

    async init() {
        if (this._initialized) return;
        
        try {
            if (this.config.enableStorage && typeof chrome !== 'undefined' && chrome.storage) {
                const result = await chrome.storage.local.get(this.config.storageKey);
                if (result[this.config.storageKey]) {
                    this.logs = result[this.config.storageKey];
                }
            }
        } catch (error) {
            console.warn('[Logger] Failed to load logs from storage:', error);
        }
        
        if (this._pendingLogs.length > 0) {
            this.logs.push(...this._pendingLogs);
            this._pendingLogs = [];
            await this._saveToStorage();
        }
        
        this._initialized = true;
    }

    _formatLog(level, ...args) {
        const timestamp = new Date().toISOString();
        const levelName = LogLevelNames[level] || 'UNKNOWN';
        const message = args.map(arg => {
            if (typeof arg === 'object') {
                try {
                    return JSON.stringify(arg);
                } catch (e) {
                    return String(arg);
                }
            }
            return String(arg);
        }).join(' ');

        return {
            timestamp,
            level: levelName,
            levelCode: level,
            message,
            rawArgs: args
        };
    }

    _shouldLog(level) {
        return level >= this.config.minLevel && level < LogLevel.NONE;
    }

    async _addLog(logEntry) {
        if (this.config.enableConsole) {
            this._logToConsole(logEntry);
        }
        
        if (this._initialized) {
            this.logs.push(logEntry);
            if (this.logs.length > this.config.maxLogs) {
                this.logs = this.logs.slice(-this.config.maxLogs);
            }
            await this._saveToStorage();
        } else {
            this._pendingLogs.push(logEntry);
        }
    }

    _logToConsole(logEntry) {
        const { levelCode, timestamp, level, message } = logEntry;
        const prefix = `[${level}] ${timestamp}`;
        
        switch (levelCode) {
            case LogLevel.DEBUG:
                console.log(prefix, message);
                break;
            case LogLevel.INFO:
                console.info(prefix, message);
                break;
            case LogLevel.WARN:
                console.warn(prefix, message);
                break;
            case LogLevel.ERROR:
                console.error(prefix, message);
                break;
            default:
                console.log(prefix, message);
        }
    }

    async _saveToStorage() {
        if (!this.config.enableStorage) return;
        if (typeof chrome === 'undefined' || !chrome.storage) return;
        
        try {
            await chrome.storage.local.set({
                [this.config.storageKey]: this.logs
            });
        } catch (error) {
            console.warn('[Logger] Failed to save logs to storage:', error);
        }
    }

    async debug(...args) {
        if (!this._shouldLog(LogLevel.DEBUG)) return;
        const log = this._formatLog(LogLevel.DEBUG, ...args);
        await this._addLog(log);
    }

    async info(...args) {
        if (!this._shouldLog(LogLevel.INFO)) return;
        const log = this._formatLog(LogLevel.INFO, ...args);
        await this._addLog(log);
    }

    async warn(...args) {
        if (!this._shouldLog(LogLevel.WARN)) return;
        const log = this._formatLog(LogLevel.WARN, ...args);
        await this._addLog(log);
    }

    async error(...args) {
        if (!this._shouldLog(LogLevel.ERROR)) return;
        const log = this._formatLog(LogLevel.ERROR, ...args);
        await this._addLog(log);
    }

    getLogs(filter = {}) {
        let result = [...this.logs];
        
        if (filter.level) {
            result = result.filter(l => l.level === filter.level);
        }
        
        if (filter.since) {
            result = result.filter(l => l.timestamp >= filter.since);
        }
        
        if (filter.until) {
            result = result.filter(l => l.timestamp <= filter.until);
        }
        
        if (filter.limit) {
            result = result.slice(-filter.limit);
        }
        
        if (filter.contains) {
            const keyword = filter.contains.toLowerCase();
            result = result.filter(l => l.message.toLowerCase().includes(keyword));
        }
        
        return result;
    }

    getStats() {
        const stats = {
            total: this.logs.length,
            byLevel: {
                DEBUG: 0,
                INFO: 0,
                WARN: 0,
                ERROR: 0
            }
        };
        
        this.logs.forEach(log => {
            if (stats.byLevel[log.level] !== undefined) {
                stats.byLevel[log.level]++;
            }
        });
        
        return stats;
    }

    async clear() {
        this.logs = [];
        this._pendingLogs = [];
        await this._saveToStorage();
    }

    exportLogs(format = 'json') {
        if (format === 'json') {
            return JSON.stringify(this.logs, null, 2);
        }
        
        if (format === 'text') {
            return this.logs.map(log => 
                `[${log.level}] ${log.timestamp} ${log.message}`
            ).join('\n');
        }
        
        if (format === 'csv') {
            const header = 'Timestamp,Level,Message\n';
            const rows = this.logs.map(log => 
                `"${log.timestamp}","${log.level}","${log.message.replace(/"/g, '""')}"`
            );
            return header + rows.join('\n');
        }
        
        return '';
    }

    setLevel(level) {
        if (typeof level === 'string') {
            const levelKey = level.toUpperCase();
            if (LogLevel[levelKey] !== undefined) {
                this.config.minLevel = LogLevel[levelKey];
            }
        } else if (typeof level === 'number' && level >= LogLevel.DEBUG && level <= LogLevel.NONE) {
            this.config.minLevel = level;
        }
    }

    getLevel() {
        return this.config.minLevel;
    }

    getLevelName() {
        return LogLevelNames[this.config.minLevel];
    }

    async setConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        await this._saveToStorage();
    }

    getConfig() {
        return { ...this.config };
    }
}

const globalLogger = new Logger();

const LoggerWrapper = {
    LogLevel,
    LogLevelNames,
    
    init: () => globalLogger.init(),
    debug: (...args) => globalLogger.debug(...args),
    info: (...args) => globalLogger.info(...args),
    warn: (...args) => globalLogger.warn(...args),
    error: (...args) => globalLogger.error(...args),
    
    getLogs: (filter) => globalLogger.getLogs(filter),
    getStats: () => globalLogger.getStats(),
    clear: () => globalLogger.clear(),
    exportLogs: (format) => globalLogger.exportLogs(format),
    
    setLevel: (level) => globalLogger.setLevel(level),
    getLevel: () => globalLogger.getLevel(),
    getLevelName: () => globalLogger.getLevelName(),
    
    setConfig: (config) => globalLogger.setConfig(config),
    getConfig: () => globalLogger.getConfig(),
    
    createLogger: (options) => new Logger(options)
};

export default LoggerWrapper;
