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

const PlatformNames = {
    zhipin: 'BOSS直聘',
    zhaopin: '智联招聘',
    job51: '前程无忧',
    lagou: '拉勾网',
    liepin: '猎聘网',
    unknown: '未知平台'
};

class PopupManager {
    constructor() {
        this._state = {
            currentTab: 'main',
            currentBlacklistType: 'domains',
            settings: {},
            statistics: {},
            blacklist: { domains: [], keywords: [], companies: [] },
            customRules: { rules: [] },
            history: [],
            editingRuleId: null,
            confirmCallback: null
        };
        
        this._init();
    }

    async _init() {
        this._setupEventListeners();
        this._setupMessageListeners();
        
        await this._loadSettings();
        await this._loadStatistics();
        await this._loadBlacklist();
        await this._loadCustomRules();
        await this._loadHistory();
        
        this._updateSliderValue();
        this._renderBlacklist();
        this._renderCustomRules();
        this._updateStatisticsUI();
        this._updateHistoryUI();
        
        console.log('快投简历 Popup 已初始化');
    }

    _setupEventListeners() {
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this._switchTab(e.target.dataset.tab);
            });
        });

        document.querySelectorAll('.blacklist-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this._switchBlacklistTab(e.target.dataset.type);
            });
        });

        const slider = document.getElementById('apply-count-slider');
        if (slider) {
            slider.addEventListener('input', (e) => {
                this._updateSliderValue(e.target.value);
            });
        }

        const btnStart = document.getElementById('btn-start-apply');
        if (btnStart) {
            btnStart.addEventListener('click', () => this._startApply());
        }

        const btnStop = document.getElementById('btn-stop-apply');
        if (btnStop) {
            btnStop.addEventListener('click', () => this._stopApply());
        }

        const btnSettings = document.getElementById('btn-settings');
        if (btnSettings) {
            btnSettings.addEventListener('click', () => this._openSettingsModal());
        }

        const btnCloseSettings = document.getElementById('btn-close-settings');
        if (btnCloseSettings) {
            btnCloseSettings.addEventListener('click', () => this._closeSettingsModal());
        }

        const btnCancelSettings = document.getElementById('btn-cancel-settings');
        if (btnCancelSettings) {
            btnCancelSettings.addEventListener('click', () => this._closeSettingsModal());
        }

        const btnSaveSettings = document.getElementById('btn-save-settings');
        if (btnSaveSettings) {
            btnSaveSettings.addEventListener('click', () => this._saveSettings());
        }

        const btnAddBlacklist = document.getElementById('btn-add-blacklist');
        if (btnAddBlacklist) {
            btnAddBlacklist.addEventListener('click', () => this._addToBlacklist());
        }

        const blacklistInput = document.getElementById('blacklist-input');
        if (blacklistInput) {
            blacklistInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this._addToBlacklist();
                }
            });
        }

        const btnAddRule = document.getElementById('btn-add-rule');
        if (btnAddRule) {
            btnAddRule.addEventListener('click', () => this._openRuleModal());
        }

        const btnCloseRuleModal = document.getElementById('btn-close-rule-modal');
        if (btnCloseRuleModal) {
            btnCloseRuleModal.addEventListener('click', () => this._closeRuleModal());
        }

        const btnCancelRule = document.getElementById('btn-cancel-rule');
        if (btnCancelRule) {
            btnCancelRule.addEventListener('click', () => this._closeRuleModal());
        }

        const btnSaveRule = document.getElementById('btn-save-rule');
        if (btnSaveRule) {
            btnSaveRule.addEventListener('click', () => this._saveRule());
        }

        const btnClearHistory = document.getElementById('btn-clear-history');
        if (btnClearHistory) {
            btnClearHistory.addEventListener('click', () => this._clearHistory());
        }

        const btnReset = document.getElementById('btn-reset');
        if (btnReset) {
            btnReset.addEventListener('click', () => this._confirmResetAll());
        }

        const btnExportLogs = document.getElementById('btn-export-logs');
        if (btnExportLogs) {
            btnExportLogs.addEventListener('click', () => this._exportLogs());
        }

        const btnConfirmNo = document.getElementById('btn-confirm-no');
        if (btnConfirmNo) {
            btnConfirmNo.addEventListener('click', () => this._hideConfirmModal());
        }

        const btnConfirmYes = document.getElementById('btn-confirm-yes');
        if (btnConfirmYes) {
            btnConfirmYes.addEventListener('click', () => this._executeConfirmAction());
        }

        const toggleNotifications = document.getElementById('toggle-notifications');
        if (toggleNotifications) {
            toggleNotifications.addEventListener('change', (e) => {
                this._updateQuickSetting('enableNotifications', e.target.checked);
            });
        }

        const toggleConfirm = document.getElementById('toggle-confirm');
        if (toggleConfirm) {
            toggleConfirm.addEventListener('change', (e) => {
                this._updateQuickSetting('confirmBeforeApply', e.target.checked);
            });
        }
    }

    _setupMessageListeners() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this._handleMessage(message, sender);
            return true;
        });
    }

    async _handleMessage(message, sender) {
        const { action, data } = message;

        switch (action) {
            case MessageActions.STATUS_CHANGE:
                this._handleStatusChange(data);
                break;
            case MessageActions.APPLY_COMPLETE:
                this._handleApplyComplete(data);
                break;
            case MessageActions.SEND_JOB_TITLES:
                this._handleJobTitles(data);
                break;
        }
    }

    _handleStatusChange(data) {
        const { newStatus, applyCount, maxApplyCount } = data;
        this._updateStatusUI(newStatus);
        
        if (applyCount !== undefined && maxApplyCount !== undefined) {
            this._updateProgressUI(applyCount, maxApplyCount);
        }
    }

    _handleApplyComplete(data) {
        const { success, applyCount, maxApplyCount } = data;
        
        if (applyCount !== undefined && maxApplyCount !== undefined) {
            this._updateProgressUI(applyCount, maxApplyCount);
        }

        this._loadHistory();
        this._loadStatistics();
    }

    _handleJobTitles(data) {
        const { jobTitles, numJobs } = data;
        const jobCountEl = document.querySelector('.status-detail');
        if (jobCountEl && numJobs !== undefined) {
            jobCountEl.textContent = `可投递岗位: ${numJobs}`;
        }
    }

    _switchTab(tabName) {
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });

        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `tab-${tabName}`);
        });

        this._state.currentTab = tabName;
    }

    _switchBlacklistTab(type) {
        document.querySelectorAll('.blacklist-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.type === type);
        });

        this._state.currentBlacklistType = type;
        this._renderBlacklist();
    }

    _updateSliderValue(value) {
        const slider = document.getElementById('apply-count-slider');
        const valueEl = document.getElementById('apply-count-value');
        
        const val = value || slider.value;
        const count = (Math.round((val / 100) * 24) + 1) * 10;
        
        if (valueEl) {
            valueEl.textContent = `${count}份`;
        }

        this._sendToBackground({
            action: MessageActions.SET_COUNT,
            count_value: parseInt(val)
        });
    }

    async _startApply() {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (!tab) {
            this._showToast('无法获取当前标签页', 'error');
            return;
        }

        try {
            const pingResponse = await chrome.tabs.sendMessage(tab.id, {
                action: MessageActions.PING
            });

            if (!pingResponse || !pingResponse.success) {
                this._showToast('请在招聘平台页面使用', 'warning');
                return;
            }

            const platformResponse = await chrome.tabs.sendMessage(tab.id, {
                action: MessageActions.GET_PLATFORM
            });

            if (!platformResponse?.data?.isSupported) {
                this._showToast('当前平台不支持自动投递', 'warning');
                return;
            }

            const bgResponse = await this._sendToBackground({
                action: MessageActions.SCROLL,
                tabId: tab.id
            });

            if (!bgResponse?.success) {
                this._showToast(bgResponse?.error || '启动失败', 'error');
                return;
            }

            const applyResponse = await chrome.tabs.sendMessage(tab.id, {
                action: MessageActions.EXECUTE_APPLY
            });

            if (applyResponse && applyResponse.success) {
                this._updateStatusUI('running');
                this._toggleApplyButtons(true);
                this._showToast(`开始投递，目标: ${bgResponse.data?.maxApplyCount || 50} 份`, 'success');
            } else {
                this._showToast(applyResponse?.error || '启动失败', 'error');
            }
        } catch (error) {
            console.error('启动投递失败:', error);
            this._showToast('请在招聘平台页面刷新后重试', 'warning');
        }
    }

    async _stopApply() {
        try {
            const response = await this._sendToBackground({
                action: MessageActions.CANCEL_APPLY
            });

            if (response && response.success) {
                this._updateStatusUI('idle');
                this._toggleApplyButtons(false);
                this._showToast('投递已暂停', 'warning');
            } else {
                this._showToast(response?.error || '停止失败', 'error');
            }
        } catch (error) {
            console.error('停止投递失败:', error);
            this._showToast('停止失败', 'error');
        }
    }

    _toggleApplyButtons(isApplying) {
        const btnStart = document.getElementById('btn-start-apply');
        const btnStop = document.getElementById('btn-stop-apply');

        if (btnStart) {
            btnStart.disabled = isApplying;
        }
        if (btnStop) {
            btnStop.disabled = !isApplying;
        }
    }

    _updateStatusUI(status) {
        const statusIcon = document.getElementById('status-icon');
        const statusText = document.getElementById('status-text');
        const statusDetail = document.getElementById('status-detail');

        if (!statusIcon || !statusText) return;

        const statusMap = {
            idle: { text: '就绪', detail: '请选择招聘平台', class: '' },
            running: { text: '投递中', detail: '正在执行投递流程...', class: 'running' },
            finding_button: { text: '查找按钮', detail: '正在查找投递按钮...', class: 'running' },
            clicking_button: { text: '点击按钮', detail: '正在点击投递按钮...', class: 'running' },
            waiting_popup: { text: '等待弹窗', detail: '等待弹窗出现...', class: 'running' },
            confirming_apply: { text: '确认投递', detail: '正在确认投递...', class: 'running' },
            checking_result: { text: '检查结果', detail: '正在检查投递结果...', class: 'running' },
            success: { text: '投递成功', detail: '投递已完成', class: 'success' },
            failed: { text: '投递失败', detail: '投递过程中出现错误', class: 'error' },
            cancelled: { text: '已取消', detail: '投递已取消', class: '' }
        };

        const statusInfo = statusMap[status] || statusMap.idle;
        statusText.textContent = statusInfo.text;
        if (statusDetail) {
            statusDetail.textContent = statusInfo.detail;
        }

        statusIcon.className = 'status-icon';
        if (statusInfo.class) {
            statusIcon.classList.add(statusInfo.class);
        }
    }

    _updateProgressUI(applyCount, maxApplyCount) {
        const progressCount = document.getElementById('progress-count');
        const progressFill = document.getElementById('progress-fill');

        if (progressCount) {
            progressCount.textContent = `${applyCount} / ${maxApplyCount}`;
        }

        if (progressFill) {
            const percent = maxApplyCount > 0 ? (applyCount / maxApplyCount) * 100 : 0;
            progressFill.style.width = `${percent}%`;
        }
    }

    async _loadSettings() {
        try {
            const response = await this._sendToBackground({
                action: MessageActions.GET_SETTINGS
            });

            if (response && response.success) {
                this._state.settings = response.data;
                this._populateSettingsForm();
                this._updateQuickSettingsUI();
            }
        } catch (error) {
            console.error('加载设置失败:', error);
        }
    }

    _populateSettingsForm() {
        const settings = this._state.settings;

        const enabled = document.getElementById('setting-enabled');
        if (enabled) enabled.checked = settings.enabled !== false;

        const notifications = document.getElementById('setting-notifications');
        if (notifications) notifications.checked = settings.enableNotifications !== false;

        const confirm = document.getElementById('setting-confirm');
        if (confirm) confirm.checked = settings.confirmBeforeApply === true;

        const maxApps = document.getElementById('setting-max-applications');
        if (maxApps) maxApps.value = settings.maxApplicationsPerSession || 50;

        const applyDelay = document.getElementById('setting-apply-delay');
        if (applyDelay) applyDelay.value = settings.applyDelay || 2000;

        const waitTimeout = document.getElementById('setting-wait-timeout');
        if (waitTimeout) waitTimeout.value = settings.elementWaitTimeout || 10000;

        const maxRetries = document.getElementById('setting-max-retries');
        if (maxRetries) maxRetries.value = settings.maxRetryCount || 3;

        const logLevel = document.getElementById('setting-log-level');
        if (logLevel) logLevel.value = settings.logLevel || 'INFO';

        const platforms = settings.platforms || {};
        document.querySelectorAll('#platform-settings input[type="checkbox"]').forEach(input => {
            const platform = input.dataset.platform;
            if (platforms[platform]) {
                input.checked = platforms[platform].enabled !== false;
            }
        });
    }

    _updateQuickSettingsUI() {
        const settings = this._state.settings;

        const toggleNotifications = document.getElementById('toggle-notifications');
        if (toggleNotifications) {
            toggleNotifications.checked = settings.enableNotifications !== false;
        }

        const toggleConfirm = document.getElementById('toggle-confirm');
        if (toggleConfirm) {
            toggleConfirm.checked = settings.confirmBeforeApply === true;
        }
    }

    async _updateQuickSetting(key, value) {
        const settings = { ...this._state.settings, [key]: value };
        
        try {
            await this._sendToBackground({
                action: MessageActions.SET_SETTINGS,
                settings: { [key]: value }
            });
            
            this._state.settings = settings;
            this._showToast('设置已更新', 'success');
        } catch (error) {
            console.error('更新设置失败:', error);
            this._showToast('更新失败', 'error');
        }
    }

    async _saveSettings() {
        const settings = {
            enabled: document.getElementById('setting-enabled')?.checked,
            enableNotifications: document.getElementById('setting-notifications')?.checked,
            confirmBeforeApply: document.getElementById('setting-confirm')?.checked,
            maxApplicationsPerSession: parseInt(document.getElementById('setting-max-applications')?.value) || 50,
            applyDelay: parseInt(document.getElementById('setting-apply-delay')?.value) || 2000,
            elementWaitTimeout: parseInt(document.getElementById('setting-wait-timeout')?.value) || 10000,
            maxRetryCount: parseInt(document.getElementById('setting-max-retries')?.value) || 3,
            logLevel: document.getElementById('setting-log-level')?.value || 'INFO',
            platforms: {}
        };

        document.querySelectorAll('#platform-settings input[type="checkbox"]').forEach(input => {
            const platform = input.dataset.platform;
            settings.platforms[platform] = { enabled: input.checked };
        });

        try {
            const response = await this._sendToBackground({
                action: MessageActions.SET_SETTINGS,
                settings
            });

            if (response && response.success) {
                this._state.settings = settings;
                this._updateQuickSettingsUI();
                this._closeSettingsModal();
                this._showToast('设置已保存', 'success');
            }
        } catch (error) {
            console.error('保存设置失败:', error);
            this._showToast('保存失败', 'error');
        }
    }

    _openSettingsModal() {
        this._populateSettingsForm();
        document.getElementById('settings-modal')?.classList.remove('hidden');
    }

    _closeSettingsModal() {
        document.getElementById('settings-modal')?.classList.add('hidden');
    }

    async _loadStatistics() {
        try {
            const response = await this._sendToBackground({
                action: MessageActions.GET_ALL_STATISTICS
            });

            if (response && response.success) {
                this._state.statistics = response.data;
                this._updateStatisticsUI();
            }
        } catch (error) {
            console.error('加载统计失败:', error);
        }
    }

    _updateStatisticsUI() {
        const stats = this._state.statistics;

        const statTotal = document.getElementById('stat-total');
        if (statTotal) statTotal.textContent = stats.totalApplications || 0;

        const statSuccess = document.getElementById('stat-success');
        if (statSuccess) statSuccess.textContent = stats.successfulApplications || 0;

        const statFailed = document.getElementById('stat-failed');
        if (statFailed) statFailed.textContent = stats.failedApplications || 0;

        const statRate = document.getElementById('stat-rate');
        if (statRate) {
            const total = stats.totalApplications || 0;
            const success = stats.successfulApplications || 0;
            const rate = total > 0 ? ((success / total) * 100).toFixed(1) : 0;
            statRate.textContent = `${rate}%`;
        }

        this._renderPlatformStats();
        this._renderDateStats();
    }

    _renderPlatformStats() {
        const container = document.getElementById('platform-stats-list');
        if (!container) return;

        const byPlatform = this._state.statistics.byPlatform || {};
        const platforms = Object.keys(byPlatform);

        if (platforms.length === 0) {
            container.innerHTML = '<div class="empty-state small"><p>暂无平台数据</p></div>';
            return;
        }

        let html = '';
        platforms.forEach(platform => {
            const data = byPlatform[platform];
            const name = PlatformNames[platform] || platform;
            html += `
                <div class="platform-stat-item">
                    <span class="platform-name">${name}</span>
                    <span class="platform-counts">
                        成功: ${data.successful || 0} / 总计: ${data.total || 0}
                    </span>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    _renderDateStats() {
        const container = document.getElementById('date-stats-list');
        if (!container) return;

        const byDate = this._state.statistics.byDate || {};
        const dates = Object.keys(byDate).sort().reverse().slice(0, 7);

        if (dates.length === 0) {
            container.innerHTML = '<div class="empty-state small"><p>暂无趋势数据</p></div>';
            return;
        }

        let html = '';
        dates.forEach(date => {
            const data = byDate[date];
            html += `
                <div class="platform-stat-item">
                    <span class="platform-name">${date}</span>
                    <span class="platform-counts">
                        成功: ${data.successful || 0} / 总计: ${data.total || 0}
                    </span>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    async _loadBlacklist() {
        try {
            const response = await this._sendToBackground({
                action: MessageActions.GET_BLACKLIST
            });

            if (response && response.success) {
                this._state.blacklist = response.data;
                this._renderBlacklist();
            }
        } catch (error) {
            console.error('加载黑名单失败:', error);
        }
    }

    _renderBlacklist() {
        const container = document.getElementById('blacklist-items');
        if (!container) return;

        const type = this._state.currentBlacklistType;
        const items = this._state.blacklist[type] || [];

        if (items.length === 0) {
            container.innerHTML = '<div class="empty-state small"><p>黑名单为空</p></div>';
            return;
        }

        let html = '';
        items.forEach((item, index) => {
            html += `
                <div class="blacklist-item">
                    <span class="blacklist-item-value">${this._escapeHtml(item)}</span>
                    <button class="delete-btn" data-type="${type}" data-index="${index}" title="删除">
                        <svg viewBox="0 0 24 24" width="16" height="16">
                            <path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                        </svg>
                    </button>
                </div>
            `;
        });

        container.innerHTML = html;

        container.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const type = e.currentTarget.dataset.type;
                const index = parseInt(e.currentTarget.dataset.index);
                this._removeFromBlacklist(type, index);
            });
        });
    }

    async _addToBlacklist() {
        const input = document.getElementById('blacklist-input');
        if (!input) return;

        const value = input.value.trim();
        if (!value) {
            this._showToast('请输入内容', 'warning');
            return;
        }

        const type = this._state.currentBlacklistType;

        try {
            const response = await this._sendToBackground({
                action: MessageActions.ADD_TO_BLACKLIST,
                type,
                value
            });

            if (response && response.success && response.data.added) {
                this._state.blacklist[type].push(value);
                this._renderBlacklist();
                input.value = '';
                this._showToast('添加成功', 'success');
            } else {
                this._showToast('已存在或添加失败', 'warning');
            }
        } catch (error) {
            console.error('添加到黑名单失败:', error);
            this._showToast('添加失败', 'error');
        }
    }

    async _removeFromBlacklist(type, index) {
        const items = this._state.blacklist[type] || [];
        const value = items[index];
        if (!value) return;

        try {
            const response = await this._sendToBackground({
                action: MessageActions.REMOVE_FROM_BLACKLIST,
                type,
                value
            });

            if (response && response.success && response.data.removed) {
                this._state.blacklist[type].splice(index, 1);
                this._renderBlacklist();
                this._showToast('已删除', 'success');
            }
        } catch (error) {
            console.error('从黑名单删除失败:', error);
            this._showToast('删除失败', 'error');
        }
    }

    async _loadCustomRules() {
        try {
            const response = await this._sendToBackground({
                action: MessageActions.GET_CUSTOM_RULES
            });

            if (response && response.success) {
                this._state.customRules = response.data;
                this._renderCustomRules();
            }
        } catch (error) {
            console.error('加载自定义规则失败:', error);
        }
    }

    _renderCustomRules() {
        const container = document.getElementById('rules-list');
        if (!container) return;

        const rules = this._state.customRules.rules || [];

        if (rules.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" width="48" height="48">
                        <path fill="currentColor" d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
                    </svg>
                    <p>暂无自定义规则</p>
                </div>
            `;
            return;
        }

        let html = '';
        const typeNames = { selector: '选择器', text: '文本匹配', url: 'URL匹配' };
        
        rules.forEach(rule => {
            html += `
                <div class="rule-item">
                    <div class="rule-header">
                        <span class="rule-name">${this._escapeHtml(rule.name)}</span>
                        <span class="rule-type">${typeNames[rule.type] || rule.type}</span>
                    </div>
                    <div class="rule-content">${this._escapeHtml(rule.content)}</div>
                    <div class="rule-footer">
                        <label class="toggle-switch" style="width: 34px; height: 18px;">
                            <input type="checkbox" ${rule.enabled ? 'checked' : ''} data-rule-id="${rule.id}" />
                            <span class="toggle-slider" style="width: 34px; height: 18px;">
                                <span style="width: 14px; height: 14px; left: 2px; bottom: 2px;"></span>
                            </span>
                        </label>
                        <div class="rule-actions">
                            <button class="btn-text" data-rule-id="${rule.id}" data-action="edit">编辑</button>
                            <button class="btn-text" data-rule-id="${rule.id}" data-action="delete">删除</button>
                        </div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;

        container.querySelectorAll('input[type="checkbox"][data-rule-id]').forEach(input => {
            input.addEventListener('change', (e) => {
                const ruleId = e.target.dataset.ruleId;
                const enabled = e.target.checked;
                this._toggleRuleEnabled(ruleId, enabled);
            });
        });

        container.querySelectorAll('[data-action="edit"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const ruleId = e.currentTarget.dataset.ruleId;
                this._editRule(ruleId);
            });
        });

        container.querySelectorAll('[data-action="delete"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const ruleId = e.currentTarget.dataset.ruleId;
                this._confirmDeleteRule(ruleId);
            });
        });
    }

    _openRuleModal(rule = null) {
        const title = document.getElementById('rule-modal-title');
        if (title) {
            title.textContent = rule ? '编辑规则' : '新增规则';
        }

        const nameInput = document.getElementById('rule-name');
        const typeSelect = document.getElementById('rule-type');
        const contentTextarea = document.getElementById('rule-content');
        const enabledCheckbox = document.getElementById('rule-enabled');

        if (nameInput) nameInput.value = rule?.name || '';
        if (typeSelect) typeSelect.value = rule?.type || 'selector';
        if (contentTextarea) contentTextarea.value = rule?.content || '';
        if (enabledCheckbox) enabledCheckbox.checked = rule?.enabled !== false;

        this._state.editingRuleId = rule?.id || null;
        document.getElementById('rule-modal')?.classList.remove('hidden');
    }

    _closeRuleModal() {
        document.getElementById('rule-modal')?.classList.add('hidden');
        this._state.editingRuleId = null;
    }

    async _saveRule() {
        const name = document.getElementById('rule-name')?.value.trim();
        const type = document.getElementById('rule-type')?.value;
        const content = document.getElementById('rule-content')?.value.trim();
        const enabled = document.getElementById('rule-enabled')?.checked;

        if (!name) {
            this._showToast('请输入规则名称', 'warning');
            return;
        }

        if (!content) {
            this._showToast('请输入规则内容', 'warning');
            return;
        }

        const ruleData = { name, type, content, enabled };

        try {
            let response;
            if (this._state.editingRuleId) {
                response = await this._sendToBackground({
                    action: MessageActions.UPDATE_CUSTOM_RULE,
                    ruleId: this._state.editingRuleId,
                    updates: ruleData
                });
            } else {
                response = await this._sendToBackground({
                    action: MessageActions.ADD_CUSTOM_RULE,
                    rule: ruleData
                });
            }

            if (response && response.success) {
                await this._loadCustomRules();
                this._closeRuleModal();
                this._showToast(this._state.editingRuleId ? '规则已更新' : '规则已添加', 'success');
            }
        } catch (error) {
            console.error('保存规则失败:', error);
            this._showToast('保存失败', 'error');
        }
    }

    _editRule(ruleId) {
        const rules = this._state.customRules.rules || [];
        const rule = rules.find(r => r.id === ruleId);
        if (rule) {
            this._openRuleModal(rule);
        }
    }

    async _toggleRuleEnabled(ruleId, enabled) {
        try {
            await this._sendToBackground({
                action: MessageActions.UPDATE_CUSTOM_RULE,
                ruleId,
                updates: { enabled }
            });

            await this._loadCustomRules();
        } catch (error) {
            console.error('更新规则状态失败:', error);
            this._showToast('更新失败', 'error');
        }
    }

    _confirmDeleteRule(ruleId) {
        this._showConfirmModal('确定要删除这条规则吗？', () => {
            this._deleteRule(ruleId);
        });
    }

    async _deleteRule(ruleId) {
        try {
            const response = await this._sendToBackground({
                action: MessageActions.DELETE_CUSTOM_RULE,
                ruleId
            });

            if (response && response.success) {
                await this._loadCustomRules();
                this._showToast('规则已删除', 'success');
            }
        } catch (error) {
            console.error('删除规则失败:', error);
            this._showToast('删除失败', 'error');
        }
    }

    async _loadHistory() {
        try {
            const response = await this._sendToBackground({
                action: MessageActions.GET_ALL_HISTORY
            });

            if (response && response.success) {
                this._state.history = response.data.items || [];
                this._updateHistoryUI();
            }
        } catch (error) {
            console.error('加载历史失败:', error);
        }
    }

    _updateHistoryUI() {
        const container = document.getElementById('job-list');
        if (!container) return;

        const history = this._state.history.slice(0, 10);

        if (history.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" width="48" height="48">
                        <path fill="currentColor" d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
                    </svg>
                    <p>暂无投递记录</p>
                </div>
            `;
            return;
        }

        let html = '';
        history.forEach(item => {
            const statusClass = item.status === 'success' ? 'success' : 'failed';
            const statusText = item.status === 'success' ? '成功' : '失败';
            const time = new Date(item.timestamp).toLocaleString('zh-CN');
            
            html += `
                <div class="job-item">
                    <span class="job-title">${this._escapeHtml(item.platformName || '未知平台')} - ${time}</span>
                    <span class="job-status ${statusClass}">${statusText}</span>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    async _clearHistory() {
        this._showConfirmModal('确定要清空所有投递历史吗？', async () => {
            try {
                await this._sendToBackground({
                    action: MessageActions.CLEAR_HISTORY
                });

                await this._loadHistory();
                this._showToast('历史已清空', 'success');
            } catch (error) {
                console.error('清空历史失败:', error);
                this._showToast('清空失败', 'error');
            }
        });
    }

    _confirmResetAll() {
        this._showConfirmModal('确定要重置所有设置和数据吗？此操作不可恢复。', async () => {
            try {
                await this._sendToBackground({
                    action: MessageActions.RESET_ALL
                });

                await this._loadSettings();
                await this._loadStatistics();
                await this._loadBlacklist();
                await this._loadCustomRules();
                await this._loadHistory();
                
                this._showToast('已重置所有数据', 'success');
            } catch (error) {
                console.error('重置失败:', error);
                this._showToast('重置失败', 'error');
            }
        });
    }

    async _exportLogs() {
        try {
            const response = await this._sendToBackground({
                action: MessageActions.GET_LOGS
            });

            if (response && response.success) {
                const logs = response.data;
                const content = JSON.stringify(logs, null, 2);
                const blob = new Blob([content], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                
                const a = document.createElement('a');
                a.href = url;
                a.download = `jobapp_logs_${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

                this._showToast('日志已导出', 'success');
            }
        } catch (error) {
            console.error('导出日志失败:', error);
            this._showToast('导出失败', 'error');
        }
    }

    _showConfirmModal(message, callback) {
        const modal = document.getElementById('confirm-modal');
        const messageEl = document.getElementById('confirm-message');

        if (messageEl) {
            messageEl.textContent = message;
        }

        this._state.confirmCallback = callback;
        modal?.classList.remove('hidden');
    }

    _hideConfirmModal() {
        document.getElementById('confirm-modal')?.classList.add('hidden');
        this._state.confirmCallback = null;
    }

    _executeConfirmAction() {
        if (this._state.confirmCallback) {
            this._state.confirmCallback();
        }
        this._hideConfirmModal();
    }

    _sendToBackground(message) {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage(message, (response) => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve(response);
                }
            });
        });
    }

    _showToast(message, type = 'info') {
        const existingToast = document.querySelector('.toast');
        if (existingToast) {
            existingToast.remove();
        }

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);

        requestAnimationFrame(() => {
            toast.classList.add('show');
        });

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 2000);
    }

    _escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new PopupManager();
});
