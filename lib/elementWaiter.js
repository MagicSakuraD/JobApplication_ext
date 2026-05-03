const WaitStatus = {
    PENDING: 'pending',
    WAITING: 'waiting',
    FOUND: 'found',
    TIMEOUT: 'timeout',
    CANCELLED: 'cancelled'
};

const DEFAULT_OPTIONS = {
    timeout: 10000,
    interval: 100,
    maxRetries: 3,
    retryDelay: 1000,
    visible: true,
    enabled: true,
    stable: false,
    stableDelay: 500
};

class WaitController {
    constructor() {
        this._cancelled = false;
    }

    cancel() {
        this._cancelled = true;
    }

    isCancelled() {
        return this._cancelled;
    }
}

class ElementWaiter {
    constructor(logger = null) {
        this.logger = logger;
        this._activeWaits = new Map();
    }

    _log(level, message, ...args) {
        if (this.logger && this.logger[level]) {
            this.logger[level](`[ElementWaiter] ${message}`, ...args);
        }
    }

    async waitForElement(selector, options = {}, controller = null) {
        const opts = { ...DEFAULT_OPTIONS, ...options };
        const startTime = Date.now();
        const waitId = 'wait_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        
        this._activeWaits.set(waitId, {
            selector,
            startTime,
            timeout: opts.timeout,
            status: WaitStatus.WAITING
        });

        this._log('debug', `开始等待元素: ${selector}`, { timeout: opts.timeout, interval: opts.interval });

        try {
            while (Date.now() - startTime < opts.timeout) {
                if (controller && controller.isCancelled()) {
                    this._log('info', `等待已取消: ${selector}`);
                    this._updateWaitStatus(waitId, WaitStatus.CANCELLED);
                    return { status: WaitStatus.CANCELLED, element: null };
                }

                const element = this._findElement(selector, opts);
                
                if (element) {
                    if (opts.stable) {
                        await this._waitForStable(element, opts.stableDelay);
                    }
                    
                    this._log('debug', `元素已找到: ${selector}`, { elapsed: Date.now() - startTime });
                    this._updateWaitStatus(waitId, WaitStatus.FOUND);
                    return { status: WaitStatus.FOUND, element };
                }

                await this._delay(opts.interval);
            }

            this._log('warn', `等待元素超时: ${selector}`, { timeout: opts.timeout });
            this._updateWaitStatus(waitId, WaitStatus.TIMEOUT);
            return { status: WaitStatus.TIMEOUT, element: null };

        } catch (error) {
            this._log('error', `等待元素时出错: ${selector}`, error);
            this._updateWaitStatus(waitId, WaitStatus.TIMEOUT);
            return { status: WaitStatus.TIMEOUT, element: null, error };
        } finally {
            this._activeWaits.delete(waitId);
        }
    }

    async waitForElements(selector, options = {}, controller = null) {
        const opts = { ...DEFAULT_OPTIONS, ...options };
        const startTime = Date.now();
        const waitId = 'waitAll_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        
        this._activeWaits.set(waitId, {
            selector,
            startTime,
            timeout: opts.timeout,
            status: WaitStatus.WAITING
        });

        this._log('debug', `开始等待多个元素: ${selector}`);

        try {
            while (Date.now() - startTime < opts.timeout) {
                if (controller && controller.isCancelled()) {
                    this._log('info', `等待已取消: ${selector}`);
                    this._updateWaitStatus(waitId, WaitStatus.CANCELLED);
                    return { status: WaitStatus.CANCELLED, elements: [] };
                }

                const elements = this._findElements(selector, opts);
                
                if (elements && elements.length > 0) {
                    this._log('debug', `找到 ${elements.length} 个元素: ${selector}`);
                    this._updateWaitStatus(waitId, WaitStatus.FOUND);
                    return { status: WaitStatus.FOUND, elements };
                }

                await this._delay(opts.interval);
            }

            this._log('warn', `等待多个元素超时: ${selector}`);
            this._updateWaitStatus(waitId, WaitStatus.TIMEOUT);
            return { status: WaitStatus.TIMEOUT, elements: [] };

        } catch (error) {
            this._log('error', `等待多个元素时出错: ${selector}`, error);
            this._updateWaitStatus(waitId, WaitStatus.TIMEOUT);
            return { status: WaitStatus.TIMEOUT, elements: [], error };
        } finally {
            this._activeWaits.delete(waitId);
        }
    }

    async waitForElementClickable(selector, options = {}, controller = null) {
        const opts = { ...DEFAULT_OPTIONS, ...options };
        const startTime = Date.now();
        
        this._log('debug', `开始等待元素可点击: ${selector}`);

        while (Date.now() - startTime < opts.timeout) {
            if (controller && controller.isCancelled()) {
                return { status: WaitStatus.CANCELLED, element: null };
            }

            const result = await this.waitForElement(selector, {
                ...opts,
                timeout: Math.min(2000, opts.timeout - (Date.now() - startTime))
            }, controller);

            if (result.status === WaitStatus.FOUND && result.element) {
                if (this._isClickable(result.element)) {
                    this._log('debug', `元素已可点击: ${selector}`);
                    return { status: WaitStatus.FOUND, element: result.element };
                }
            }

            if (result.status === WaitStatus.CANCELLED) {
                return result;
            }

            await this._delay(opts.interval);
        }

        this._log('warn', `等待元素可点击超时: ${selector}`);
        return { status: WaitStatus.TIMEOUT, element: null };
    }

    async waitForPopup(selectors, options = {}, controller = null) {
        const opts = { ...DEFAULT_OPTIONS, ...options };
        const startTime = Date.now();
        
        this._log('debug', `开始等待弹窗:`, selectors);

        while (Date.now() - startTime < opts.timeout) {
            if (controller && controller.isCancelled()) {
                return { status: WaitStatus.CANCELLED, popup: null };
            }

            for (const selector of selectors) {
                const result = await this.waitForElement(selector, {
                    ...opts,
                    timeout: Math.min(500, opts.timeout - (Date.now() - startTime)),
                    visible: true
                }, controller);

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

            await this._delay(opts.interval);
        }

        this._log('warn', `等待弹窗超时`);
        return { status: WaitStatus.TIMEOUT, popup: null };
    }

    async waitForUrlChange(initialUrl, options = {}, controller = null) {
        const opts = { ...DEFAULT_OPTIONS, ...options };
        const startTime = Date.now();
        
        this._log('debug', `开始等待URL变化，初始URL: ${initialUrl}`);

        while (Date.now() - startTime < opts.timeout) {
            if (controller && controller.isCancelled()) {
                return { status: WaitStatus.CANCELLED, url: window.location.href };
            }

            const currentUrl = window.location.href;
            if (currentUrl !== initialUrl) {
                this._log('debug', `URL已变化: ${initialUrl} -> ${currentUrl}`);
                return { status: WaitStatus.FOUND, url: currentUrl };
            }

            await this._delay(opts.interval);
        }

        this._log('warn', `等待URL变化超时`);
        return { status: WaitStatus.TIMEOUT, url: window.location.href };
    }

    async waitForCondition(condition, options = {}, controller = null) {
        const opts = { ...DEFAULT_OPTIONS, ...options };
        const startTime = Date.now();
        
        this._log('debug', `开始等待条件满足`);

        while (Date.now() - startTime < opts.timeout) {
            if (controller && controller.isCancelled()) {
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

            await this._delay(opts.interval);
        }

        this._log('warn', `等待条件满足超时`);
        return { status: WaitStatus.TIMEOUT, result: null };
    }

    async retry(operation, options = {}) {
        const opts = {
            maxRetries: DEFAULT_OPTIONS.maxRetries,
            retryDelay: DEFAULT_OPTIONS.retryDelay,
            onRetry: null,
            ...options
        };

        let lastError = null;
        
        for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
            try {
                this._log('debug', `执行操作尝试 ${attempt + 1}/${opts.maxRetries + 1}`);
                const result = await operation(attempt);
                this._log('debug', `操作成功，尝试次数: ${attempt + 1}`);
                return { success: true, result, attempt };
            } catch (error) {
                lastError = error;
                this._log('warn', `操作失败，尝试 ${attempt + 1}/${opts.maxRetries + 1}:`, error);

                if (attempt < opts.maxRetries) {
                    if (opts.onRetry) {
                        opts.onRetry(attempt, error);
                    }
                    
                    const delay = typeof opts.retryDelay === 'function'
                        ? opts.retryDelay(attempt)
                        : opts.retryDelay * (attempt + 1);
                    
                    this._log('debug', `等待 ${delay}ms 后重试...`);
                    await this._delay(delay);
                }
            }
        }

        this._log('error', `操作最终失败，已重试 ${opts.maxRetries} 次:`, lastError);
        return { success: false, error: lastError, maxRetries: opts.maxRetries };
    }

    async retryWithBackoff(operation, options = {}) {
        const opts = {
            maxRetries: 3,
            initialDelay: 1000,
            maxDelay: 10000,
            multiplier: 2,
            ...options
        };

        const getDelay = (attempt) => {
            const delay = opts.initialDelay * Math.pow(opts.multiplier, attempt);
            return Math.min(delay, opts.maxDelay);
        };

        return this.retry(operation, {
            maxRetries: opts.maxRetries,
            retryDelay: getDelay,
            onRetry: opts.onRetry
        });
    }

    _findElement(selector, options) {
        if (typeof selector === 'function') {
            return selector();
        }

        let element = null;
        
        try {
            if (options.visible) {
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
        } catch (error) {
            this._log('debug', `选择器无效: ${selector}`, error);
            return null;
        }

        return element;
    }

    _findElements(selector, options) {
        if (typeof selector === 'function') {
            const result = selector();
            return Array.isArray(result) ? result : [result];
        }

        let elements = [];
        
        try {
            elements = Array.from(document.querySelectorAll(selector));
            
            if (options.visible) {
                elements = elements.filter(el => this._isVisible(el));
            }
        } catch (error) {
            this._log('debug', `选择器无效: ${selector}`, error);
            return [];
        }

        return elements;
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

    async _waitForStable(element, delay) {
        const initialRect = element.getBoundingClientRect();
        await this._delay(delay);
        const currentRect = element.getBoundingClientRect();
        
        return (
            initialRect.top === currentRect.top &&
            initialRect.left === currentRect.left &&
            initialRect.width === currentRect.width &&
            initialRect.height === currentRect.height
        );
    }

    _delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    _updateWaitStatus(waitId, status) {
        const wait = this._activeWaits.get(waitId);
        if (wait) {
            wait.status = status;
        }
    }

    cancelAllWaits() {
        this._log('info', `取消所有等待操作`);
        this._activeWaits.forEach((wait, id) => {
            wait.status = WaitStatus.CANCELLED;
        });
    }

    getActiveWaits() {
        return Array.from(this._activeWaits.entries()).map(([id, wait]) => ({
            id,
            ...wait
        }));
    }

    createController() {
        return new WaitController();
    }
}

const globalWaiter = new ElementWaiter();

const ElementWaiterWrapper = {
    WaitStatus,
    WaitController,
    DEFAULT_OPTIONS,
    ElementWaiter,
    
    init: (logger) => {
        globalWaiter.logger = logger;
    },
    
    waitForElement: (selector, options, controller) => 
        globalWaiter.waitForElement(selector, options, controller),
    
    waitForElements: (selector, options, controller) => 
        globalWaiter.waitForElements(selector, options, controller),
    
    waitForElementClickable: (selector, options, controller) => 
        globalWaiter.waitForElementClickable(selector, options, controller),
    
    waitForPopup: (selectors, options, controller) => 
        globalWaiter.waitForPopup(selectors, options, controller),
    
    waitForUrlChange: (initialUrl, options, controller) => 
        globalWaiter.waitForUrlChange(initialUrl, options, controller),
    
    waitForCondition: (condition, options, controller) => 
        globalWaiter.waitForCondition(condition, options, controller),
    
    retry: (operation, options) => 
        globalWaiter.retry(operation, options),
    
    retryWithBackoff: (operation, options) => 
        globalWaiter.retryWithBackoff(operation, options),
    
    cancelAllWaits: () => globalWaiter.cancelAllWaits(),
    getActiveWaits: () => globalWaiter.getActiveWaits(),
    createController: () => globalWaiter.createController()
};

export default ElementWaiterWrapper;
