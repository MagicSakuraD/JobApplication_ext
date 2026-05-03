const ErrorType = {
    UNKNOWN_ERROR: 'unknown_error',
    NETWORK_ERROR: 'network_error',
    TIMEOUT_ERROR: 'timeout_error',
    STORAGE_ERROR: 'storage_error',
    PERMISSION_ERROR: 'permission_error',
    DOM_ERROR: 'dom_error',
    VALIDATION_ERROR: 'validation_error',
    CONFIG_ERROR: 'config_error',
    PLATFORM_ERROR: 'platform_error',
    EXTENSION_ERROR: 'extension_error',
    RUNTIME_ERROR: 'runtime_error'
};

const ErrorSeverity = {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    CRITICAL: 'critical'
};

const ERROR_MESSAGES = {
    [ErrorType.UNKNOWN_ERROR]: '发生未知错误',
    [ErrorType.NETWORK_ERROR]: '网络连接失败，请检查网络连接',
    [ErrorType.TIMEOUT_ERROR]: '操作超时，请重试',
    [ErrorType.STORAGE_ERROR]: '数据存储失败',
    [ErrorType.PERMISSION_ERROR]: '权限不足，请检查扩展权限设置',
    [ErrorType.DOM_ERROR]: '页面元素操作失败',
    [ErrorType.VALIDATION_ERROR]: '数据验证失败',
    [ErrorType.CONFIG_ERROR]: '配置错误',
    [ErrorType.PLATFORM_ERROR]: '平台不支持或平台操作失败',
    [ErrorType.EXTENSION_ERROR]: '扩展内部错误',
    [ErrorType.RUNTIME_ERROR]: '运行时错误'
};

class JobAppError extends Error {
    constructor(message, type = ErrorType.UNKNOWN_ERROR, options = {}) {
        super(message);
        this.name = 'JobAppError';
        this.type = type;
        this.severity = options.severity || ErrorSeverity.HIGH;
        this.timestamp = new Date().toISOString();
        this.context = options.context || {};
        this.cause = options.cause || null;
        this.code = options.code || null;
        
        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, JobAppError);
        }
        
        if (!message) {
            this.message = ERROR_MESSAGES[type] || ERROR_MESSAGES[ErrorType.UNKNOWN_ERROR];
        }
    }

    toJSON() {
        return {
            name: this.name,
            message: this.message,
            type: this.type,
            severity: this.severity,
            timestamp: this.timestamp,
            context: this.context,
            code: this.code,
            stack: this.stack
        };
    }

    toString() {
        return `[${this.type}] ${this.message}${this.code ? ` (Code: ${this.code})` : ''}`;
    }
}

class ErrorHandler {
    constructor(logger = null) {
        this.logger = logger;
        this._initialized = false;
        this._errorListeners = [];
        this._lastErrors = [];
        this._maxLastErrors = 50;
    }

    init() {
        if (this._initialized) return;
        
        this._setupGlobalErrorListeners();
        this._setupUnhandledRejectionListeners();
        this._initialized = true;
        
        if (this.logger) {
            this.logger.info('[ErrorHandler] Error handler initialized');
        }
    }

    _setupGlobalErrorListeners() {
        const originalOnError = window.onerror;
        
        window.onerror = (message, source, lineno, colno, error) => {
            const errorInfo = {
                message: String(message),
                source: source,
                lineno: lineno,
                colno: colno,
                stack: error?.stack
            };
            
            this.handleError(error || new Error(String(message)), {
                context: errorInfo,
                severity: ErrorSeverity.HIGH
            });
            
            if (originalOnError) {
                return originalOnError(message, source, lineno, colno, error);
            }
            
            return false;
        };
    }

    _setupUnhandledRejectionListeners() {
        window.addEventListener('unhandledrejection', (event) => {
            event.preventDefault();
            
            const reason = event.reason;
            let error;
            
            if (reason instanceof Error) {
                error = reason;
            } else if (typeof reason === 'object' && reason !== null) {
                error = new Error(JSON.stringify(reason));
            } else {
                error = new Error(String(reason));
            }
            
            this.handleError(error, {
                type: ErrorType.RUNTIME_ERROR,
                severity: ErrorSeverity.HIGH,
                context: { isPromiseRejection: true }
            });
        });
    }

    handleError(error, options = {}) {
        const type = options.type || this._classifyError(error);
        const severity = options.severity || ErrorSeverity.MEDIUM;
        const context = options.context || {};
        
        let jobAppError;
        
        if (error instanceof JobAppError) {
            jobAppError = error;
        } else if (error instanceof Error) {
            jobAppError = new JobAppError(error.message, type, {
                severity,
                context: {
                    ...context,
                    originalError: {
                        name: error.name,
                        message: error.message,
                        stack: error.stack
                    }
                },
                cause: error
            });
        } else {
            jobAppError = new JobAppError(String(error), type, {
                severity,
                context
            });
        }
        
        this._recordError(jobAppError);
        this._notifyListeners(jobAppError);
        
        if (this.logger) {
            const logMethod = severity === ErrorSeverity.CRITICAL || severity === ErrorSeverity.HIGH 
                ? 'error' 
                : severity === ErrorSeverity.MEDIUM 
                    ? 'warn' 
                    : 'info';
            this.logger[logMethod](`[Error:${type}] ${jobAppError.message}`, jobAppError.context);
        }
        
        return jobAppError;
    }

    _classifyError(error) {
        if (!error) return ErrorType.UNKNOWN_ERROR;
        
        if (error instanceof TypeError) {
            if (error.message.includes('Cannot read property') || 
                error.message.includes('Cannot set property')) {
                return ErrorType.DOM_ERROR;
            }
            return ErrorType.RUNTIME_ERROR;
        }
        
        if (error instanceof ReferenceError) {
            return ErrorType.RUNTIME_ERROR;
        }
        
        if (error instanceof SyntaxError) {
            return ErrorType.CONFIG_ERROR;
        }
        
        if (error.message) {
            const msg = error.message.toLowerCase();
            
            if (msg.includes('network') || 
                msg.includes('fetch') || 
                msg.includes('xhr') ||
                msg.includes('connection')) {
                return ErrorType.NETWORK_ERROR;
            }
            
            if (msg.includes('timeout') || msg.includes('timed out')) {
                return ErrorType.TIMEOUT_ERROR;
            }
            
            if (msg.includes('storage') || 
                msg.includes('quota') ||
                msg.includes('chrome.storage')) {
                return ErrorType.STORAGE_ERROR;
            }
            
            if (msg.includes('permission') || 
                msg.includes('access denied') ||
                msg.includes('not allowed')) {
                return ErrorType.PERMISSION_ERROR;
            }
            
            if (msg.includes('dom') || 
                msg.includes('element') ||
                msg.includes('node')) {
                return ErrorType.DOM_ERROR;
            }
            
            if (msg.includes('validation') || 
                msg.includes('invalid') ||
                msg.includes('required')) {
                return ErrorType.VALIDATION_ERROR;
            }
        }
        
        if (error.message?.includes('extension') || error.name?.includes('Extension')) {
            return ErrorType.EXTENSION_ERROR;
        }
        
        return ErrorType.UNKNOWN_ERROR;
    }

    _recordError(error) {
        this._lastErrors.push({
            error: error.toJSON(),
            timestamp: Date.now()
        });
        
        if (this._lastErrors.length > this._maxLastErrors) {
            this._lastErrors = this._lastErrors.slice(-this._maxLastErrors);
        }
    }

    _notifyListeners(error) {
        this._errorListeners.forEach(listener => {
            try {
                listener(error);
            } catch (e) {
                console.error('[ErrorHandler] Error in listener:', e);
            }
        });
    }

    onError(listener) {
        this._errorListeners.push(listener);
        return () => {
            const index = this._errorListeners.indexOf(listener);
            if (index > -1) {
                this._errorListeners.splice(index, 1);
            }
        };
    }

    getLastErrors(count = 10) {
        return this._lastErrors
            .slice(-count)
            .reverse();
    }

    getErrorStats() {
        const stats = {
            total: this._lastErrors.length,
            byType: {},
            bySeverity: {},
            lastHour: 0,
            last24Hours: 0
        };
        
        const now = Date.now();
        const oneHour = 60 * 60 * 1000;
        const oneDay = 24 * oneHour;
        
        this._lastErrors.forEach(record => {
            const { error, timestamp } = record;
            
            if (!stats.byType[error.type]) {
                stats.byType[error.type] = 0;
            }
            stats.byType[error.type]++;
            
            if (!stats.bySeverity[error.severity]) {
                stats.bySeverity[error.severity] = 0;
            }
            stats.bySeverity[error.severity]++;
            
            if (timestamp > now - oneHour) {
                stats.lastHour++;
            }
            if (timestamp > now - oneDay) {
                stats.last24Hours++;
            }
        });
        
        return stats;
    }

    clearErrors() {
        this._lastErrors = [];
    }

    createError(message, type = ErrorType.UNKNOWN_ERROR, options = {}) {
        return new JobAppError(message, type, options);
    }

    wrapAsync(fn, options = {}) {
        return async (...args) => {
            try {
                return await fn(...args);
            } catch (error) {
                return this.handleError(error, options);
            }
        };
    }

    wrapSync(fn, options = {}) {
        return (...args) => {
            try {
                return fn(...args);
            } catch (error) {
                return this.handleError(error, options);
            }
        };
    }

    getUserFriendlyMessage(error) {
        if (error instanceof JobAppError) {
            return ERROR_MESSAGES[error.type] || error.message;
        }
        
        if (error instanceof Error) {
            const type = this._classifyError(error);
            return ERROR_MESSAGES[type] || error.message;
        }
        
        return ERROR_MESSAGES[ErrorType.UNKNOWN_ERROR];
    }

    getErrorTypeInfo(type) {
        return {
            type,
            defaultMessage: ERROR_MESSAGES[type] || ERROR_MESSAGES[ErrorType.UNKNOWN_ERROR]
        };
    }
}

const globalErrorHandler = new ErrorHandler();

const ErrorHandlerWrapper = {
    ErrorType,
    ErrorSeverity,
    JobAppError,
    ErrorHandler,
    
    init: (logger) => {
        if (logger) {
            globalErrorHandler.logger = logger;
        }
        globalErrorHandler.init();
    },
    
    handle: (error, options) => globalErrorHandler.handleError(error, options),
    onError: (listener) => globalErrorHandler.onError(listener),
    getLastErrors: (count) => globalErrorHandler.getLastErrors(count),
    getErrorStats: () => globalErrorHandler.getErrorStats(),
    clearErrors: () => globalErrorHandler.clearErrors(),
    
    createError: (message, type, options) => 
        globalErrorHandler.createError(message, type, options),
    
    wrapAsync: (fn, options) => globalErrorHandler.wrapAsync(fn, options),
    wrapSync: (fn, options) => globalErrorHandler.wrapSync(fn, options),
    
    getUserFriendlyMessage: (error) => 
        globalErrorHandler.getUserFriendlyMessage(error),
    
    getErrorTypeInfo: (type) => globalErrorHandler.getErrorTypeInfo(type)
};

export default ErrorHandlerWrapper;
