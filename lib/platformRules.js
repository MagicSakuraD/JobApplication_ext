const PlatformType = {
    ZHIPIN: 'zhipin',
    ZHAOPIN: 'zhaopin',
    JOB51: 'job51',
    LAGOU: 'lagou',
    LIEPIN: 'liepin',
    UNKNOWN: 'unknown'
};

const PlatformNames = {
    [PlatformType.ZHIPIN]: 'BOSS直聘',
    [PlatformType.ZHAOPIN]: '智联招聘',
    [PlatformType.JOB51]: '前程无忧',
    [PlatformType.LAGOU]: '拉勾网',
    [PlatformType.LIEPIN]: '猎聘网',
    [PlatformType.UNKNOWN]: '未知平台'
};

const PageType = {
    JOB_LIST: 'job_list',
    JOB_DETAIL: 'job_detail',
    COMPANY_DETAIL: 'company_detail',
    SEARCH_RESULT: 'search_result',
    OTHER: 'other'
};

const PLATFORM_RULES = {
    [PlatformType.ZHIPIN]: {
        id: PlatformType.ZHIPIN,
        name: PlatformNames[PlatformType.ZHIPIN],
        enabled: true,
        version: '2.0',
        lastUpdated: '2024-01-01',
        
        domainPatterns: [
            'zhipin.com',
            'www.zhipin.com',
            'm.zhipin.com'
        ],
        
        pageTypeDetectors: {
            [PageType.JOB_LIST]: {
                urlPatterns: [
                    /^https?:\/\/(www\.)?zhipin\.com\/.*\/?\??/,
                    /^https?:\/\/(www\.)?zhipin\.com\/c\d+\/.*/
                ],
                selectors: [
                    '.job-list',
                    '.job-card-wrapper',
                    '.job-card-body'
                ]
            },
            [PageType.JOB_DETAIL]: {
                urlPatterns: [
                    /^https?:\/\/(www\.)?zhipin\.com\/job_detail\//,
                    /^https?:\/\/(www\.)?zhipin\.com\/.*\/job_detail\//
                ],
                selectors: [
                    '.job-detail-body',
                    '.job-detail-section',
                    '[class*="job-detail"]'
                ]
            }
        },
        
        selectors: {
            jobCards: {
                listPage: [
                    '.job-card-wrapper',
                    '.job-card-body',
                    '.job-list-item',
                    '[class*="job-card"]'
                ],
                searchPage: [
                    '.search-job-card',
                    '.job-card-wrapper'
                ]
            },
            
            applyButton: {
                primary: [
                    '.btn-start-chat',
                    '[class*="btn-start"]',
                    '[class*="chat-btn"]',
                    '.resume-btn',
                    '[class*="apply-btn"]'
                ],
                secondary: [
                    '.btn-add-list',
                    '[class*="collect-btn"]',
                    '[class*="favorite-btn"]'
                ],
                popup: [
                    '.dialog-footer .btn-primary',
                    '.modal-footer .btn-primary',
                    '[class*="confirm-btn"]'
                ]
            },
            
            jobInfo: {
                jobTitle: [
                    '.job-title',
                    '[class*="job-title"]',
                    '.name',
                    'h1'
                ],
                salary: [
                    '.salary',
                    '[class*="salary"]',
                    '.text-red'
                ],
                location: [
                    '.location',
                    '[class*="location"]',
                    '[class*="area"]'
                ],
                experience: [
                    '.experience',
                    '[class*="experience"]',
                    '[class*="exp-"]'
                ],
                education: [
                    '.education',
                    '[class*="education"]',
                    '[class*="edu-"]'
                ]
            },
            
            companyInfo: {
                companyName: [
                    '.company-name',
                    '[class*="company-name"]',
                    '.company-text h3',
                    '.info-name'
                ],
                companySize: [
                    '.company-size',
                    '[class*="company-size"]',
                    '[class*="scale"]'
                ],
                companyType: [
                    '.company-type',
                    '[class*="company-type"]',
                    '[class*="industry"]'
                ]
            },
            
            popupElements: {
                modal: [
                    '.dialog-wrapper',
                    '.modal-wrapper',
                    '[class*="popup"]',
                    '[class*="modal"]',
                    '[class*="dialog"]'
                ],
                closeButton: [
                    '.dialog-close',
                    '.modal-close',
                    '[class*="close-btn"]',
                    '.icon-close'
                ],
                confirmButton: [
                    '.btn-primary',
                    '[class*="confirm"]',
                    '[class*="sure"]',
                    '.dialog-footer button:first-child'
                ],
                cancelButton: [
                    '.btn-default',
                    '[class*="cancel"]',
                    '.dialog-footer button:last-child'
                ]
            },
            
            formElements: {
                resumeSelect: [
                    '.resume-select',
                    '[class*="resume"] select',
                    '#resumeSelect'
                ],
                inputFields: [
                    'input[type="text"]',
                    'input[type="hidden"]',
                    'textarea'
                ],
                checkbox: [
                    'input[type="checkbox"]',
                    '[class*="checkbox"]'
                ]
            }
        },
        
        behaviors: {
            applyFlow: [
                {
                    step: 'find_apply_button',
                    action: 'click',
                    waitFor: 'popup'
                },
                {
                    step: 'wait_for_popup',
                    action: 'wait',
                    timeout: 5000
                },
                {
                    step: 'confirm_apply',
                    action: 'click',
                    selectorType: 'confirmButton'
                }
            ],
            
            autoScroll: {
                enabled: true,
                scrollDelay: 800,
                maxScrolls: 50,
                stableThreshold: 2000
            },
            
            delays: {
                afterClick: 1000,
                afterScroll: 500,
                waitForElement: 100,
                popupWait: 3000
            }
        },
        
        textPatterns: {
            applyButtons: [
                '立即沟通',
                '沟通',
                '投简历',
                '投递',
                '申请职位',
                '立即申请',
                '一键投递',
                '聊一聊'
            ],
            collectButtons: [
                '收藏',
                '加入收藏',
                '收藏职位',
                '关注'
            ],
            successMessages: [
                '投递成功',
                '申请成功',
                '已发送',
                '沟通成功',
                '已投递'
            ],
            errorMessages: [
                '投递失败',
                '申请失败',
                '请先完善简历',
                '请登录',
                '验证码'
            ]
        }
    },
    
    [PlatformType.ZHAOPIN]: {
        id: PlatformType.ZHAOPIN,
        name: PlatformNames[PlatformType.ZHAOPIN],
        enabled: true,
        version: '2.0',
        lastUpdated: '2024-01-01',
        
        domainPatterns: [
            'zhaopin.com',
            'www.zhaopin.com',
            'm.zhaopin.com',
            'xiaoyuan.zhaopin.com'
        ],
        
        pageTypeDetectors: {
            [PageType.JOB_LIST]: {
                urlPatterns: [
                    /^https?:\/\/(www\.)?zhaopin\.com\/\//,
                    /^https?:\/\/(www\.)?zhaopin\.com\/sou\//,
                    /^https?:\/\/xiaoyuan\.zhaopin\.com\/\//
                ],
                selectors: [
                    '.joblist-box',
                    '.job-item',
                    '[class*="job-item"]'
                ]
            },
            [PageType.JOB_DETAIL]: {
                urlPatterns: [
                    /^https?:\/\/(www\.)?zhaopin\.com\/job_detail\//,
                    /^https?:\/\/xiaoyuan\.zhaopin\.com\/job_detail\//
                ],
                selectors: [
                    '.job-detail-box',
                    '.job-detail-header',
                    '[class*="job-detail"]'
                ]
            }
        },
        
        selectors: {
            jobCards: {
                listPage: [
                    '.job-item',
                    '.joblist-box__item',
                    '[class*="job-item"]'
                ]
            },
            
            applyButton: {
                primary: [
                    '.btn-apply',
                    '[class*="apply-btn"]',
                    '[class*="投递"]',
                    '.resume-apply-btn',
                    '#applyJobBtn'
                ],
                popup: [
                    '.pop-sure',
                    '[class*="sure-btn"]',
                    '[class*="confirm-btn"]'
                ]
            },
            
            jobInfo: {
                jobTitle: [
                    '.job-title',
                    '.info-h3 h1',
                    '[class*="job-title"]'
                ],
                salary: [
                    '.salary',
                    '[class*="salary"]',
                    '.money'
                ],
                location: [
                    '.address',
                    '[class*="address"]',
                    '[class*="location"]'
                ],
                experience: [
                    '.experience',
                    '[class*="experience"]'
                ],
                education: [
                    '.education',
                    '[class*="education"]'
                ]
            },
            
            companyInfo: {
                companyName: [
                    '.company-name',
                    '.company h3',
                    '[class*="company-name"]'
                ],
                companySize: [
                    '.company-size',
                    '[class*="company-size"]'
                ],
                companyType: [
                    '.company-type',
                    '[class*="company-type"]'
                ]
            },
            
            popupElements: {
                modal: [
                    '.popup-box',
                    '.pop-box',
                    '[class*="popup"]',
                    '[class*="modal"]'
                ],
                closeButton: [
                    '.pop-close',
                    '[class*="close-btn"]'
                ],
                confirmButton: [
                    '.pop-sure',
                    '[class*="sure"]',
                    '[class*="confirm"]'
                ],
                cancelButton: [
                    '.pop-cancel',
                    '[class*="cancel"]'
                ]
            }
        },
        
        behaviors: {
            applyFlow: [
                {
                    step: 'find_apply_button',
                    action: 'click',
                    waitFor: 'popup'
                },
                {
                    step: 'wait_for_popup',
                    action: 'wait',
                    timeout: 5000
                },
                {
                    step: 'confirm_apply',
                    action: 'click',
                    selectorType: 'confirmButton'
                }
            ],
            
            autoScroll: {
                enabled: true,
                scrollDelay: 1000,
                maxScrolls: 50,
                stableThreshold: 2500
            },
            
            delays: {
                afterClick: 1500,
                afterScroll: 800,
                waitForElement: 150,
                popupWait: 3500
            }
        },
        
        textPatterns: {
            applyButtons: [
                '立即投递',
                '投递',
                '申请职位',
                '一键投递',
                '投简历'
            ],
            collectButtons: [
                '收藏',
                '关注',
                '加入收藏'
            ],
            successMessages: [
                '投递成功',
                '申请成功',
                '已投递',
                '投递完成'
            ],
            errorMessages: [
                '投递失败',
                '请完善简历',
                '请先登录'
            ]
        }
    },
    
    [PlatformType.JOB51]: {
        id: PlatformType.JOB51,
        name: PlatformNames[PlatformType.JOB51],
        enabled: true,
        version: '2.0',
        lastUpdated: '2024-01-01',
        
        domainPatterns: [
            '51job.com',
            'www.51job.com',
            'm.51job.com',
            'jobs.51job.com'
        ],
        
        pageTypeDetectors: {
            [PageType.JOB_LIST]: {
                urlPatterns: [
                    /^https?:\/\/(www\.)?51job\.com\/sc\//,
                    /^https?:\/\/jobs\.51job\.com\//,
                    /^https?:\/\/(www\.)?51job\.com\/all\//
                ],
                selectors: [
                    '.j_joblist',
                    '.joblist',
                    '.resultlist'
                ]
            },
            [PageType.JOB_DETAIL]: {
                urlPatterns: [
                    /^https?:\/\/jobs\.51job\.com\/.*\/,
                    /^https?:\/\/(www\.)?51job\.com\/job\/.*/
                ],
                selectors: [
                    '.tCompany',
                    '.tHeader',
                    '.j_tag'
                ]
            }
        },
        
        selectors: {
            jobCards: {
                listPage: [
                    '.e',
                    '.j_joblist div',
                    '.joblist-item'
                ]
            },
            
            applyButton: {
                primary: [
                    '.p_but',
                    '.btn_apply',
                    '[class*="apply"]',
                    '[onclick*="apply"]'
                ],
                popup: [
                    '.sure',
                    '[class*="confirm"]'
                ]
            },
            
            jobInfo: {
                jobTitle: [
                    '.tHeader h1',
                    '.tHeader_top h1',
                    '[class*="job-title"]'
                ],
                salary: [
                    '.tHeader .c_red',
                    '[class*="salary"]',
                    '.welfare-tab-box span:first-child'
                ],
                location: [
                    '.tHeader_top .fp',
                    '[class*="location"]'
                ],
                experience: [
                    '[class*="experience"]',
                    '.msg ltype'
                ],
                education: [
                    '[class*="education"]',
                    '.msg ltype'
                ]
            },
            
            companyInfo: {
                companyName: [
                    '.tCompany .com_name',
                    '.tHeader .cname',
                    '[class*="company-name"]'
                ],
                companySize: [
                    '.com_tag',
                    '[class*="company-size"]'
                ],
                companyType: [
                    '.com_type',
                    '[class*="company-type"]'
                ]
            },
            
            popupElements: {
                modal: [
                    '.div_apply',
                    '[class*="popup"]',
                    '[class*="modal"]'
                ],
                closeButton: [
                    '.close',
                    '[class*="close-btn"]'
                ],
                confirmButton: [
                    '.sure',
                    '[class*="confirm"]',
                    '[class*="sure"]'
                ],
                cancelButton: [
                    '.cancel',
                    '[class*="cancel"]'
                ]
            }
        },
        
        behaviors: {
            applyFlow: [
                {
                    step: 'find_apply_button',
                    action: 'click',
                    waitFor: 'popup'
                },
                {
                    step: 'wait_for_popup',
                    action: 'wait',
                    timeout: 6000
                },
                {
                    step: 'confirm_apply',
                    action: 'click',
                    selectorType: 'confirmButton'
                }
            ],
            
            autoScroll: {
                enabled: true,
                scrollDelay: 1200,
                maxScrolls: 50,
                stableThreshold: 3000
            },
            
            delays: {
                afterClick: 1500,
                afterScroll: 1000,
                waitForElement: 200,
                popupWait: 4000
            }
        },
        
        textPatterns: {
            applyButtons: [
                '申请职位',
                '立即申请',
                '投递',
                '一键投递',
                '投简历'
            ],
            collectButtons: [
                '收藏',
                '关注'
            ],
            successMessages: [
                '申请成功',
                '投递成功',
                '已申请'
            ],
            errorMessages: [
                '申请失败',
                '请完善简历',
                '请先登录'
            ]
        }
    },
    
    [PlatformType.LAGOU]: {
        id: PlatformType.LAGOU,
        name: PlatformNames[PlatformType.LAGOU],
        enabled: true,
        version: '2.0',
        lastUpdated: '2024-01-01',
        
        domainPatterns: [
            'lagou.com',
            'www.lagou.com',
            'm.lagou.com'
        ],
        
        pageTypeDetectors: {
            [PageType.JOB_LIST]: {
                urlPatterns: [
                    /^https?:\/\/(www\.)?lagou\.com\/zhaopin\//,
                    /^https?:\/\/(www\.)?lagou\.com\/gongsi\//
                ],
                selectors: [
                    '.item_con_list',
                    '.list_item_top',
                    '.position_list'
                ]
            },
            [PageType.JOB_DETAIL]: {
                urlPatterns: [
                    /^https?:\/\/(www\.)?lagou\.com\/jobs\/.*\.html/,
                    /^https?:\/\/(www\.)?lagou\.com\/jobs\/\d+\/.*/
                ],
                selectors: [
                    '.position-content-l',
                    '.job-detail',
                    '.company-content'
                ]
            }
        },
        
        selectors: {
            jobCards: {
                listPage: [
                    '.con_list_item',
                    '.list_item_top',
                    '.position_item'
                ]
            },
            
            applyButton: {
                primary: [
                    '.s_position',
                    '[class*="apply"]',
                    '[class*="投递"]',
                    '.btn-apply'
                ],
                popup: [
                    '.dialog-footer .btn-primary',
                    '[class*="confirm-btn"]'
                ]
            },
            
            jobInfo: {
                jobTitle: [
                    '.job-name',
                    '.position-head-wrap h1',
                    '[class*="job-name"]'
                ],
                salary: [
                    '.salary',
                    '[class*="salary"]',
                    '.money'
                ],
                location: [
                    '.work_addr',
                    '[class*="location"]',
                    '[class*="addr"]'
                ],
                experience: [
                    '[class*="experience"]',
                    '.job_request span'
                ],
                education: [
                    '[class*="education"]',
                    '.job_request span'
                ]
            },
            
            companyInfo: {
                companyName: [
                    '.company',
                    '.company_name',
                    '[class*="company-name"]'
                ],
                companySize: [
                    '.industry',
                    '[class*="company-size"]'
                ],
                companyType: [
                    '.company-label',
                    '[class*="company-type"]'
                ]
            },
            
            popupElements: {
                modal: [
                    '.body-container',
                    '[class*="dialog"]',
                    '[class*="modal"]'
                ],
                closeButton: [
                    '.icon-close',
                    '[class*="close-btn"]'
                ],
                confirmButton: [
                    '.btn-primary',
                    '[class*="confirm"]'
                ],
                cancelButton: [
                    '.btn-default',
                    '[class*="cancel"]'
                ]
            }
        },
        
        behaviors: {
            applyFlow: [
                {
                    step: 'find_apply_button',
                    action: 'click',
                    waitFor: 'popup'
                },
                {
                    step: 'wait_for_popup',
                    action: 'wait',
                    timeout: 5000
                },
                {
                    step: 'confirm_apply',
                    action: 'click',
                    selectorType: 'confirmButton'
                }
            ],
            
            autoScroll: {
                enabled: true,
                scrollDelay: 1000,
                maxScrolls: 50,
                stableThreshold: 2500
            },
            
            delays: {
                afterClick: 1200,
                afterScroll: 800,
                waitForElement: 150,
                popupWait: 3500
            }
        },
        
        textPatterns: {
            applyButtons: [
                '投递简历',
                '立即投递',
                '申请',
                '投简历'
            ],
            collectButtons: [
                '收藏',
                '关注',
                '收藏职位'
            ],
            successMessages: [
                '投递成功',
                '申请成功',
                '已投递'
            ],
            errorMessages: [
                '投递失败',
                '请完善简历',
                '请登录'
            ]
        }
    },
    
    [PlatformType.LIEPIN]: {
        id: PlatformType.LIEPIN,
        name: PlatformNames[PlatformType.LIEPIN],
        enabled: true,
        version: '2.0',
        lastUpdated: '2024-01-01',
        
        domainPatterns: [
            'liepin.com',
            'www.liepin.com',
            'm.liepin.com'
        ],
        
        pageTypeDetectors: {
            [PageType.JOB_LIST]: {
                urlPatterns: [
                    /^https?:\/\/(www\.)?liepin\.com\/zhaopin\//,
                    /^https?:\/\/(www\.)?liepin\.com\/\w+\/\//
                ],
                selectors: [
                    '.job-list-box',
                    '.job-card-list',
                    '.so-job-result'
                ]
            },
            [PageType.JOB_DETAIL]: {
                urlPatterns: [
                    /^https?:\/\/(www\.)?liepin\.com\/job\/.*\.shtml/,
                    /^https?:\/\/(www\.)?liepin\.com\/job\/\d+\//
                ],
                selectors: [
                    '.job-detail-title',
                    '.job-detail-info',
                    '.company-info'
                ]
            }
        },
        
        selectors: {
            jobCards: {
                listPage: [
                    '.job-card-pc',
                    '.job-card-item',
                    '.job-item'
                ]
            },
            
            applyButton: {
                primary: [
                    '.btn-apply',
                    '[class*="apply-btn"]',
                    '[class*="投递"]',
                    '.resume-apply'
                ],
                popup: [
                    '.modal-footer .btn-primary',
                    '[class*="confirm-btn"]'
                ]
            },
            
            jobInfo: {
                jobTitle: [
                    '.job-title',
                    '.job-detail-title h1',
                    '[class*="job-title"]'
                ],
                salary: [
                    '.job-salary',
                    '[class*="salary"]',
                    '.salary'
                ],
                location: [
                    '.job-addr',
                    '[class*="location"]',
                    '[class*="addr"]'
                ],
                experience: [
                    '[class*="experience"]',
                    '.job-qualifications span'
                ],
                education: [
                    '[class*="education"]',
                    '.job-qualifications span'
                ]
            },
            
            companyInfo: {
                companyName: [
                    '.company-name',
                    '.job-company-info h3',
                    '[class*="company-name"]'
                ],
                companySize: [
                    '.company-size',
                    '[class*="company-size"]'
                ],
                companyType: [
                    '.company-industry',
                    '[class*="company-type"]'
                ]
            },
            
            popupElements: {
                modal: [
                    '.modal',
                    '[class*="modal"]',
                    '[class*="dialog"]'
                ],
                closeButton: [
                    '.modal-close',
                    '[class*="close-btn"]'
                ],
                confirmButton: [
                    '.btn-primary',
                    '[class*="confirm"]'
                ],
                cancelButton: [
                    '.btn-default',
                    '[class*="cancel"]'
                ]
            }
        },
        
        behaviors: {
            applyFlow: [
                {
                    step: 'find_apply_button',
                    action: 'click',
                    waitFor: 'popup'
                },
                {
                    step: 'wait_for_popup',
                    action: 'wait',
                    timeout: 5000
                },
                {
                    step: 'confirm_apply',
                    action: 'click',
                    selectorType: 'confirmButton'
                }
            ],
            
            autoScroll: {
                enabled: true,
                scrollDelay: 1000,
                maxScrolls: 50,
                stableThreshold: 2500
            },
            
            delays: {
                afterClick: 1200,
                afterScroll: 800,
                waitForElement: 150,
                popupWait: 3500
            }
        },
        
        textPatterns: {
            applyButtons: [
                '立即投递',
                '投递简历',
                '申请职位',
                '一键投递'
            ],
            collectButtons: [
                '收藏',
                '关注',
                '收藏职位'
            ],
            successMessages: [
                '投递成功',
                '申请成功',
                '已投递'
            ],
            errorMessages: [
                '投递失败',
                '请完善简历',
                '请登录'
            ]
        }
    }
};

class PlatformRuleManager {
    constructor() {
        this._customRules = new Map();
        this._initialized = false;
    }

    async init() {
        if (this._initialized) return;
        this._initialized = true;
    }

    detectPlatform(url) {
        if (!url) return PlatformType.UNKNOWN;
        
        try {
            const urlObj = new URL(url);
            const hostname = urlObj.hostname;
            
            for (const [platformId, rules] of Object.entries(PLATFORM_RULES)) {
                for (const pattern of rules.domainPatterns) {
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

    getPlatformRules(platformId) {
        return PLATFORM_RULES[platformId] || null;
    }

    getPlatformName(platformId) {
        return PlatformNames[platformId] || PlatformNames[PlatformType.UNKNOWN];
    }

    getAllPlatforms() {
        return Object.values(PLATFORM_RULES);
    }

    getEnabledPlatforms() {
        return Object.values(PLATFORM_RULES).filter(p => p.enabled);
    }

    detectPageType(url, document = null) {
        const platformId = this.detectPlatform(url);
        if (platformId === PlatformType.UNKNOWN) {
            return PageType.OTHER;
        }
        
        const rules = this.getPlatformRules(platformId);
        if (!rules || !rules.pageTypeDetectors) {
            return PageType.OTHER;
        }
        
        for (const [pageType, detector] of Object.entries(rules.pageTypeDetectors)) {
            if (detector.urlPatterns) {
                for (const pattern of detector.urlPatterns) {
                    if (pattern.test(url)) {
                        return pageType;
                    }
                }
            }
            
            if (document && detector.selectors) {
                for (const selector of detector.selectors) {
                    if (document.querySelector(selector)) {
                        return pageType;
                    }
                }
            }
        }
        
        return PageType.OTHER;
    }

    getSelectors(platformId, selectorType, subType = null) {
        const rules = this.getPlatformRules(platformId);
        if (!rules) return [];
        
        if (!rules.selectors) return [];
        
        const selectorGroup = rules.selectors[selectorType];
        if (!selectorGroup) return [];
        
        if (subType && typeof selectorGroup === 'object' && !Array.isArray(selectorGroup)) {
            return selectorGroup[subType] || [];
        }
        
        if (Array.isArray(selectorGroup)) {
            return selectorGroup;
        }
        
        return [];
    }

    getApplyButtonSelectors(platformId) {
        return this.getSelectors(platformId, 'applyButton', 'primary');
    }

    getPopupConfirmSelectors(platformId) {
        return this.getSelectors(platformId, 'applyButton', 'popup');
    }

    getJobCardSelectors(platformId, pageType = PageType.JOB_LIST) {
        const subType = pageType === PageType.SEARCH_RESULT ? 'searchPage' : 'listPage';
        return this.getSelectors(platformId, 'jobCards', subType);
    }

    getPopupSelectors(platformId) {
        const modalSelectors = this.getSelectors(platformId, 'popupElements', 'modal');
        const closeSelectors = this.getSelectors(platformId, 'popupElements', 'closeButton');
        const confirmSelectors = this.getSelectors(platformId, 'popupElements', 'confirmButton');
        const cancelSelectors = this.getSelectors(platformId, 'popupElements', 'cancelButton');
        
        return {
            modal: modalSelectors,
            close: closeSelectors,
            confirm: confirmSelectors,
            cancel: cancelSelectors
        };
    }

    getTextPatterns(platformId, patternType) {
        const rules = this.getPlatformRules(platformId);
        if (!rules || !rules.textPatterns) return [];
        return rules.textPatterns[patternType] || [];
    }

    getBehaviors(platformId) {
        const rules = this.getPlatformRules(platformId);
        return rules?.behaviors || null;
    }

    getDelays(platformId) {
        const behaviors = this.getBehaviors(platformId);
        return behaviors?.delays || {
            afterClick: 1000,
            afterScroll: 500,
            waitForElement: 100,
            popupWait: 3000
        };
    }

    getApplyFlow(platformId) {
        const behaviors = this.getBehaviors(platformId);
        return behaviors?.applyFlow || [
            { step: 'find_apply_button', action: 'click', waitFor: 'popup' },
            { step: 'wait_for_popup', action: 'wait', timeout: 5000 },
            { step: 'confirm_apply', action: 'click', selectorType: 'confirmButton' }
        ];
    }

    getAutoScrollConfig(platformId) {
        const behaviors = this.getBehaviors(platformId);
        return behaviors?.autoScroll || {
            enabled: true,
            scrollDelay: 800,
            maxScrolls: 50,
            stableThreshold: 2000
        };
    }

    addCustomRule(platformId, rule) {
        if (!this._customRules.has(platformId)) {
            this._customRules.set(platformId, []);
        }
        this._customRules.get(platformId).push({
            id: 'custom_' + Date.now(),
            ...rule,
            createdAt: new Date().toISOString()
        });
    }

    getCustomRules(platformId) {
        return this._customRules.get(platformId) || [];
    }

    matchButtonText(platformId, buttonText) {
        if (!buttonText) return false;
        
        const applyPatterns = this.getTextPatterns(platformId, 'applyButtons');
        const collectPatterns = this.getTextPatterns(platformId, 'collectButtons');
        
        const text = buttonText.trim().toLowerCase();
        
        for (const pattern of applyPatterns) {
            if (text.includes(pattern.toLowerCase())) {
                return { type: 'apply', match: pattern };
            }
        }
        
        for (const pattern of collectPatterns) {
            if (text.includes(pattern.toLowerCase())) {
                return { type: 'collect', match: pattern };
            }
        }
        
        return null;
    }

    isSuccessMessage(platformId, message) {
        if (!message) return false;
        
        const successPatterns = this.getTextPatterns(platformId, 'successMessages');
        const msg = message.toLowerCase();
        
        return successPatterns.some(pattern => msg.includes(pattern.toLowerCase()));
    }

    isErrorMessage(platformId, message) {
        if (!message) return false;
        
        const errorPatterns = this.getTextPatterns(platformId, 'errorMessages');
        const msg = message.toLowerCase();
        
        return errorPatterns.some(pattern => msg.includes(pattern.toLowerCase()));
    }
}

const globalRuleManager = new PlatformRuleManager();

const PlatformRulesWrapper = {
    PlatformType,
    PlatformNames,
    PageType,
    PLATFORM_RULES,
    PlatformRuleManager,
    
    init: () => globalRuleManager.init(),
    detectPlatform: (url) => globalRuleManager.detectPlatform(url),
    getPlatformRules: (platformId) => globalRuleManager.getPlatformRules(platformId),
    getPlatformName: (platformId) => globalRuleManager.getPlatformName(platformId),
    getAllPlatforms: () => globalRuleManager.getAllPlatforms(),
    getEnabledPlatforms: () => globalRuleManager.getEnabledPlatforms(),
    detectPageType: (url, document) => globalRuleManager.detectPageType(url, document),
    getSelectors: (platformId, selectorType, subType) => 
        globalRuleManager.getSelectors(platformId, selectorType, subType),
    getApplyButtonSelectors: (platformId) => 
        globalRuleManager.getApplyButtonSelectors(platformId),
    getPopupConfirmSelectors: (platformId) => 
        globalRuleManager.getPopupConfirmSelectors(platformId),
    getJobCardSelectors: (platformId, pageType) => 
        globalRuleManager.getJobCardSelectors(platformId, pageType),
    getPopupSelectors: (platformId) => 
        globalRuleManager.getPopupSelectors(platformId),
    getTextPatterns: (platformId, patternType) => 
        globalRuleManager.getTextPatterns(platformId, patternType),
    getBehaviors: (platformId) => 
        globalRuleManager.getBehaviors(platformId),
    getDelays: (platformId) => 
        globalRuleManager.getDelays(platformId),
    getApplyFlow: (platformId) => 
        globalRuleManager.getApplyFlow(platformId),
    getAutoScrollConfig: (platformId) => 
        globalRuleManager.getAutoScrollConfig(platformId),
    addCustomRule: (platformId, rule) => 
        globalRuleManager.addCustomRule(platformId, rule),
    getCustomRules: (platformId) => 
        globalRuleManager.getCustomRules(platformId),
    matchButtonText: (platformId, buttonText) => 
        globalRuleManager.matchButtonText(platformId, buttonText),
    isSuccessMessage: (platformId, message) => 
        globalRuleManager.isSuccessMessage(platformId, message),
    isErrorMessage: (platformId, message) => 
        globalRuleManager.isErrorMessage(platformId, message)
};

export default PlatformRulesWrapper;
