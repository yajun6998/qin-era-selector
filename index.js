(() => {
    'use strict';

    const MODULE = 'qin-era-selector';
    const META_KEY = 'qinEraSelector';
    const ERAS = {
        '1': { title: '壹·邯郸幼质', range: '前259—前251年', ages: '嬴政1—8岁' },
        '2': { title: '贰·咸阳宫闱', range: '前250—前239年', ages: '嬴政9—20岁' },
        '3': { title: '叁·雍城加冠', range: '前238—前231年', ages: '嬴政21—28岁' },
        '4': { title: '肆·兼并六国', range: '前230—前222年', ages: '嬴政29—37岁' },
        '5': { title: '伍·称始皇帝', range: '前221—前215年', ages: '嬴政38—44岁' },
        '6': { title: '陆·巡幸沙丘', range: '前214—前210年', ages: '嬴政45—49岁' },
    };

    function getEraFromElement(element) {
        const button = element.closest('[data-era]');
        if (!button) return null;
        const id = String(button.dataset.era || '').trim();
        return ERAS[id] ? { id, ...ERAS[id] } : null;
    }

    function getCurrentSelection() {
        const context = globalThis.SillyTavern?.getContext?.();
        return context?.chatMetadata?.[META_KEY] || null;
    }

    function paintSelection() {
        const selection = getCurrentSelection();
        document.querySelectorAll('[data-era]').forEach((button) => {
            const selected = Boolean(selection && String(button.dataset.era) === String(selection.id));
            button.classList.toggle('qin-era-selected', selected);
            button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
    }

    async function selectEra(era) {
        const context = globalThis.SillyTavern?.getContext?.();
        if (!context?.chatMetadata) {
            console.warn('[嬴政时序选择器] 当前酒馆上下文尚未准备好。');
            return;
        }
        context.chatMetadata[META_KEY] = {
            id: era.id,
            title: era.title,
            range: era.range,
            ages: era.ages,
            selectedAt: Date.now(),
        };
        if (typeof context.saveMetadata === 'function') {
            await context.saveMetadata();
        }
        paintSelection();
        console.info(`[嬴政时序选择器] 已选择：${era.title}（${era.range}）`);
    }

    function onDocumentClick(event) {
        const era = getEraFromElement(event.target);
        if (!era) return;
        event.preventDefault();
        event.stopPropagation();
        selectEra(era).catch((error) => console.error('[嬴政时序选择器] 保存选择失败：', error));
    }

    globalThis.qinEraSelectorInterceptor = async function (chat) {
        const selection = getCurrentSelection();
        if (!selection || !ERAS[String(selection.id)] || !Array.isArray(chat) || chat.length === 0) return;

        // 把所选时序附加到本次最新用户消息，确保模型实际收到；不要求玩家手动输入。
        let lastUser = null;
        for (let i = chat.length - 1; i >= 0; i--) {
            if (chat[i]?.is_user) {
                lastUser = chat[i];
                break;
            }
        }
        if (!lastUser || typeof lastUser.mes !== 'string') return;

        const marker = `【本局时序：${selection.title}；年份范围：${selection.range}；对应年龄：${selection.ages}。若玩家未指定具体年份，请在此范围内自行选择合理年份；若玩家指定了范围内年份，优先采用。不得擅自替玩家决定身份、出身或行为。】`;
        if (!lastUser.mes.includes('【本局时序：')) {
            lastUser.mes = `${lastUser.mes}\n\n${marker}`;
        }
    };

    globalThis.qinEraSelectorInit = function () {
        if (document.documentElement.dataset.qinEraSelectorBound === '1') return;
        document.documentElement.dataset.qinEraSelectorBound = '1';
        document.addEventListener('click', onDocumentClick, true);
        paintSelection();

        // 酒馆切换聊天时，重新读取当前聊天各自保存的时序状态。
        const observer = new MutationObserver(() => paintSelection());
        observer.observe(document.body, { childList: true, subtree: true });
        console.info('[嬴政时序选择器] 已启用。请点击开场中的 data-era 时序按钮进行选择。');
    };
})();
