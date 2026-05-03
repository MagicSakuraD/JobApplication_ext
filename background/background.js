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

class SimpleLogger {
    constructor(options = {}) {
        this.config = {
            minLevel: LogLevel.INFO,
            maxLogs: 1000,
            enableConsole: true,
            enableStorage: true,
            storageKey: 'jobapp_logs',
            ...options
        };
        this.logs = [];
        this._initialized = false;
    }

    async init() {
        if (this._initialized) return;
        
        try {
            if (this.config.enableStorage && chrome.storage) {
                const result = await chrome.storage.local.get(this.config.storageKey);
                if (result[this.config.storageKey]) {
                    this.logs = result[this.config.storageKey];
                }
            }
        } catch (error) {
            console.warn('[Logger] Failed to load logs:', error);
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
            message
        };
    }

    async _addLog(logEntry) {
        if (this.config.enableConsole) {
            const prefix = `[${logEntry.level}] ${logEntry.timestamp}`;
            switch (logEntry.levelCode) {
                case LogLevel.DEBUG: console.log(prefix, logEntry.message); break;
                case LogLevel.INFO: console.info(prefix, logEntry.message); break;
                case LogLevel.WARN: console.warn(prefix, logEntry.message); break;
                case LogLevel.ERROR: console.error(prefix, logEntry.message); break;
                default: console.log(prefix, logEntry.message);
            }
        }
        
        if (this._initialized) {
            this.logs.push(logEntry);
            if (this.logs.length > this.config.maxLogs) {
                this.logs = this.logs.slice(-this.config.maxLogs);
            }
            await this._saveToStorage();
        }
    }

    async _saveToStorage() {
        if (!this.config.enableStorage || !chrome.storage) return;
        
        try {
            await chrome.storage.local.set({
                [this.config.storageKey]: this.logs
            });
        } catch (error) {
            console.warn('[Logger] Failed to save logs:', error);
        }
    }

    async debug(...args) {
        if (this.config.minLevel > LogLevel.DEBUG) return;
        await this._addLog(this._formatLog(LogLevel.DEBUG, ...args));
    }

    async info(...args) {
        if (this.config.minLevel > LogLevel.INFO) return;
        await this._addLog(this._formatLog(LogLevel.INFO, ...args));
    }

    async warn(...args) {
        if (this.config.minLevel > LogLevel.WARN) return;
        await this._addLog(this._formatLog(LogLevel.WARN, ...args));
    }

    async error(...args) {
        if (this.config.minLevel > LogLevel.ERROR) return;
        await this._addLog(this._formatLog(LogLevel.ERROR, ...args));
    }

    getLogs(filter = {}) {
        let result = [...this.logs];
        
        if (filter.level) {
            result = result.filter(l => l.level === filter.level);
        }
        
        if (filter.since) {
            result = result.filter(l => l.timestamp >= filter.since);
        }
        
        if (filter.limit) {
            result = result.slice(-filter.limit);
        }
        
        return result;
    }

    async clear() {
        this.logs = [];
        await this._saveToStorage();
    }
}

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

const MessageActions = {
    PING: 'ping',
    GET_STATUS: 'getStatus',
    GET_PLATFORM: 'getPlatform',
    EXECUTE_APPLY: 'executeApply',
    CANCEL_APPLY: 'cancelApply',
    GET_HISTORY: 'getHistory',
    GET_STATISTICS: 'getStatistics',
    FIND_APPLY_BUTTON: 'findApplyButton',
    GET_LOGS: 'getLogs',
    CLEAR_LOGS: 'clearLogs',
    
    GET_SETTINGS: 'getSettings',
    SET_SETTINGS: 'setSettings',
    GET_BLACKLIST: 'getBlacklist',
    ADD_TO_BLACKLIST: 'addToBlacklist',
    REMOVE_FROM_BLACKLIST: 'removeFromBlacklist',
    GET_CUSTOM_RULES: 'getCustomRules',
    ADD_CUSTOM_RULE: 'addCustomRule',
    UPDATE_CUSTOM_RULE: 'updateCustomRule',
    DELETE_CUSTOM_RULE: 'deleteCustomRule',
    RESET_ALL: 'resetAll',
    GET_ALL_STATISTICS: 'getAllStatistics',
    GET_ALL_HISTORY: 'getAllHistory',
    CLEAR_HISTORY: 'clearHistory',
    STATUS_CHANGE: 'statusChange',
    APPLY_COMPLETE: 'applyComplete',
    SCROLL: 'scroll',
    SET_COUNT: 'setCount',
    SEND_JOB_TITLES: 'sendJobTitles',
    NOTIFY: 'notify'
};

const ApplyStatus = {
    IDLE: 'idle',
    INITIALIZING: 'initializing',
    DETECTING_PLATFORM: 'detecting_platform',
    FINDING_BUTTON: 'finding_button',
    CLICKING_BUTTON: 'clicking_button',
    WAITING_POPUP: 'waiting_popup',
    CONFIRMING_APPLY: 'confirming_apply',
    CHECKING_RESULT: 'checking_result',
    SUCCESS: 'success',
    FAILED: 'failed',
    CANCELLED: 'cancelled',
    SKIPPED: 'skipped'
};

class BackgroundManager {
    constructor() {
        this.logger = new SimpleLogger({ minLevel: LogLevel.INFO });
        this._state = {
            currentStatus: ApplyStatus.IDLE,
            activeTabId: null,
            applyCount: 0,
            maxApplyCount: 10,
            isApplying: false,
            jobTitles: [],
            lastError: null
        };
        this._initialized = false;
    }

    async init() {
        if (this._initialized) return;
        
        await this.logger.init();
        await this._initStorage();
        
        this._setupMessageListeners();
        this._setupCommandListeners();
        this._setupTabListeners();
        
        this._initialized = true;
        this.logger.info('快投简历 Background Service Worker 已初始化');
    }

    async _initStorage() {
        try {
            const settings = await this.getSettings();
            const logLevel = LogLevel[settings.logLevel] || LogLevel.INFO;
            this.logger.config.minLevel = logLevel;
        } catch (error) {
            this.logger.error('初始化存储失败:', error);
        }
    }

    _setupMessageListeners() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this.logger.debug(`收到消息: ${message.action}`, { from: sender.tab?.id });
            
            this._handleMessage(message, sender)
                .then(response => {
                    sendResponse(response);
                })
                .catch(error => {
                    this.logger.error('消息处理失败:', error);
                    sendResponse({ success: false, error: error.message });
                });
            
            return true;
        });
    }

    _setupCommandListeners() {
        chrome.commands.onCommand.addListener(async (command) => {
            this.logger.info(`收到快捷键命令: ${command}`);
            
            try {
                switch (command) {
                    case 'start_auto_apply':
                        await this._startAutoApply();
                        break;
                    case 'stop_auto_apply':
                        await this._stopAutoApply();
                        break;
                }
            } catch (error) {
                this.logger.error(`命令执行失败: ${command}`, error);
            }
        });
    }

    _setupTabListeners() {
        chrome.tabs.onRemoved.addListener((tabId) => {
            if (this._state.activeTabId === tabId) {
                this._state.isApplying = false;
                this._state.currentStatus = ApplyStatus.IDLE;
                this.logger.info('活动标签页已关闭，停止投递');
            }
        });

        chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
            if (changeInfo.status === 'complete' && this._state.activeTabId === tabId) {
                this.logger.debug('活动标签页加载完成');
            }
        });
    }

    async _handleMessage(message, sender) {
        const { action, ...data } = message;
        
        switch (action) {
            case MessageActions.PING:
                return { success: true, data: { timestamp: Date.now() } };
            
            case MessageActions.GET_STATUS:
                return { 
                    success: true, 
                    data: {
                        status: this._state.currentStatus,
                        isApplying: this._state.isApplying,
                        applyCount: this._state.applyCount,
                        maxApplyCount: this._state.maxApplyCount,
                        lastError: this._state.lastError
                    }
                };
            
            case MessageActions.GET_SETTINGS:
                return { success: true, data: await this.getSettings() };
            
            case MessageActions.SET_SETTINGS:
                return { success: true, data: await this.setSettings(data.settings) };
            
            case MessageActions.GET_STATISTICS:
                return { success: true, data: await this.getStatistics() };
            
            case MessageActions.GET_ALL_STATISTICS:
                return { success: true, data: await this.getStatistics() };
            
            case MessageActions.GET_HISTORY:
                return { success: true, data: await this.getHistory() };
            
            case MessageActions.GET_ALL_HISTORY:
                return { success: true, data: await this.getHistory() };
            
            case MessageActions.CLEAR_HISTORY:
                return { success: true, data: await this.clearHistory() };
            
            case MessageActions.GET_LOGS:
                return { success: true, data: this.logger.getLogs(data.filter || {}) };
            
            case MessageActions.CLEAR_LOGS:
                await this.logger.clear();
                return { success: true, data: { cleared: true } };
            
            case MessageActions.GET_BLACKLIST:
                return { success: true, data: await this.getBlacklist() };
            
            case MessageActions.ADD_TO_BLACKLIST:
                return { 
                    success: true, 
                    data: await this.addToBlacklist(data.type, data.value) 
                };
            
            case MessageActions.REMOVE_FROM_BLACKLIST:
                return { 
                    success: true, 
                    data: await this.removeFromBlacklist(data.type, data.value) 
                };
            
            case MessageActions.GET_CUSTOM_RULES:
                return { success: true, data: await this.getCustomRules() };
            
            case MessageActions.ADD_CUSTOM_RULE:
                return { success: true, data: await this.addCustomRule(data.rule) };
            
            case MessageActions.UPDATE_CUSTOM_RULE:
                return { 
                    success: true, 
                    data: await this.updateCustomRule(data.ruleId, data.updates) 
                };
            
            case MessageActions.DELETE_CUSTOM_RULE:
                return { 
                    success: true, 
                    data: await this.deleteCustomRule(data.ruleId) 
                };
            
            case MessageActions.RESET_ALL:
                return { success: true, data: await this.resetAll() };
            
            case MessageActions.SET_COUNT:
                this._state.maxApplyCount = (Math.round((data.count_value / 100) * 24) + 1) * 10;
                return { success: true, data: { maxApplyCount: this._state.maxApplyCount } };
            
            case MessageActions.SCROLL:
                return this._handleScrollAction(sender, data.tabId);
            
            case MessageActions.SEND_JOB_TITLES:
                this._state.jobTitles = data.jobTitles || [];
                this._state.currentJobCount = data.numJobs || 0;
                return { success: true };
            
            case MessageActions.STATUS_CHANGE:
                return this._handleStatusChange(data.data, sender);
            
            case MessageActions.APPLY_COMPLETE:
                return this._handleApplyComplete(data.data, sender);
            
            case MessageActions.CANCEL_APPLY:
                await this._stopAutoApply();
                return { success: true };
            
            case MessageActions.NOTIFY:
                await this._showNotification(data.title, data.message, data.type);
                return { success: true };
            
            default:
                if (sender.tab) {
                    return this._forwardToContentScript(sender.tab.id, message);
                }
                return { success: false, error: `未知的消息类型: ${action}` };
        }
    }

    async _handleScrollAction(sender, tabId) {
        const actualTabId = tabId || (sender.tab ? sender.tab.id : null);
        
        if (!actualTabId) {
            return { success: false, error: '无法获取标签页ID' };
        }

        this.logger.info(`开始投递检测，目标标签页: ${actualTabId}`);

        const pingResult = await this._forwardToContentScript(actualTabId, {
            action: MessageActions.PING
        });

        if (!pingResult.success) {
            this.logger.warn('Content Script 未响应，可能需要刷新页面');
            return { 
                success: false, 
                error: '请刷新页面后重试',
                needRefresh: true
            };
        }

        this.logger.info('Content Script 响应正常，检测平台...');

        const platformResult = await this._forwardToContentScript(actualTabId, {
            action: MessageActions.GET_PLATFORM
        });

        if (!platformResult.success || !platformResult.data?.isSupported) {
            return { 
                success: false, 
                error: '当前页面不支持自动投递',
                platform: platformResult.data
            };
        }

        this._state.activeTabId = actualTabId;
        this._state.isApplying = true;
        this._state.applyCount = 0;
        this._state.currentStatus = ApplyStatus.INITIALIZING;

        this.logger.info(`开始投递，目标数量: ${this._state.maxApplyCount}，平台: ${platformResult.data.platformName}`);
        await this._showNotification(
            '快投简历',
            `开始投递，目标数量: ${this._state.maxApplyCount}`,
            'info'
        );

        const applyResult = await this._forwardToContentScript(actualTabId, {
            action: MessageActions.EXECUTE_APPLY
        });

        if (applyResult.success) {
            this.logger.info('投递流程已启动');
            return { 
                success: true, 
                data: { 
                    maxApplyCount: this._state.maxApplyCount,
                    platform: platformResult.data
                }
            };
        } else {
            this._state.isApplying = false;
            this._state.currentStatus = ApplyStatus.IDLE;
            return { 
                success: false, 
                error: applyResult.error || '启动投递失败'
            };
        }
    }

    async _handleStatusChange(data, sender) {
        this._state.currentStatus = data.newStatus;
        this.logger.debug(`状态变化: ${data.oldStatus} -> ${data.newStatus}`);
        
        this._broadcastToPopup({
            action: MessageActions.STATUS_CHANGE,
            data: {
                ...data,
                applyCount: this._state.applyCount,
                maxApplyCount: this._state.maxApplyCount
            }
        });

        return { success: true };
    }

    async _handleApplyComplete(data, sender) {
        this._state.applyCount++;
        
        const platform = data.platform || 'unknown';
        const success = data.success;
        
        await this._updateStatistics(platform, success);
        await this._addHistoryItem({
            ...data,
            timestamp: new Date().toISOString()
        });

        this.logger.info(`投递 ${success ? '成功' : '失败'}，累计: ${this._state.applyCount}/${this._state.maxApplyCount}`);

        this._broadcastToPopup({
            action: MessageActions.APPLY_COMPLETE,
            data: {
                ...data,
                applyCount: this._state.applyCount,
                maxApplyCount: this._state.maxApplyCount
            }
        });

        if (success) {
            await this._showNotification(
                '投递成功',
                `已投递 ${this._state.applyCount}/${this._state.maxApplyCount} 份简历`,
                'success'
            );
        }

        if (this._state.applyCount >= this._state.maxApplyCount) {
            this._state.isApplying = false;
            this._state.currentStatus = ApplyStatus.SUCCESS;
            
            this.logger.info(`完成投递，共投递 ${this._state.applyCount} 份`);
            await this._showNotification(
                '投递完成',
                `已完成 ${this._state.applyCount} 份简历投递`,
                'success'
            );
        }

        return { success: true };
    }

    async _forwardToContentScript(tabId, message) {
        try {
            const response = await chrome.tabs.sendMessage(tabId, message);
            return response || { success: true };
        } catch (error) {
            this.logger.error(`转发消息到 Content Script 失败:`, error);
            return { success: false, error: error.message };
        }
    }

    _broadcastToPopup(message) {
        chrome.runtime.sendMessage(message).catch(() => {
        });
    }

    async _showNotification(title, message, type = 'info') {
        try {
            const settings = await this.getSettings();
            if (!settings.enableNotifications) return;

            const iconUrl = chrome.runtime.getURL('images/Icon48.png');
            
            await chrome.notifications.create({
                type: 'basic',
                iconUrl: iconUrl,
                title: title,
                message: message,
                priority: type === 'error' ? 2 : 0
            });
        } catch (error) {
            this.logger.warn('通知创建失败:', error);
        }
    }

    async _startAutoApply() {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab) return;

        await this._forwardToContentScript(activeTab.id, { action: 'scroll' });
    }

    async _stopAutoApply() {
        if (!this._state.activeTabId) return;

        await this._forwardToContentScript(this._state.activeTabId, { 
            action: MessageActions.CANCEL_APPLY 
        });

        this._state.isApplying = false;
        this._state.currentStatus = ApplyStatus.CANCELLED;

        this.logger.info('投递已取消');
        await this._showNotification('投递已取消', `已投递 ${this._state.applyCount} 份`, 'info');
    }

    async _updateStatistics(platform, success) {
        const stats = await this.getStatistics();
        const today = new Date().toISOString().split('T')[0];
        
        stats.totalApplications++;
        if (success) {
            stats.successfulApplications++;
        } else {
            stats.failedApplications++;
        }
        
        if (!stats.byPlatform[platform]) {
            stats.byPlatform[platform] = { total: 0, successful: 0, failed: 0 };
        }
        stats.byPlatform[platform].total++;
        if (success) {
            stats.byPlatform[platform].successful++;
        } else {
            stats.byPlatform[platform].failed++;
        }
        
        if (!stats.byDate[today]) {
            stats.byDate[today] = { total: 0, successful: 0, failed: 0 };
        }
        stats.byDate[today].total++;
        if (success) {
            stats.byDate[today].successful++;
        } else {
            stats.byDate[today].failed++;
        }
        
        stats.lastApplicationAt = new Date().toISOString();
        if (!stats.firstApplicationAt) {
            stats.firstApplicationAt = stats.lastApplicationAt;
        }
        
        await this.setStatistics(stats);
    }

    async _addHistoryItem(item) {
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
        
        await this.setHistory(history);
    }

    async getSettings() {
        try {
            const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
            return this._mergeDefaults(result[STORAGE_KEYS.SETTINGS], DEFAULT_SETTINGS);
        } catch (error) {
            this.logger.error('获取设置失败:', error);
            return { ...DEFAULT_SETTINGS };
        }
    }

    async setSettings(settings) {
        try {
            const currentSettings = await this.getSettings();
            const updatedSettings = { ...currentSettings, ...settings };
            await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: updatedSettings });
            return updatedSettings;
        } catch (error) {
            this.logger.error('保存设置失败:', error);
            throw error;
        }
    }

    async getStatistics() {
        try {
            const result = await chrome.storage.local.get(STORAGE_KEYS.STATISTICS);
            return result[STORAGE_KEYS.STATISTICS] || { ...DEFAULT_STATISTICS };
        } catch (error) {
            this.logger.error('获取统计失败:', error);
            return { ...DEFAULT_STATISTICS };
        }
    }

    async setStatistics(stats) {
        try {
            await chrome.storage.local.set({ [STORAGE_KEYS.STATISTICS]: stats });
            return stats;
        } catch (error) {
            this.logger.error('保存统计失败:', error);
            throw error;
        }
    }

    async getHistory() {
        try {
            const result = await chrome.storage.local.get(STORAGE_KEYS.HISTORY);
            return result[STORAGE_KEYS.HISTORY] || { ...DEFAULT_HISTORY };
        } catch (error) {
            this.logger.error('获取历史失败:', error);
            return { ...DEFAULT_HISTORY };
        }
    }

    async setHistory(history) {
        try {
            await chrome.storage.local.set({ [STORAGE_KEYS.HISTORY]: history });
            return history;
        } catch (error) {
            this.logger.error('保存历史失败:', error);
            throw error;
        }
    }

    async clearHistory() {
        try {
            await chrome.storage.local.set({ [STORAGE_KEYS.HISTORY]: { ...DEFAULT_HISTORY } });
            return { cleared: true };
        } catch (error) {
            this.logger.error('清除历史失败:', error);
            throw error;
        }
    }

    async getBlacklist() {
        try {
            const result = await chrome.storage.local.get(STORAGE_KEYS.BLACKLIST);
            return result[STORAGE_KEYS.BLACKLIST] || { ...DEFAULT_BLACKLIST };
        } catch (error) {
            this.logger.error('获取黑名单失败:', error);
            return { ...DEFAULT_BLACKLIST };
        }
    }

    async setBlacklist(blacklist) {
        try {
            await chrome.storage.local.set({ [STORAGE_KEYS.BLACKLIST]: blacklist });
            return blacklist;
        } catch (error) {
            this.logger.error('保存黑名单失败:', error);
            throw error;
        }
    }

    async addToBlacklist(type, value) {
        const blacklist = await this.getBlacklist();
        
        if (!blacklist[type]) {
            blacklist[type] = [];
        }
        
        if (!blacklist[type].includes(value)) {
            blacklist[type].push(value);
            await this.setBlacklist(blacklist);
            this.logger.info(`添加到黑名单: ${type} - ${value}`);
            return { added: true };
        }
        
        return { added: false, reason: '已存在' };
    }

    async removeFromBlacklist(type, value) {
        const blacklist = await this.getBlacklist();
        
        if (blacklist[type] && blacklist[type].includes(value)) {
            blacklist[type] = blacklist[type].filter(v => v !== value);
            await this.setBlacklist(blacklist);
            this.logger.info(`从黑名单移除: ${type} - ${value}`);
            return { removed: true };
        }
        
        return { removed: false, reason: '不存在' };
    }

    async getCustomRules() {
        try {
            const result = await chrome.storage.local.get(STORAGE_KEYS.CUSTOM_RULES);
            return result[STORAGE_KEYS.CUSTOM_RULES] || { ...DEFAULT_CUSTOM_RULES };
        } catch (error) {
            this.logger.error('获取自定义规则失败:', error);
            return { ...DEFAULT_CUSTOM_RULES };
        }
    }

    async setCustomRules(rules) {
        try {
            await chrome.storage.local.set({ [STORAGE_KEYS.CUSTOM_RULES]: rules });
            return rules;
        } catch (error) {
            this.logger.error('保存自定义规则失败:', error);
            throw error;
        }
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
        await this.setCustomRules(customRules);
        this.logger.info('添加自定义规则:', ruleWithId);
        
        return ruleWithId;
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
            await this.setCustomRules(customRules);
            this.logger.info(`更新自定义规则: ${ruleId}`);
            return { updated: true };
        }
        
        return { updated: false, reason: '规则不存在' };
    }

    async deleteCustomRule(ruleId) {
        const customRules = await this.getCustomRules();
        customRules.rules = customRules.rules.filter(r => r.id !== ruleId);
        await this.setCustomRules(customRules);
        this.logger.info(`删除自定义规则: ${ruleId}`);
        return { deleted: true };
    }

    async resetAll() {
        try {
            await chrome.storage.local.set({
                [STORAGE_KEYS.SETTINGS]: { ...DEFAULT_SETTINGS },
                [STORAGE_KEYS.STATISTICS]: { ...DEFAULT_STATISTICS },
                [STORAGE_KEYS.HISTORY]: { ...DEFAULT_HISTORY },
                [STORAGE_KEYS.BLACKLIST]: { ...DEFAULT_BLACKLIST },
                [STORAGE_KEYS.CUSTOM_RULES]: { ...DEFAULT_CUSTOM_RULES },
                [STORAGE_KEYS.PLATFORM_CONFIGS]: {}
            });
            
            this._state = {
                currentStatus: ApplyStatus.IDLE,
                activeTabId: null,
                applyCount: 0,
                maxApplyCount: 10,
                isApplying: false,
                jobTitles: [],
                lastError: null
            };
            
            this.logger.info('所有数据已重置');
            await this._showNotification('数据已重置', '所有设置和数据已恢复默认值', 'info');
            
            return { reset: true };
        } catch (error) {
            this.logger.error('重置数据失败:', error);
            throw error;
        }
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

const backgroundManager = new BackgroundManager();

backgroundManager.init().then(() => {
    console.log('快投简历 Background Service Worker 启动完成');
});
