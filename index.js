
const MODULE_KEY = 'qinEraSelector';

const ERAS = {
    '1': {
        title: '壹·邯郸幼质',
        range: '前259—前251年',
        ages: '嬴政1—8岁',
    },
    '2': {
        title: '贰·咸阳宫闱',
        range: '前250—前239年',
        ages: '嬴政9—20岁',
    },
    '3': {
        title: '叁·雍城加冠',
        range: '前238—前231年',
        ages: '嬴政21—28岁',
    },
    '4': {
        title: '肆·兼并六国',
        range: '前230—前222年',
        ages: '嬴政29—37岁',
    },
    '5': {
        title: '伍·称始皇帝',
        range: '前221—前215年',
        ages: '嬴政38—44岁',
    },
    '6': {
        title: '陆·巡幸沙丘',
        range: '前214—前210年',
        ages: '嬴政45—49岁',
    },
};

function getContext() {
    return globalThis.SillyTavern?.getContext?.();
}

function getSelection() {
    return getContext()?.chatMetadata?.[MODULE_KEY] ?? null;
}

function paintSelection() {
    const selection = getSelection();

    document.querySelectorAll('[data-era]').forEach((button) => {
        const selected = Boolean(
            selection &&
            String(button.dataset.era) === String(selection.id)
        );

        button.classList.toggle('qin-era-selected', selected);
        button.setAttribute('aria-pressed', String(selected));
    });
}

async function selectEra(id) {
    const era = ERAS[id];
    const context = getContext();

    if (!era || !context?.chatMetadata) {
        console.warn('[嬴政时序选择器] 当前聊天上下文尚未准备好。');
        return;
    }

    context.chatMetadata[MODULE_KEY] = {
        id,
        title: era.title,
        range: era.range,
        ages: era.ages,
    };

    if (typeof context.saveMetadata === 'function') {
        await context.saveMetadata();
    }

    paintSelection();

    console.info(
        `[嬴政时序选择器] 已选择：${era.title}（${era.range}）`
    );
}

function handleDocumentClick(event) {
    const target = event.target instanceof Element
        ? event.target.closest('[data-era]')
        : null;

    if (!target) return;

    const id = String(target.dataset.era || '');

    if (!ERAS[id]) return;

    event.preventDefault();
    event.stopPropagation();

    selectEra(id).catch((error) => {
        console.error('[嬴政时序选择器] 保存选择失败：', error);
    });
}

globalThis.qinEraSelectorInterceptor = async function (chat) {
    const selection = getSelection();

    if (
        !selection ||
        !ERAS[String(selection.id)] ||
        !Array.isArray(chat) ||
        chat.length === 0
    ) {
        return;
    }

    // 找到本次上下文中最后一条玩家消息。
    let lastUserMessage = null;

    for (let i = chat.length - 1; i >= 0; i--) {
        if (chat[i]?.is_user) {
            lastUserMessage = chat[i];
            break;
        }
    }

    if (!lastUserMessage || typeof lastUserMessage.mes !== 'string') {
        return;
    }

    // 避免重复附加。
    if (lastUserMessage.mes.includes('【本局时序约束】')) {
        return;
    }

    const instruction = [
        '【本局时序约束】',
        `当前选择：${selection.title}`,
        `历史年份范围：${selection.range}`,
        `嬴政年龄范围：${selection.ages}`,
        '请严格遵守以上时代与年龄范围。',
        '如果玩家没有指定具体年份，请在该范围内自行选择合理年份。',
        '如果玩家指定了范围内的年份，优先采用玩家指定的年份。',
        '不得擅自替玩家决定身份、出身、行为或选择。',
        '以上内容是本局持续有效的时序设定。',
    ].join('\n');

    lastUserMessage.mes += `\n\n${instruction}`;
};

export function onActivate() {
    if (document.documentElement.dataset.qinEraSelectorBound === '1') {
        return;
    }

    document.documentElement.dataset.qinEraSelectorBound = '1';

    document.addEventListener('click', handleDocumentClick, true);

    paintSelection();

    // 聊天内容重新渲染时，恢复按钮选中状态。
    const observer = new MutationObserver(() => {
        paintSelection();
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true,
    });

    const context = getContext();

    context?.eventSource?.on(
        context.event_types.CHAT_CHANGED,
        paintSelection
    );

    console.info('[嬴政时序选择器] 扩展已启用。');
}
