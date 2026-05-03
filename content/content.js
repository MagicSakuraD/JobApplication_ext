const LogLevel = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3
};

const WaitStatus = {
    PENDING: 'pending',
    WAITING: 'waiting',
    FOUND: 'found',
    TIMEOUT: 'timeout',
    CANCELLED: 'cancelled'
};

const PlatformType = {
    ZHIPIN: 'zhipin',
    ZHAOPIN: 'zhaopin',
    JOB51: 'job51',
    LAGOU: 'lagou',
    LIEPIN: 'liepin',
    UNKNOWN: 'unknown'
};

const PageType = {
    JOB_LIST: 'job_list',
    JOB_DETAIL: 'job_detail',
    COMPANY_DETAIL: 'company_detail',
    SEARCH_RESULT: 'search_result',
    OTHER: 'other'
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

class SimpleLogger {
    constructor() {
        this.logs = [];
        this.maxLogs = 500;
        this.minLevel = LogLevel.INFO;
    }

    _log(level, message, ...args) {
        if (level < this.minLevel) return;
        
        const timestamp = new Date().toISOString();
        const levelNames = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
        const levelName = levelNames[level] || 'UNKNOWN';
        
        const logEntry = {
            timestamp,
            level: levelName,
            levelCode: level,
            message,
            args: args.length > 0 ? args : undefined
        };
        
        this.logs.push(logEntry);
        if (this.logs.length > this.maxLogs) {
            this.logs = this.logs.slice(-this.maxLogs);
        }
        
        const consoleMethod = level === LogLevel.DEBUG ? 'log' : 
                              level === LogLevel.INFO ? 'info' : 
                              level === LogLevel.WARN ? 'warn' : 'error';
        
        console[consoleMethod](`[JobApp][${levelName}] ${timestamp}`, message, ...args);
    }

    debug(message, ...args) {
        this._log(LogLevel.DEBUG, message, ...args);
    }

    info(message, ...args) {
        this._log(LogLevel.INFO, message, ...args);
    }

    warn(message, ...args) {
        this._log(LogLevel.WARN, message, ...args);
    }

    error(message, ...args) {
        this._log(LogLevel.ERROR, message, ...args);
    }

    getLogs() {
        return [...this.logs];
    }

    clearLogs() {
        this.logs = [];
    }
}

class SimpleWaiter {
    constructor(logger = null) {
        this.logger = logger;
        this._cancelled = false;
    }

    cancel() {
        this._cancelled = true;
    }

    reset() {
        this._cancelled = false;
    }

    _log(level, message, ...args) {
        if (this.logger && this.logger[level]) {
            this.logger[level](`[Waiter] ${message}`, ...args);
        }
    }

    async waitForElement(selector, options = {}) {
        const {
            timeout = 10000,
            interval = 100,
            visible = true,
            enabled = true
        } = options;

        const startTime = Date.now();
        
        while (Date.now() - startTime < timeout) {
            if (this._cancelled) {
                this._log('info', `等待已取消: ${selector}`);
                return { status: WaitStatus.CANCELLED, element: null };
            }

            const element = this._findElement(selector, { visible, enabled });
            if (element) {
                this._log('debug', `元素已找到: ${selector}`);
                return { status: WaitStatus.FOUND, element };
            }

            await this._delay(interval);
        }

        this._log('warn', `等待元素超时: ${selector}`);
        return { status: WaitStatus.TIMEOUT, element: null };
    }

    async waitForElements(selector, options = {}) {
        const {
            timeout = 10000,
            interval = 100,
            visible = true
        } = options;

        const startTime = Date.now();
        
        while (Date.now() - startTime < timeout) {
            if (this._cancelled) {
                return { status: WaitStatus.CANCELLED, elements: [] };
            }

            const elements = this._findElements(selector, { visible });
            if (elements && elements.length > 0) {
                this._log('debug', `找到 ${elements.length} 个元素: ${selector}`);
                return { status: WaitStatus.FOUND, elements };
            }

            await this._delay(interval);
        }

        this._log('warn', `等待多个元素超时: ${selector}`);
        return { status: WaitStatus.TIMEOUT, elements: [] };
    }

    async waitForElementClickable(selector, options = {}) {
        const {
            timeout = 10000,
            interval = 100
        } = options;

        const startTime = Date.now();
        
        while (Date.now() - startTime < timeout) {
            if (this._cancelled) {
                return { status: WaitStatus.CANCELLED, element: null };
            }

            const result = await this.waitForElement(selector, {
                timeout: Math.min(2000, timeout - (Date.now() - startTime)),
                interval,
                visible: true
            });

            if (result.status === WaitStatus.FOUND && result.element) {
                if (this._isClickable(result.element)) {
                    this._log('debug', `元素已可点击: ${selector}`);
                    return { status: WaitStatus.FOUND, element: result.element };
                }
            }

            if (result.status === WaitStatus.CANCELLED) {
                return result;
            }

            await this._delay(interval);
        }

        this._log('warn', `等待元素可点击超时: ${selector}`);
        return { status: WaitStatus.TIMEOUT, element: null };
    }

    async waitForPopup(selectors, options = {}) {
        const {
            timeout = 5000,
            interval = 200
        } = options;

        const startTime = Date.now();
        
        while (Date.now() - startTime < timeout) {
            if (this._cancelled) {
                return { status: WaitStatus.CANCELLED, popup: null };
            }

            for (const selector of selectors) {
                const result = await this.waitForElement(selector, {
                    timeout: Math.min(500, timeout - (Date.now() - startTime)),
                    interval: 50,
                    visible: true
                });

                if (result.status === WaitStatus.FOUND && result.element) {
                    this._log('debug', `弹窗已出现: ${selector}`);
                    return { 
                        status: WaitStatus.FOUND, 
                        popup: result.element, 
                        selector 
                    };
                }

                if (result.status === WaitStatus.CANCELLED) {
                    return { status: WaitStatus.CANCELLED, popup: null };
                }
            }

            await this._delay(interval);
        }

        this._log('warn', `等待弹窗超时`);
        return { status: WaitStatus.TIMEOUT, popup: null };
    }

    async waitForCondition(condition, options = {}) {
        const {
            timeout = 10000,
            interval = 100
        } = options;

        const startTime = Date.now();
        
        while (Date.now() - startTime < timeout) {
            if (this._cancelled) {
                return { status: WaitStatus.CANCELLED, result: null };
            }

            try {
                const result = await condition();
                if (result) {
                    this._log('debug', `条件已满足`);
                    return { status: WaitStatus.FOUND, result };
                }
            } catch (error) {
                this._log('debug', `条件检查出错:`, error);
            }

            await this._delay(interval);
        }

        this._log('warn', `等待条件满足超时`);
        return { status: WaitStatus.TIMEOUT, result: null };
    }

    async retry(operation, options = {}) {
        const {
            maxRetries = 3,
            retryDelay = 1000,
            onRetry = null
        } = options;

        let lastError = null;
        
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                this._log('debug', `执行操作尝试 ${attempt + 1}/${maxRetries + 1}`);
                const result = await operation(attempt);
                this._log('debug', `操作成功，尝试次数: ${attempt + 1}`);
                return { success: true, result, attempt };
            } catch (error) {
                lastError = error;
                this._log('warn', `操作失败，尝试 ${attempt + 1}/${maxRetries + 1}:`, error);

                if (attempt < maxRetries) {
                    if (onRetry) {
                        onRetry(attempt, error);
                    }
                    
                    const delay = retryDelay * (attempt + 1);
                    this._log('debug', `等待 ${delay}ms 后重试...`);
                    await this._delay(delay);
                }
            }
        }

        this._log('error', `操作最终失败，已重试 ${maxRetries} 次:`, lastError);
        return { success: false, error: lastError, maxRetries };
    }

    _findElement(selector, options = {}) {
        const { visible = true, enabled = true } = options;
        
        try {
            if (typeof selector === 'function') {
                return selector();
            }

            let element = null;
            
            if (visible) {
                const elements = document.querySelectorAll(selector);
                for (const el of elements) {
                    if (this._isVisible(el)) {
                        element = el;
                        break;
                    }
                }
            } else {
                element = document.querySelector(selector);
            }

            return element;
        } catch (error) {
            this._log('debug', `选择器无效: ${selector}`, error);
            return null;
        }
    }

    _findElements(selector, options = {}) {
        const { visible = true } = options;
        
        try {
            if (typeof selector === 'function') {
                const result = selector();
                return Array.isArray(result) ? result : [result];
            }

            let elements = Array.from(document.querySelectorAll(selector));
            
            if (visible) {
                elements = elements.filter(el => this._isVisible(el));
            }

            return elements;
        } catch (error) {
            this._log('debug', `选择器无效: ${selector}`, error);
            return [];
        }
    }

    _isVisible(element) {
        if (!element) return false;
        
        const style = window.getComputedStyle(element);
        
        if (style.display === 'none') return false;
        if (style.visibility === 'hidden') return false;
        if (style.opacity === '0') return false;
        
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        
        return true;
    }

    _isClickable(element) {
        if (!this._isVisible(element)) return false;
        
        const style = window.getComputedStyle(element);
        
        if (style.pointerEvents === 'none') return false;
        
        if (element.disabled) return false;
        
        return true;
    }

    _delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

const PLATFORM_CONFIGS = {
    [PlatformType.ZHIPIN]: {
        name: 'BOSS直聘',
        domainPatterns: ['zhipin.com', 'www.zhipin.com', 'm.zhipin.com'],
        
        selectors: {
            applyButton: [
                '.btn-start-chat',
                '[class*="btn-start"]',
                '[class*="chat-btn"]',
                '.resume-btn',
                '[class*="apply-btn"]'
            ],
            popup: {
                modal: [
                    '.dialog-wrapper',
                    '.modal-wrapper',
                    '[class*="popup"]',
                    '[class*="modal"]',
                    '[class*="dialog"]'
                ],
                confirm: [
                    '.dialog-footer .btn-primary',
                    '.modal-footer .btn-primary',
                    '[class*="confirm-btn"]',
                    '[class*="sure-btn"]'
                ],
                close: [
                    '.dialog-close',
                    '.modal-close',
                    '[class*="close-btn"]',
                    '.icon-close'
                ]
            },
            jobCards: [
                '.job-card-wrapper',
                '.job-card-body',
                '.job-list-item',
                '[class*="job-card"]'
            ]
        },
        
        textPatterns: {
            applyButtons: ['立即沟通', '沟通', '投简历', '投递', '申请职位', '立即申请', '一键投递', '聊一聊'],
            successMessages: ['投递成功', '申请成功', '已发送', '沟通成功', '已投递'],
            errorMessages: ['投递失败', '申请失败', '请先完善简历', '请登录', '验证码']
        },
        
        delays: {
            afterClick: 1000,
            popupWait: 3000,
            resultCheck: 2000
        }
    },
    
    [PlatformType.ZHAOPIN]: {
        name: '智联招聘',
        domainPatterns: ['zhaopin.com', 'www.zhaopin.com', 'm.zhaopin.com', 'xiaoyuan.zhaopin.com'],
        
        selectors: {
            applyButton: [
                '.btn-apply',
                '[class*="apply-btn"]',
                '[class*="投递"]',
                '.resume-apply-btn',
                '#applyJobBtn'
            ],
            popup: {
                modal: ['.popup-box', '.pop-box', '[class*="popup"]', '[class*="modal"]'],
                confirm: ['.pop-sure', '[class*="sure-btn"]', '[class*="confirm-btn"]'],
                close: ['.pop-close', '[class*="close-btn"]']
            },
            jobCards: ['.job-item', '.joblist-box__item', '[class*="job-item"]']
        },
        
        textPatterns: {
            applyButtons: ['立即投递', '投递', '申请职位', '一键投递', '投简历'],
            successMessages: ['投递成功', '申请成功', '已投递', '投递完成'],
            errorMessages: ['投递失败', '请完善简历', '请先登录']
        },
        
        delays: {
            afterClick: 1500,
            popupWait: 3500,
            resultCheck: 2500
        }
    },
    
    [PlatformType.JOB51]: {
        name: '前程无忧',
        domainPatterns: ['51job.com', 'www.51job.com', 'm.51job.com', 'jobs.51job.com'],
        
        selectors: {
            applyButton: [
                '.p_but',
                '.btn_apply',
                '[class*="apply"]',
                '[onclick*="apply"]'
            ],
            popup: {
                modal: ['.div_apply', '[class*="popup"]', '[class*="modal"]'],
                confirm: ['.sure', '[class*="confirm"]', '[class*="sure"]'],
                close: ['.close', '[class*="close-btn"]']
            },
            jobCards: ['.e', '.j_joblist div', '.joblist-item']
        },
        
        textPatterns: {
            applyButtons: ['申请职位', '立即申请', '投递', '一键投递', '投简历'],
            successMessages: ['申请成功', '投递成功', '已申请'],
            errorMessages: ['申请失败', '请完善简历', '请先登录']
        },
        
        delays: {
            afterClick: 1500,
            popupWait: 4000,
            resultCheck: 2500
        }
    },
    
    [PlatformType.LAGOU]: {
        name: '拉勾网',
        domainPatterns: ['lagou.com', 'www.lagou.com', 'm.lagou.com'],
        
        selectors: {
            applyButton: [
                '.s_position',
                '[class*="apply"]',
                '[class*="投递"]',
                '.btn-apply'
            ],
            popup: {
                modal: ['.body-container', '[class*="dialog"]', '[class*="modal"]'],
                confirm: ['.dialog-footer .btn-primary', '[class*="confirm-btn"]'],
                close: ['.icon-close', '[class*="close-btn"]']
            },
            jobCards: ['.con_list_item', '.list_item_top', '.position_item']
        },
        
        textPatterns: {
            applyButtons: ['投递简历', '立即投递', '申请', '投简历'],
            successMessages: ['投递成功', '申请成功', '已投递'],
            errorMessages: ['投递失败', '请完善简历', '请登录']
        },
        
        delays: {
            afterClick: 1200,
            popupWait: 3500,
            resultCheck: 2000
        }
    },
    
    [PlatformType.LIEPIN]: {
        name: '猎聘网',
        domainPatterns: ['liepin.com', 'www.liepin.com', 'm.liepin.com'],
        
        selectors: {
            applyButton: [
                '.btn-apply',
                '[class*="apply-btn"]',
                '[class*="投递"]',
                '.resume-apply'
            ],
            popup: {
                modal: ['.modal', '[class*="modal"]', '[class*="dialog"]'],
                confirm: ['.modal-footer .btn-primary', '[class*="confirm-btn"]'],
                close: ['.modal-close', '[class*="close-btn"]']
            },
            jobCards: ['.job-card-pc', '.job-card-item', '.job-item']
        },
        
        textPatterns: {
            applyButtons: ['立即投递', '投递简历', '申请职位', '一键投递'],
            successMessages: ['投递成功', '申请成功', '已投递'],
            errorMessages: ['投递失败', '请完善简历', '请登录']
        },
        
        delays: {
            afterClick: 1200,
            popupWait: 3500,
            resultCheck: 2000
        }
    }
};

class PlatformDetector {
    detectPlatform(url) {
        if (!url) return PlatformType.UNKNOWN;
        
        try {
            const urlObj = new URL(url);
            const hostname = urlObj.hostname;
            
            for (const [platformId, config] of Object.entries(PLATFORM_CONFIGS)) {
                for (const pattern of config.domainPatterns) {
                    if (hostname.includes(pattern) || pattern.includes(hostname)) {
                        return platformId;
                    }
                }
            }
            
            return PlatformType.UNKNOWN;
        } catch (e) {
            return PlatformType.UNKNOWN;
        }
    }

    getPlatformConfig(platformId) {
        return PLATFORM_CONFIGS[platformId] || null;
    }

    getPlatformName(platformId) {
        return PLATFORM_CONFIGS[platformId]?.name || '未知平台';
    }

    matchButtonText(platformId, buttonText) {
        if (!buttonText) return null;
        
        const config = this.getPlatformConfig(platformId);
        if (!config) return null;
        
        const text = buttonText.trim().toLowerCase();
        
        for (const pattern of config.textPatterns.applyButtons) {
            if (text.includes(pattern.toLowerCase())) {
                return { type: 'apply', match: pattern };
            }
        }
        
        return null;
    }

    isSuccessMessage(platformId, message) {
        if (!message) return false;
        
        const config = this.getPlatformConfig(platformId);
        if (!config) return false;
        
        const msg = message.toLowerCase();
        return config.textPatterns.successMessages.some(pattern => 
            msg.includes(pattern.toLowerCase())
        );
    }

    isErrorMessage(platformId, message) {
        if (!message) return false;
        
        const config = this.getPlatformConfig(platformId);
        if (!config) return false;
        
        const msg = message.toLowerCase();
        return config.textPatterns.errorMessages.some(pattern => 
            msg.includes(pattern.toLowerCase())
        );
    }
}

class ApplyManager {
    constructor(logger, waiter, detector) {
        this.logger = logger;
        this.waiter = waiter;
        this.detector = detector;
        
        this._status = ApplyStatus.IDLE;
        this._currentJobInfo = null;
        this._applyHistory = [];
        this._listeners = new Map();
        this._platformId = null;
        this._platformConfig = null;
    }

    get status() {
        return this._status;
    }

    get currentJobInfo() {
        return this._currentJobInfo;
    }

    onStatusChange(listener) {
        if (!this._listeners.has('statusChange')) {
            this._listeners.set('statusChange', []);
        }
        this._listeners.get('statusChange').push(listener);
        
        return () => {
            const listeners = this._listeners.get('statusChange');
            if (listeners) {
                const index = listeners.indexOf(listener);
                if (index > -1) {
                    listeners.splice(index, 1);
                }
            }
        };
    }

    _notifyStatusChange(oldStatus, newStatus, data = {}) {
        const listeners = this._listeners.get('statusChange');
        if (listeners) {
            listeners.forEach(listener => {
                try {
                    listener({
                        oldStatus,
                        newStatus,
                        jobInfo: this._currentJobInfo,
                        ...data
                    });
                } catch (error) {
                    this.logger.error('状态监听器出错:', error);
                }
            });
        }
    }

    _updateStatus(newStatus, data = {}) {
        const oldStatus = this._status;
        this._status = newStatus;
        this.logger.info(`状态更新: ${oldStatus} -> ${newStatus}`, data);
        this._notifyStatusChange(oldStatus, newStatus, data);
    }

    init() {
        this._platformId = this.detector.detectPlatform(window.location.href);
        this._platformConfig = this.detector.getPlatformConfig(this._platformId);
        
        if (this._platformId !== PlatformType.UNKNOWN) {
            this.logger.info(`检测到平台: ${this._platformConfig.name} (${this._platformId})`);
        } else {
            this.logger.warn('未检测到已知的招聘平台');
        }
    }

    async findApplyButton() {
        this._updateStatus(ApplyStatus.FINDING_BUTTON);
        
        if (!this._platformConfig) {
            this.logger.warn('未配置平台规则，尝试通用查找');
            const result = await this._findApplyButtonGeneric();
            return result;
        }
        
        const selectors = this._platformConfig.selectors.applyButton;
        const textPatterns = this._platformConfig.textPatterns.applyButtons;
        
        this.logger.debug(`开始查找投递按钮，选择器数量: ${selectors.length}`);
        
        for (const selector of selectors) {
            const result = await this.waiter.waitForElementClickable(selector, {
                timeout: 5000,
                interval: 200
            });
            
            if (result.status === WaitStatus.FOUND && result.element) {
                const buttonText = this._getButtonText(result.element);
                const match = this.detector.matchButtonText(this._platformId, buttonText);
                
                if (match) {
                    this.logger.info(`找到投递按钮: ${selector}，文本: "${buttonText}"`);
                    return {
                        found: true,
                        element: result.element,
                        selector,
                        buttonText,
                        match
                    };
                }
                
                this.logger.debug(`按钮文本不匹配: "${buttonText}"，继续查找...`);
            }
        }
        
        this.logger.warn('未找到明确的投递按钮，尝试文本匹配查找...');
        const textMatchResult = await this._findButtonByText(textPatterns);
        if (textMatchResult.found) {
            return textMatchResult;
        }
        
        this._updateStatus(ApplyStatus.FAILED, { reason: '未找到投递按钮' });
        return { found: false, reason: '未找到投递按钮' };
    }

    async _findApplyButtonGeneric() {
        const genericSelectors = [
            'button[type="submit"]',
            'input[type="submit"]',
            '[class*="apply"]',
            '[class*="投递"]',
            '[class*="申请"]',
            'button'
        ];
        
        const genericTexts = ['投递', '申请', '立即', '沟通', '聊一聊'];
        
        for (const selector of genericSelectors) {
            const result = await this.waiter.waitForElementClickable(selector, {
                timeout: 3000,
                interval: 150
            });
            
            if (result.status === WaitStatus.FOUND && result.element) {
                const buttonText = this._getButtonText(result.element);
                for (const text of genericTexts) {
                    if (buttonText.includes(text)) {
                        this.logger.info(`通用查找找到按钮: "${buttonText}"`);
                        return {
                            found: true,
                            element: result.element,
                            selector,
                            buttonText,
                            match: { type: 'apply', match: text }
                        };
                    }
                }
            }
        }
        
        return { found: false, reason: '通用查找未找到合适按钮' };
    }

    async _findButtonByText(textPatterns) {
        const buttons = document.querySelectorAll('button, a, input[type="button"], input[type="submit"]');
        
        for (const button of buttons) {
            if (!this.waiter._isClickable(button)) continue;
            
            const buttonText = this._getButtonText(button);
            for (const pattern of textPatterns) {
                if (buttonText.includes(pattern)) {
                    this.logger.info(`通过文本匹配找到按钮: "${buttonText}"`);
                    return {
                        found: true,
                        element: button,
                        selector: 'text_match',
                        buttonText,
                        match: { type: 'apply', match: pattern }
                    };
                }
            }
        }
        
        return { found: false, reason: '文本匹配未找到' };
    }

    _getButtonText(element) {
        if (!element) return '';
        
        let text = '';
        
        if (element.value) {
            text = element.value;
        } else if (element.textContent) {
            text = element.textContent;
        } else if (element.innerText) {
            text = element.innerText;
        }
        
        const ariaLabel = element.getAttribute('aria-label');
        if (ariaLabel && !text.includes(ariaLabel)) {
            text += ' ' + ariaLabel;
        }
        
        return text.trim().replace(/\s+/g, ' ');
    }

    async clickApplyButton(element) {
        this._updateStatus(ApplyStatus.CLICKING_BUTTON);
        
        if (!element) {
            this._updateStatus(ApplyStatus.FAILED, { reason: '按钮元素为空' });
            return { success: false, reason: '按钮元素为空' };
        }
        
        try {
            this.logger.info('点击投递按钮...');
            
            const clickEvent = new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                view: window
            });
            
            const wasCancelled = !element.dispatchEvent(clickEvent);
            
            if (!wasCancelled && typeof element.click === 'function') {
                element.click();
            }
            
            const delays = this._platformConfig?.delays || { afterClick: 1000 };
            await this.waiter._delay(delays.afterClick);
            
            this.logger.info('按钮点击完成');
            return { success: true };
            
        } catch (error) {
            this.logger.error('点击按钮出错:', error);
            this._updateStatus(ApplyStatus.FAILED, { reason: '点击按钮出错', error });
            return { success: false, reason: '点击按钮出错', error };
        }
    }

    async waitForPopup() {
        this._updateStatus(ApplyStatus.WAITING_POPUP);
        
        const delays = this._platformConfig?.delays || { popupWait: 3000 };
        const popupSelectors = this._platformConfig?.selectors?.popup?.modal || [
            '[class*="popup"]',
            '[class*="modal"]',
            '[class*="dialog"]'
        ];
        
        this.logger.debug(`等待弹窗，超时: ${delays.popupWait}ms`);
        
        const result = await this.waiter.waitForPopup(popupSelectors, {
            timeout: delays.popupWait,
            interval: 200
        });
        
        if (result.status === WaitStatus.FOUND) {
            this.logger.info('检测到弹窗');
            return { found: true, popup: result.popup, selector: result.selector };
        }
        
        this.logger.warn('未检测到弹窗，可能直接投递成功');
        return { found: false, reason: '未检测到弹窗' };
    }

    async findConfirmButton(popupElement) {
        this._updateStatus(ApplyStatus.CONFIRMING_APPLY);
        
        const confirmSelectors = this._platformConfig?.selectors?.popup?.confirm || [
            '[class*="confirm"]',
            '[class*="sure"]',
            '[class*="确定"]',
            '.btn-primary'
        ];
        
        this.logger.debug('查找确认按钮...');
        
        if (popupElement) {
            for (const selector of confirmSelectors) {
                try {
                    const element = popupElement.querySelector(selector);
                    if (element && this.waiter._isClickable(element)) {
                        const buttonText = this._getButtonText(element);
                        this.logger.info(`在弹窗中找到确认按钮: "${buttonText}"`);
                        return { found: true, element, selector, buttonText };
                    }
                } catch (error) {
                    this.logger.debug(`选择器无效: ${selector}`, error);
                }
            }
        }
        
        for (const selector of confirmSelectors) {
            const result = await this.waiter.waitForElementClickable(selector, {
                timeout: 2000,
                interval: 150
            });
            
            if (result.status === WaitStatus.FOUND && result.element) {
                const buttonText = this._getButtonText(result.element);
                this.logger.info(`找到确认按钮: "${buttonText}"`);
                return { found: true, element: result.element, selector, buttonText };
            }
        }
        
        this.logger.warn('未找到确认按钮');
        return { found: false, reason: '未找到确认按钮' };
    }

    async clickConfirmButton(element) {
        if (!element) {
            this.logger.warn('确认按钮元素为空，跳过确认步骤');
            return { success: true, skipped: true };
        }
        
        try {
            this.logger.info('点击确认按钮...');
            
            const clickEvent = new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                view: window
            });
            
            const wasCancelled = !element.dispatchEvent(clickEvent);
            
            if (!wasCancelled && typeof element.click === 'function') {
                element.click();
            }
            
            const delays = this._platformConfig?.delays || { afterClick: 1000 };
            await this.waiter._delay(delays.afterClick);
            
            this.logger.info('确认按钮点击完成');
            return { success: true };
            
        } catch (error) {
            this.logger.error('点击确认按钮出错:', error);
            return { success: false, error };
        }
    }

    async checkApplyResult() {
        this._updateStatus(ApplyStatus.CHECKING_RESULT);
        
        const delays = this._platformConfig?.delays || { resultCheck: 2000 };
        
        this.logger.debug('检查投递结果...');
        await this.waiter._delay(delays.resultCheck);
        
        const successMessages = document.querySelectorAll('[class*="success"], [class*="成功"], [class*="已"], [role="alert"]');
        
        for (const el of successMessages) {
            const text = el.textContent || el.innerText || '';
            if (this.detector.isSuccessMessage(this._platformId, text)) {
                this.logger.info(`检测到成功消息: "${text}"`);
                this._updateStatus(ApplyStatus.SUCCESS, { message: text });
                return { success: true, message: text };
            }
        }
        
        const errorMessages = document.querySelectorAll('[class*="error"], [class*="失败"], [class*="错误"], [role="alert"]');
        
        for (const el of errorMessages) {
            const text = el.textContent || el.innerText || '';
            if (this.detector.isErrorMessage(this._platformId, text)) {
                this.logger.warn(`检测到失败消息: "${text}"`);
                this._updateStatus(ApplyStatus.FAILED, { message: text });
                return { success: false, message: text };
            }
        }
        
        this.logger.info('未检测到明确的结果消息，假设投递成功');
        this._updateStatus(ApplyStatus.SUCCESS, { message: '投递完成（无明确反馈）' });
        return { success: true, message: '投递完成（无明确反馈）' };
    }

    async executeApplyFlow() {
        this.init();
        this._updateStatus(ApplyStatus.INITIALIZING);
        
        const historyItem = {
            timestamp: new Date().toISOString(),
            platform: this._platformId,
            platformName: this._platformConfig?.name || '未知',
            url: window.location.href,
            status: ApplyStatus.IDLE,
            steps: []
        };
        
        try {
            const buttonResult = await this.findApplyButton();
            historyItem.steps.push({
                step: 'find_apply_button',
                success: buttonResult.found,
                detail: buttonResult.found ? `找到按钮: ${buttonResult.buttonText}` : buttonResult.reason
            });
            
            if (!buttonResult.found) {
                historyItem.status = ApplyStatus.FAILED;
                this._addHistoryItem(historyItem);
                return { success: false, reason: buttonResult.reason };
            }
            
            const clickResult = await this.clickApplyButton(buttonResult.element);
            historyItem.steps.push({
                step: 'click_apply_button',
                success: clickResult.success,
                detail: clickResult.success ? '按钮点击成功' : clickResult.reason
            });
            
            if (!clickResult.success) {
                historyItem.status = ApplyStatus.FAILED;
                this._addHistoryItem(historyItem);
                return { success: false, reason: clickResult.reason, error: clickResult.error };
            }
            
            const popupResult = await this.waitForPopup();
            historyItem.steps.push({
                step: 'wait_for_popup',
                success: popupResult.found,
                detail: popupResult.found ? '检测到弹窗' : popupResult.reason
            });
            
            if (popupResult.found) {
                const confirmResult = await this.findConfirmButton(popupResult.popup);
                historyItem.steps.push({
                    step: 'find_confirm_button',
                    success: confirmResult.found,
                    detail: confirmResult.found ? `找到确认按钮: ${confirmResult.buttonText}` : confirmResult.reason
                });
                
                if (confirmResult.found) {
                    const confirmClickResult = await this.clickConfirmButton(confirmResult.element);
                    historyItem.steps.push({
                        step: 'click_confirm_button',
                        success: confirmClickResult.success,
                        detail: confirmClickResult.skipped ? '跳过确认' : (confirmClickResult.success ? '确认点击成功' : '确认点击失败')
                    });
                }
            }
            
            const result = await this.checkApplyResult();
            historyItem.status = result.success ? ApplyStatus.SUCCESS : ApplyStatus.FAILED;
            historyItem.result = result;
            
            this._addHistoryItem(historyItem);
            
            return {
                success: result.success,
                message: result.message,
                history: historyItem
            };
            
        } catch (error) {
            this.logger.error('投递流程执行出错:', error);
            historyItem.status = ApplyStatus.FAILED;
            historyItem.error = error.message;
            this._addHistoryItem(historyItem);
            this._updateStatus(ApplyStatus.FAILED, { error });
            
            return {
                success: false,
                reason: '投递流程异常',
                error: error.message
            };
        }
    }

    _addHistoryItem(item) {
        this._applyHistory.push(item);
        if (this._applyHistory.length > 100) {
            this._applyHistory = this._applyHistory.slice(-100);
        }
    }

    getHistory() {
        return [...this._applyHistory];
    }

    getStatistics() {
        const total = this._applyHistory.length;
        const success = this._applyHistory.filter(h => h.status === ApplyStatus.SUCCESS).length;
        const failed = this._applyHistory.filter(h => h.status === ApplyStatus.FAILED).length;
        const byPlatform = {};
        
        this._applyHistory.forEach(h => {
            if (!byPlatform[h.platform]) {
                byPlatform[h.platform] = { total: 0, success: 0, failed: 0 };
            }
            byPlatform[h.platform].total++;
            if (h.status === ApplyStatus.SUCCESS) {
                byPlatform[h.platform].success++;
            } else if (h.status === ApplyStatus.FAILED) {
                byPlatform[h.platform].failed++;
            }
        });
        
        return {
            total,
            success,
            failed,
            successRate: total > 0 ? (success / total * 100).toFixed(1) + '%' : '0%',
            byPlatform
        };
    }

    cancel() {
        this.waiter.cancel();
        this._updateStatus(ApplyStatus.CANCELLED);
    }

    reset() {
        this.waiter.reset();
        this._status = ApplyStatus.IDLE;
        this._currentJobInfo = null;
    }
}

const logger = new SimpleLogger();
const waiter = new SimpleWaiter(logger);
const detector = new PlatformDetector();
const applyManager = new ApplyManager(logger, waiter, detector);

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
    CLEAR_LOGS: 'clearLogs'
};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    logger.debug(`收到消息: ${message.action}`, message);
    
    const handleMessage = async () => {
        try {
            switch (message.action) {
                case MessageActions.PING:
                    return { success: true, data: { timestamp: Date.now() } };
                    
                case MessageActions.GET_STATUS:
                    return { 
                        success: true, 
                        data: { 
                            status: applyManager.status,
                            jobInfo: applyManager.currentJobInfo
                        } 
                    };
                    
                case MessageActions.GET_PLATFORM:
                    const platformId = detector.detectPlatform(window.location.href);
                    return {
                        success: true,
                        data: {
                            platformId,
                            platformName: detector.getPlatformName(platformId),
                            isSupported: platformId !== PlatformType.UNKNOWN
                        }
                    };
                    
                case MessageActions.EXECUTE_APPLY:
                    applyManager.reset();
                    const result = await applyManager.executeApplyFlow();
                    return {
                        success: result.success,
                        data: result
                    };
                    
                case MessageActions.CANCEL_APPLY:
                    applyManager.cancel();
                    return { success: true, data: { cancelled: true } };
                    
                case MessageActions.GET_HISTORY:
                    return { success: true, data: applyManager.getHistory() };
                    
                case MessageActions.GET_STATISTICS:
                    return { success: true, data: applyManager.getStatistics() };
                    
                case MessageActions.FIND_APPLY_BUTTON:
                    applyManager.init();
                    const buttonResult = await applyManager.findApplyButton();
                    return {
                        success: buttonResult.found,
                        data: {
                            found: buttonResult.found,
                            buttonText: buttonResult.buttonText,
                            selector: buttonResult.selector
                        }
                    };
                    
                case MessageActions.GET_LOGS:
                    return { success: true, data: logger.getLogs() };
                    
                case MessageActions.CLEAR_LOGS:
                    logger.clearLogs();
                    return { success: true, data: { cleared: true } };
                    
                default:
                    return { success: false, error: `未知的消息类型: ${message.action}` };
            }
        } catch (error) {
            logger.error('消息处理出错:', error);
            return { success: false, error: error.message };
        }
    };
    
    handleMessage()
        .then(response => {
            sendResponse(response);
        })
        .catch(error => {
            sendResponse({ success: false, error: error.message });
        });
    
    return true;
});

applyManager.onStatusChange(({ oldStatus, newStatus, jobInfo, ...data }) => {
    chrome.runtime.sendMessage({
        action: 'statusChange',
        data: {
            oldStatus,
            newStatus,
            jobInfo,
            ...data
        }
    }).catch(error => {
        logger.debug('发送状态变化消息失败:', error);
    });
});

(function init() {
    logger.info('快投简历 Content Script 已加载');
    logger.info(`当前URL: ${window.location.href}`);
    
    applyManager.init();
    
    if (applyManager['_platformId'] !== PlatformType.UNKNOWN) {
        logger.info(`已在支持的平台上运行: ${applyManager['_platformConfig']?.name}`);
    }
})();
