const STORAGE_KEYS = {
    SETTINGS: 'jobapp_settings',
    STATISTICS: 'jobapp_statistics',
    HISTORY: 'jobapp_history',
    BLACKLIST: 'jobapp_blacklist',
    CUSTOM_RULES: 'jobapp_custom_rules',
    PLATFORM_CONFIGS: 'jobapp_platform_configs'
};

const DEFAULT_SETTINGS = {
    version: '2.0.0',
    enabled: true,
    autoApplyEnabled: true,
    maxApplicationsPerSession: 50,
    applyDelay: 2000,
    elementWaitTimeout: 10000,
    maxRetryCount: 3,
    retryDelay: 1000,
    logLevel: 'INFO',
    enableNotifications: true,
    enableSound: false,
    autoCloseModal: true,
    confirmBeforeApply: false,
    platforms: {
        zhipin: { enabled: true, autoScroll: true },
        zhaopin: { enabled: true, autoScroll: true },
        job51: { enabled: true, autoScroll: true },
        lagou: { enabled: true, autoScroll: true },
        liepin: { enabled: true, autoScroll: true }
    }
};

const DEFAULT_STATISTICS = {
    totalApplications: 0,
    successfulApplications: 0,
    failedApplications: 0,
    byPlatform: {},
    byDate: {},
    lastApplicationAt: null,
    firstApplicationAt: null,
    currentStreak: 0,
    bestStreak: 0
};

const DEFAULT_HISTORY = {
    items: [],
    maxItems: 1000
};

const DEFAULT_BLACKLIST = {
    domains: [],
    keywords: [],
    companies: []
};

const DEFAULT_CUSTOM_RULES = {
    rules: [],
    enabled: true
};

class StorageManager {
    constructor() {
        this._initialized = false;
        this._listeners = new Map();
    }

    async init() {
        if (this._initialized) return;
        
        this._setupStorageListener();
        this._initialized = true;
    }

    _setupStorageListener() {
        if (typeof chrome !== 'undefined' && chrome.storage) {
            chrome.storage.onChanged.addListener((changes, namespace) => {
                this._notifyListeners(changes, namespace);
            });
        }
    }

    _notifyListeners(changes, namespace) {
        this._listeners.forEach((listeners, key) => {
            if (changes[key]) {
                listeners.forEach(listener => {
                    try {
                        listener(changes[key].newValue, changes[key].oldValue, namespace);
                    } catch (e) {
                        console.error('[StorageManager] Listener error:', e);
                    }
                });
            }
        });
    }

    onChanged(key, listener) {
        if (!this._listeners.has(key)) {
            this._listeners.set(key, []);
        }
        this._listeners.get(key).push(listener);
        
        return () => {
            const listeners = this._listeners.get(key);
            if (listeners) {
                const index = listeners.indexOf(listener);
                if (index > -1) {
                    listeners.splice(index, 1);
                }
            }
        };
    }

    async get(key, defaultValue = null) {
        if (typeof chrome === 'undefined' || !chrome.storage) {
            console.warn('[StorageManager] chrome.storage not available');
            return defaultValue;
        }

        try {
            const result = await chrome.storage.local.get(key);
            return result[key] !== undefined ? result[key] : defaultValue;
        } catch (error) {
            console.error('[StorageManager] Get error:', error);
            return defaultValue;
        }
    }

    async set(key, value) {
        if (typeof chrome === 'undefined' || !chrome.storage) {
            console.warn('[StorageManager] chrome.storage not available');
            return false;
        }

        try {
            await chrome.storage.local.set({ [key]: value });
            return true;
        } catch (error) {
            console.error('[StorageManager] Set error:', error);
            return false;
        }
    }

    async remove(key) {
        if (typeof chrome === 'undefined' || !chrome.storage) {
            console.warn('[StorageManager] chrome.storage not available');
            return false;
        }

        try {
            await chrome.storage.local.remove(key);
            return true;
        } catch (error) {
            console.error('[StorageManager] Remove error:', error);
            return false;
        }
    }

    async clear() {
        if (typeof chrome === 'undefined' || !chrome.storage) {
            console.warn('[StorageManager] chrome.storage not available');
            return false;
        }

        try {
            await chrome.storage.local.clear();
            return true;
        } catch (error) {
            console.error('[StorageManager] Clear error:', error);
            return false;
        }
    }

    async getSettings() {
        const settings = await this.get(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
        return this._mergeDefaults(settings, DEFAULT_SETTINGS);
    }

    async setSettings(settings) {
        const currentSettings = await this.getSettings();
        const updatedSettings = { ...currentSettings, ...settings };
        return this.set(STORAGE_KEYS.SETTINGS, updatedSettings);
    }

    async getStatistics() {
        return this.get(STORAGE_KEYS.STATISTICS, DEFAULT_STATISTICS);
    }

    async setStatistics(statistics) {
        return this.set(STORAGE_KEYS.STATISTICS, statistics);
    }

    async updateStatistics(updates) {
        const stats = await this.getStatistics();
        Object.assign(stats, updates);
        return this.setStatistics(stats);
    }

    async incrementApplication(platform, success = true) {
        const stats = await this.getStatistics();
        const today = new Date().toISOString().split('T')[0];
        
        stats.totalApplications++;
        if (success) {
            stats.successfulApplications++;
        } else {
            stats.failedApplications++;
        }
        
        if (!stats.byPlatform[platform]) {
            stats.byPlatform[platform] = {
                total: 0,
                successful: 0,
                failed: 0
            };
        }
        stats.byPlatform[platform].total++;
        if (success) {
            stats.byPlatform[platform].successful++;
        } else {
            stats.byPlatform[platform].failed++;
        }
        
        if (!stats.byDate[today]) {
            stats.byDate[today] = {
                total: 0,
                successful: 0,
                failed: 0
            };
        }
        stats.byDate[today].total++;
        if (success) {
            stats.byDate[today].successful++;
        } else {
            stats.byDate[today].failed++;
        }
        
        const lastDate = stats.lastApplicationAt ? 
            new Date(stats.lastApplicationAt).toISOString().split('T')[0] : null;
        
        if (success) {
            if (lastDate === today) {
                stats.currentStreak++;
            } else {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayStr = yesterday.toISOString().split('T')[0];
                
                if (lastDate === yesterdayStr) {
                    stats.currentStreak++;
                } else {
                    stats.currentStreak = 1;
                }
            }
            
            if (stats.currentStreak > stats.bestStreak) {
                stats.bestStreak = stats.currentStreak;
            }
        }
        
        stats.lastApplicationAt = new Date().toISOString();
        if (!stats.firstApplicationAt) {
            stats.firstApplicationAt = stats.lastApplicationAt;
        }
        
        return this.setStatistics(stats);
    }

    async getHistory() {
        return this.get(STORAGE_KEYS.HISTORY, DEFAULT_HISTORY);
    }

    async addHistoryItem(item) {
        const history = await this.getHistory();
        const historyItem = {
            id: this._generateId(),
            timestamp: new Date().toISOString(),
            ...item
        };
        
        history.items.unshift(historyItem);
        
        if (history.items.length > history.maxItems) {
            history.items = history.items.slice(0, history.maxItems);
        }
        
        return this.set(STORAGE_KEYS.HISTORY, history);
    }

    async clearHistory() {
        return this.set(STORAGE_KEYS.HISTORY, DEFAULT_HISTORY);
    }

    async getBlacklist() {
        return this.get(STORAGE_KEYS.BLACKLIST, DEFAULT_BLACKLIST);
    }

    async setBlacklist(blacklist) {
        return this.set(STORAGE_KEYS.BLACKLIST, blacklist);
    }

    async isBlacklisted(url, companyName = '') {
        const blacklist = await this.getBlacklist();
        
        if (!blacklist.domains && !blacklist.keywords && !blacklist.companies) {
            return false;
        }
        
        if (blacklist.domains && blacklist.domains.length > 0) {
            try {
                const urlObj = new URL(url);
                const domain = urlObj.hostname;
                for (const blackDomain of blacklist.domains) {
                    if (domain.includes(blackDomain) || blackDomain.includes(domain)) {
                        return true;
                    }
                }
            } catch (e) {
            }
        }
        
        if (blacklist.keywords && blacklist.keywords.length > 0) {
            const urlLower = url.toLowerCase();
            for (const keyword of blacklist.keywords) {
                if (urlLower.includes(keyword.toLowerCase())) {
                    return true;
                }
            }
        }
        
        if (blacklist.companies && blacklist.companies.length > 0 && companyName) {
            const companyLower = companyName.toLowerCase();
            for (const blackCompany of blacklist.companies) {
                if (companyLower.includes(blackCompany.toLowerCase())) {
                    return true;
                }
            }
        }
        
        return false;
    }

    async addToBlacklist(type, value) {
        const blacklist = await this.getBlacklist();
        
        if (!blacklist[type]) {
            blacklist[type] = [];
        }
        
        if (!blacklist[type].includes(value)) {
            blacklist[type].push(value);
            return this.setBlacklist(blacklist);
        }
        
        return false;
    }

    async removeFromBlacklist(type, value) {
        const blacklist = await this.getBlacklist();
        
        if (blacklist[type] && blacklist[type].includes(value)) {
            blacklist[type] = blacklist[type].filter(v => v !== value);
            return this.setBlacklist(blacklist);
        }
        
        return false;
    }

    async getCustomRules() {
        return this.get(STORAGE_KEYS.CUSTOM_RULES, DEFAULT_CUSTOM_RULES);
    }

    async setCustomRules(rules) {
        return this.set(STORAGE_KEYS.CUSTOM_RULES, rules);
    }

    async addCustomRule(rule) {
        const customRules = await this.getCustomRules();
        const ruleWithId = {
            id: this._generateId(),
            createdAt: new Date().toISOString(),
            enabled: true,
            ...rule
        };
        
        customRules.rules.push(ruleWithId);
        return this.setCustomRules(customRules);
    }

    async updateCustomRule(ruleId, updates) {
        const customRules = await this.getCustomRules();
        const index = customRules.rules.findIndex(r => r.id === ruleId);
        
        if (index > -1) {
            customRules.rules[index] = {
                ...customRules.rules[index],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            return this.setCustomRules(customRules);
        }
        
        return false;
    }

    async deleteCustomRule(ruleId) {
        const customRules = await this.getCustomRules();
        customRules.rules = customRules.rules.filter(r => r.id !== ruleId);
        return this.setCustomRules(customRules);
    }

    async getPlatformConfigs() {
        return this.get(STORAGE_KEYS.PLATFORM_CONFIGS, {});
    }

    async setPlatformConfigs(configs) {
        return this.set(STORAGE_KEYS.PLATFORM_CONFIGS, configs);
    }

    async getPlatformConfig(platform) {
        const configs = await this.getPlatformConfigs();
        return configs[platform] || null;
    }

    async setPlatformConfig(platform, config) {
        const configs = await this.getPlatformConfigs();
        configs[platform] = {
            ...configs[platform],
            ...config,
            updatedAt: new Date().toISOString()
        };
        return this.setPlatformConfigs(configs);
    }

    async resetAll() {
        await this.set(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
        await this.set(STORAGE_KEYS.STATISTICS, DEFAULT_STATISTICS);
        await this.set(STORAGE_KEYS.HISTORY, DEFAULT_HISTORY);
        await this.set(STORAGE_KEYS.BLACKLIST, DEFAULT_BLACKLIST);
        await this.set(STORAGE_KEYS.CUSTOM_RULES, DEFAULT_CUSTOM_RULES);
        await this.set(STORAGE_KEYS.PLATFORM_CONFIGS, {});
        return true;
    }

    _mergeDefaults(obj, defaults) {
        if (!obj) return { ...defaults };
        
        const result = { ...defaults };
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                if (typeof obj[key] === 'object' && obj[key] !== null && 
                    typeof defaults[key] === 'object' && defaults[key] !== null &&
                    !Array.isArray(obj[key])) {
                    result[key] = this._mergeDefaults(obj[key], defaults[key]);
                } else {
                    result[key] = obj[key];
                }
            }
        }
        return result;
    }

    _generateId() {
        return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
}

const globalStorage = new StorageManager();

const StorageWrapper = {
    STORAGE_KEYS,
    DEFAULT_SETTINGS,
    DEFAULT_STATISTICS,
    DEFAULT_HISTORY,
    DEFAULT_BLACKLIST,
    DEFAULT_CUSTOM_RULES,
    StorageManager,
    
    init: () => globalStorage.init(),
    get: (key, defaultValue) => globalStorage.get(key, defaultValue),
    set: (key, value) => globalStorage.set(key, value),
    remove: (key) => globalStorage.remove(key),
    clear: () => globalStorage.clear(),
    onChanged: (key, listener) => globalStorage.onChanged(key, listener),
    
    getSettings: () => globalStorage.getSettings(),
    setSettings: (settings) => globalStorage.setSettings(settings),
    
    getStatistics: () => globalStorage.getStatistics(),
    setStatistics: (stats) => globalStorage.setStatistics(stats),
    updateStatistics: (updates) => globalStorage.updateStatistics(updates),
    incrementApplication: (platform, success) => 
        globalStorage.incrementApplication(platform, success),
    
    getHistory: () => globalStorage.getHistory(),
    addHistoryItem: (item) => globalStorage.addHistoryItem(item),
    clearHistory: () => globalStorage.clearHistory(),
    
    getBlacklist: () => globalStorage.getBlacklist(),
    setBlacklist: (blacklist) => globalStorage.setBlacklist(blacklist),
    isBlacklisted: (url, companyName) => 
        globalStorage.isBlacklisted(url, companyName),
    addToBlacklist: (type, value) => globalStorage.addToBlacklist(type, value),
    removeFromBlacklist: (type, value) => globalStorage.removeFromBlacklist(type, value),
    
    getCustomRules: () => globalStorage.getCustomRules(),
    setCustomRules: (rules) => globalStorage.setCustomRules(rules),
    addCustomRule: (rule) => globalStorage.addCustomRule(rule),
    updateCustomRule: (ruleId, updates) => globalStorage.updateCustomRule(ruleId, updates),
    deleteCustomRule: (ruleId) => globalStorage.deleteCustomRule(ruleId),
    
    getPlatformConfigs: () => globalStorage.getPlatformConfigs(),
    setPlatformConfigs: (configs) => globalStorage.setPlatformConfigs(configs),
    getPlatformConfig: (platform) => globalStorage.getPlatformConfig(platform),
    setPlatformConfig: (platform, config) => globalStorage.setPlatformConfig(platform, config),
    
    resetAll: () => globalStorage.resetAll()
};

export default StorageWrapper;
