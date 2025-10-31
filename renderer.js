// 全局状态
let currentTab = 'all';
let allItems = [];
let clipboardHistory = [];
let customContent = [];
let aliases = {};
let searchQuery = '';

// DOM 元素
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const tabAll = document.getElementById('tabAll');
const tabCustom = document.getElementById('tabCustom');
const tabHistory = document.getElementById('tabHistory');
const historyList = document.getElementById('historyList');
const emptyState = document.getElementById('emptyState');
const countAll = document.getElementById('countAll');
const countCustom = document.getElementById('countCustom');
const countHistory = document.getElementById('countHistory');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const customContentInput = document.getElementById('customContentInput');
const customAliasInput = document.getElementById('customAliasInput');
const addCustomBtn = document.getElementById('addCustomBtn');
const customContentList = document.getElementById('customContentList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const maxHistoryInput = document.getElementById('maxHistoryInput');
const shortcutShowWindow = document.getElementById('shortcutShowWindow');
const shortcutHideWindow = document.getElementById('shortcutHideWindow');
const shortcutTranslate = document.getElementById('shortcutTranslate');
const resetShortcutsBtn = document.getElementById('resetShortcutsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const refreshCustomBtn = document.getElementById('refreshCustomBtn');

// 初始化
async function init() {
    await loadData();
    setupEventListeners();
    renderList();
    updateCounts();
}

// 加载数据
async function loadData() {
    clipboardHistory = await window.electronAPI.getClipboardHistory();
    customContent = await window.electronAPI.getCustomContent();
    aliases = await window.electronAPI.getAliases();
    mergeItems();
    
    // 监听粘贴板变化
    window.electronAPI.onClipboardChanged(async (content) => {
        await loadData();
        renderList();
        updateCounts();
    });
}

// 合并所有项目
function mergeItems() {
    // 自定义内容显示在第3位以后
    // 前2行是历史记录，第3行开始显示自定义内容
    const historyItems = clipboardHistory.map(item => ({ ...item, displayType: 'history' }));
    const customItems = customContent.map(item => ({ ...item, displayType: 'custom' }));
    
    // 历史记录按时间戳倒序排序
    historyItems.sort((a, b) => b.timestamp - a.timestamp);
    
    // 合并：前2个是历史记录，之后是自定义内容
    allItems = [
        ...historyItems.slice(0, 2),  // 前2个历史记录
        ...customItems,                // 所有自定义内容
        ...historyItems.slice(2)       // 剩余历史记录
    ];
}

// 设置事件监听器
function setupEventListeners() {
    // 标签页切换
    tabAll.addEventListener('click', () => switchTab('all'));
    tabCustom.addEventListener('click', () => switchTab('custom'));
    tabHistory.addEventListener('click', () => switchTab('history'));

    // 搜索
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });

    // 设置
    settingsBtn.addEventListener('click', () => {
        settingsModal.style.display = 'flex';
        loadSettings();
    });
    
    closeSettingsBtn.addEventListener('click', () => {
        settingsModal.style.display = 'none';
    });

    // 点击模态框外部关闭
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) {
            settingsModal.style.display = 'none';
        }
    });

    // 添加自定义内容
    addCustomBtn.addEventListener('click', handleAddCustom);

    // 清空历史记录
    clearHistoryBtn.addEventListener('click', handleClearHistory);

    // 保存设置
    maxHistoryInput.addEventListener('change', handleSaveSettings);

    // 快捷键输入框事件
    setupShortcutInputs();

    // 重置快捷键
    resetShortcutsBtn.addEventListener('click', handleResetShortcuts);

    // 保存设置按钮
    saveSettingsBtn.addEventListener('click', handleSaveAllSettings);

    // 刷新自定义内容列表
    refreshCustomBtn.addEventListener('click', async () => {
        await loadData();
        renderCustomContentList();
        showNotification('已刷新');
    });
}

// 切换标签页
function switchTab(tab) {
    currentTab = tab;
    
    // 更新标签按钮状态
    [tabAll, tabCustom, tabHistory].forEach(btn => btn.classList.remove('active'));
    if (tab === 'all') tabAll.classList.add('active');
    else if (tab === 'custom') tabCustom.classList.add('active');
    else if (tab === 'history') tabHistory.classList.add('active');
    
    renderList();
}

// 处理搜索
function handleSearch() {
    searchQuery = searchInput.value.trim();
    
    // 检查是否是别名
    if (searchQuery && aliases[searchQuery]) {
        // 使用别名替换内容
        handleCopy(aliases[searchQuery]);
        searchInput.value = '';
        searchQuery = '';
        return;
    }
    
    renderList();
}

// 渲染列表
function renderList() {
    historyList.innerHTML = '';
    
    let itemsToShow = [];
    
    // 根据当前标签页过滤
    if (currentTab === 'all') {
        itemsToShow = allItems;
    } else if (currentTab === 'custom') {
        itemsToShow = customContent.map(item => ({ ...item, displayType: 'custom' }));
    } else if (currentTab === 'history') {
        itemsToShow = clipboardHistory.map(item => ({ ...item, displayType: 'history' }));
    }
    
    // 应用搜索过滤
    if (searchQuery) {
        itemsToShow = itemsToShow.filter(item => 
            item.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (item.alias && item.alias.toLowerCase().includes(searchQuery.toLowerCase()))
        );
    }
    
    if (itemsToShow.length === 0) {
        emptyState.style.display = 'block';
        return;
    }
    
    emptyState.style.display = 'none';
    
    itemsToShow.forEach((item, index) => {
        const listItem = createHistoryItem(item, index + 1);
        historyList.appendChild(listItem);
    });
}

// 创建历史记录项
function createHistoryItem(item, number) {
    const div = document.createElement('div');
    div.className = 'history-item';
    
    const timeAgo = getTimeAgo(item.timestamp);
    const typeLabel = item.displayType === 'custom' ? '自定义' : '历史';
    
    div.innerHTML = `
        <div class="history-item-content">
            <div class="history-item-text">${escapeHtml(item.content)}</div>
            <div class="history-item-meta">
                <span class="history-item-type ${item.displayType === 'custom' ? 'custom' : ''}">${typeLabel}</span>
                <span class="history-item-time">${timeAgo}</span>
                <span class="history-item-number">#${number}</span>
            </div>
        </div>
    `;
    
    div.addEventListener('click', () => handleCopy(item.content));
    
    return div;
}

// 处理复制
async function handleCopy(content) {
    await window.electronAPI.copyToClipboard(content);
    
    // 短暂反馈
    showNotification('已复制到粘贴板');
    
    // 复制后立即隐藏窗口
    setTimeout(() => {
        window.electronAPI.hideWindow();
    }, 300);
}

// 显示通知
function showNotification(message) {
    // 简单的通知实现，可以后续改进
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #333;
        color: white;
        padding: 12px 20px;
        border-radius: 6px;
        z-index: 10000;
        font-size: 14px;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 2000);
}

// 更新时间显示
function getTimeAgo(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    return `${days}天前`;
}

// 更新计数
function updateCounts() {
    countAll.textContent = allItems.length;
    countCustom.textContent = customContent.length;
    countHistory.textContent = clipboardHistory.length;
}

// HTML 转义
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 添加自定义内容
async function handleAddCustom() {
    const content = customContentInput.value.trim();
    const alias = customAliasInput.value.trim();
    
    if (!content) {
        alert('请输入自定义内容');
        return;
    }
    
    await window.electronAPI.addCustomContent({ content, alias });
    
    customContentInput.value = '';
    customAliasInput.value = '';
    
    await loadData();
    renderList();
    updateCounts();
    renderCustomContentList();
}

// 渲染自定义内容列表
function renderCustomContentList() {
    customContentList.innerHTML = '';
    
    customContent.forEach(item => {
        const div = document.createElement('div');
        div.className = 'custom-content-item';
        
        div.innerHTML = `
            <div class="custom-content-item-info">
                <div class="custom-content-item-text">${escapeHtml(item.content)}</div>
                ${item.alias ? `<div class="custom-content-item-alias">别名: ${escapeHtml(item.alias)}</div>` : ''}
            </div>
            <button class="btn-delete" data-id="${item.id}">删除</button>
        `;
        
        const deleteBtn = div.querySelector('.btn-delete');
        deleteBtn.addEventListener('click', async () => {
            if (confirm('确定要删除这条自定义内容吗？')) {
                await window.electronAPI.deleteCustomContent(item.id);
                await loadData();
                renderList();
                updateCounts();
                renderCustomContentList();
            }
        });
        
        customContentList.appendChild(div);
    });
}

// 清空历史记录
async function handleClearHistory() {
    if (confirm('确定要清空所有历史记录吗？此操作无法撤销。')) {
        await window.electronAPI.clearHistory();
        await loadData();
        renderList();
        updateCounts();
        showNotification('历史记录已清空');
    }
}

// 加载设置
async function loadSettings() {
    const settings = await window.electronAPI.getSettings();
    maxHistoryInput.value = settings.maxHistoryItems;
    
    // 加载快捷键设置
    const shortcuts = await window.electronAPI.getShortcuts();
    shortcutShowWindow.value = formatShortcut(shortcuts.showWindow);
    shortcutShowWindow.dataset.shortcut = shortcuts.showWindow;
    shortcutHideWindow.value = formatShortcut(shortcuts.hideWindow);
    shortcutHideWindow.dataset.shortcut = shortcuts.hideWindow;
    shortcutTranslate.value = formatShortcut(shortcuts.translate);
    shortcutTranslate.dataset.shortcut = shortcuts.translate;
    
    renderCustomContentList();
}

// 设置快捷键输入框
function setupShortcutInputs() {
    const shortcutInputs = [
        { input: shortcutShowWindow, key: 'showWindow' },
        { input: shortcutHideWindow, key: 'hideWindow' },
        { input: shortcutTranslate, key: 'translate' }
    ];

    shortcutInputs.forEach(({ input, key }) => {
        let recording = false;
        
        input.addEventListener('click', () => {
            if (!recording) {
                recording = true;
                input.classList.add('recording');
                input.value = '按下快捷键...';
                
                const keyHandler = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    const parts = [];
                    // 检测 Command 或 Control
                    if (e.metaKey) {
                        parts.push('Command');
                    } else if (e.ctrlKey) {
                        parts.push('Control');
                    }
                    if (e.altKey) parts.push('Alt');
                    if (e.shiftKey) parts.push('Shift');
                    
                    // 忽略修饰键本身
                    if (!['Control', 'Meta', 'Alt', 'Shift'].includes(e.key)) {
                        let keyName = e.key;
                        // 处理特殊按键
                        if (keyName === ' ') keyName = 'Space';
                        else if (keyName.length > 1) {
                            // 功能键处理
                            keyName = keyName.charAt(0) + keyName.slice(1).toLowerCase();
                        }
                        
                        parts.push(keyName);
                        
                        // 转换为 Electron 格式：CommandOrControl
                        let shortcut = parts.join('+');
                        shortcut = shortcut.replace(/^(Command|Control)\+/, 'CommandOrControl+');
                        
                        input.value = formatShortcut(shortcut);
                        input.dataset.shortcut = shortcut;
                        input.classList.remove('recording');
                        
                        document.removeEventListener('keydown', keyHandler);
                        recording = false;
                    }
                };
                
                document.addEventListener('keydown', keyHandler);
            }
        });
        
        // 测试按钮
        const testBtn = input.nextElementSibling;
        if (testBtn && testBtn.classList.contains('btn-test')) {
            testBtn.addEventListener('click', async () => {
                const shortcut = input.dataset.shortcut || getShortcutValue(key);
                if (shortcut) {
                    const result = await window.electronAPI.testShortcut(shortcut);
                    if (result.success) {
                        showNotification('快捷键可用');
                    } else {
                        alert(`快捷键测试失败: ${result.error || '未知错误'}`);
                    }
                }
            });
        }
    });
}

// 获取快捷键值
function getShortcutValue(key) {
    const inputMap = {
        'showWindow': shortcutShowWindow,
        'hideWindow': shortcutHideWindow,
        'translate': shortcutTranslate
    };
    return inputMap[key]?.dataset.shortcut || '';
}

// 格式化快捷键显示
function formatShortcut(shortcut) {
    if (!shortcut) return '';
    return shortcut
        .replace(/CommandOrControl/g, navigator.platform.includes('Mac') ? 'Cmd' : 'Ctrl')
        .replace(/Command/g, 'Cmd')
        .replace(/Control/g, 'Ctrl')
        .replace(/\+/g, '+');
}

// 重置快捷键
async function handleResetShortcuts() {
    if (confirm('确定要重置所有快捷键为默认值吗？')) {
        const defaultShortcuts = {
            showWindow: 'CommandOrControl+D',
            hideWindow: 'CommandOrControl+Shift+F',
            translate: 'CommandOrControl+E'
        };
        
        shortcutShowWindow.value = formatShortcut(defaultShortcuts.showWindow);
        shortcutShowWindow.dataset.shortcut = defaultShortcuts.showWindow;
        shortcutHideWindow.value = formatShortcut(defaultShortcuts.hideWindow);
        shortcutHideWindow.dataset.shortcut = defaultShortcuts.hideWindow;
        shortcutTranslate.value = formatShortcut(defaultShortcuts.translate);
        shortcutTranslate.dataset.shortcut = defaultShortcuts.translate;
        
        showNotification('已重置为默认值，请点击"保存配置"保存');
    }
}

// 保存所有设置
async function handleSaveAllSettings() {
    const maxHistoryItems = parseInt(maxHistoryInput.value) || 1000;
    const shortcuts = {
        showWindow: shortcutShowWindow.dataset.shortcut || 'CommandOrControl+D',
        hideWindow: shortcutHideWindow.dataset.shortcut || 'CommandOrControl+Shift+F',
        translate: shortcutTranslate.dataset.shortcut || 'CommandOrControl+E'
    };
    
    await window.electronAPI.saveSettings({
        maxHistoryItems,
        shortcuts
    });
    
    showNotification('配置已保存');
    settingsModal.style.display = 'none';
}

// 保存设置
async function handleSaveSettings() {
    const maxHistoryItems = parseInt(maxHistoryInput.value) || 1000;
    await window.electronAPI.saveSettings({ maxHistoryItems });
    showNotification('设置已保存');
}

// 启动应用
init();
