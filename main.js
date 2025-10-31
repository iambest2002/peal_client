const { app, BrowserWindow, clipboard, ipcMain, globalShortcut, screen } = require('electron');
const path = require('path');
const Store = require('electron-store');

// 初始化数据存储
const store = new Store({
  defaults: {
    clipboardHistory: [],
    customContent: [],
    aliases: {},
    maxHistoryItems: 1000,
    autoStart: false,
    shortcuts: {
      showWindow: 'CommandOrControl+D',
      hideWindow: 'CommandOrControl+Shift+F',
      translate: 'CommandOrControl+E'
    }
  }
});

// 保持对窗口对象的全局引用
let mainWindow;
let lastClipboardContent = '';
let clipboardPollInterval = null;

// 创建主窗口
function createWindow() {
  const windowOptions = {
    width: 390, // 在当前基础上增加 20%
    height: 715, // 高度保持不变
    minWidth: 340,
    minHeight: 455,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    show: false,
    titleBarStyle: 'default',
    backgroundColor: '#ffffff',
    alwaysOnTop: true
  };

  // 在 macOS 和 Linux 上使用 panel 类型
  if (process.platform === 'darwin' || process.platform === 'linux') {
    windowOptions.type = 'panel';
  }

  mainWindow = new BrowserWindow(windowOptions);

  // 加载应用的 index.html
  mainWindow.loadFile('index.html');

  // 当窗口准备好显示时显示窗口
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    // 开发模式下打开开发者工具
    if (process.argv.includes('--dev')) {
      mainWindow.webContents.openDevTools();
    }
  });

  // 当窗口被关闭时触发
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// 开始监听粘贴板
function startClipboardListener() {
  // 清除已有的定时器
  if (clipboardPollInterval) {
    clearInterval(clipboardPollInterval);
  }

  // 每秒检查一次粘贴板变化
  clipboardPollInterval = setInterval(() => {
    const currentContent = clipboard.readText();
    
    // 如果内容变化了且不为空
    if (currentContent && currentContent !== lastClipboardContent) {
      lastClipboardContent = currentContent;
      addToHistory(currentContent);
      
      // 通知渲染进程更新
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('clipboard-changed', currentContent);
      }
    }
  }, 1000);
}

// 停止监听粘贴板
function stopClipboardListener() {
  if (clipboardPollInterval) {
    clearInterval(clipboardPollInterval);
    clipboardPollInterval = null;
  }
}

// 添加到历史记录
function addToHistory(content) {
  if (!content || content.trim() === '') {
    return;
  }

  const history = store.get('clipboardHistory', []);
  const maxItems = store.get('maxHistoryItems', 1000);

  // 检查是否已经存在相同的内容
  const existingIndex = history.findIndex(item => item.content === content);
  if (existingIndex !== -1) {
    // 如果存在，移除旧记录
    history.splice(existingIndex, 1);
  }

  // 添加新记录到开头
  const newItem = {
    id: Date.now().toString(),
    content: content,
    timestamp: Date.now(),
    type: 'history'
  };
  history.unshift(newItem);

  // 限制历史记录数量
  if (history.length > maxItems) {
    history.splice(maxItems);
  }

  store.set('clipboardHistory', history);
}

// 注册全局快捷键
function registerGlobalShortcuts() {
  // 先取消所有已注册的快捷键
  globalShortcut.unregisterAll();

  const shortcuts = store.get('shortcuts', {
    showWindow: 'CommandOrControl+D',
    hideWindow: 'CommandOrControl+Shift+F',
    translate: 'CommandOrControl+E'
  });

  // 注册显示/隐藏窗口快捷键
  if (shortcuts.showWindow) {
    globalShortcut.register(shortcuts.showWindow, () => {
      toggleWindow();
    });
  }

  // 注册隐藏窗口快捷键
  if (shortcuts.hideWindow) {
    globalShortcut.register(shortcuts.hideWindow, () => {
      if (mainWindow) {
        mainWindow.hide();
      }
    });
  }

  // 注册翻译快捷键（预留，后续可扩展）
  if (shortcuts.translate) {
    globalShortcut.register(shortcuts.translate, () => {
      // 翻译功能预留
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('shortcut-translate');
      }
    });
  }
}

// 获取鼠标位置并计算窗口位置
function calculateWindowPosition() {
  const mousePoint = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(mousePoint);
  const { width, height } = display.workAreaSize;
  const { x: mouseX, y: mouseY } = mousePoint;
  
  // 窗口尺寸
  const windowWidth = mainWindow.getBounds().width;
  const windowHeight = mainWindow.getBounds().height;
  
  // 计算窗口位置：鼠标位置附近，但确保窗口不超出屏幕
  let x = mouseX - windowWidth / 2;
  let y = mouseY - 50; // 鼠标上方50px
  
  // 确保窗口不超出屏幕边界
  if (x < display.workArea.x) {
    x = display.workArea.x;
  } else if (x + windowWidth > display.workArea.x + width) {
    x = display.workArea.x + width - windowWidth;
  }
  
  if (y < display.workArea.y) {
    y = display.workArea.y;
  } else if (y + windowHeight > display.workArea.y + height) {
    y = display.workArea.y + height - windowHeight;
  }
  
  return { x: Math.round(x), y: Math.round(y) };
}

// 切换窗口显示/隐藏
function toggleWindow() {
  if (mainWindow) {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      // 根据鼠标位置设置窗口位置
      const position = calculateWindowPosition();
      mainWindow.setPosition(position.x, position.y);
      mainWindow.show();
      mainWindow.focus();
      // 确保窗口置顶
      mainWindow.setAlwaysOnTop(true);
    }
  }
}

// 显示窗口
function showWindow() {
  if (mainWindow) {
    // 根据鼠标位置设置窗口位置
    const position = calculateWindowPosition();
    mainWindow.setPosition(position.x, position.y);
    mainWindow.show();
    mainWindow.focus();
    mainWindow.setAlwaysOnTop(true);
  }
}

// 隐藏窗口
function hideWindow() {
  if (mainWindow) {
    mainWindow.hide();
  }
}

// IPC 通信处理
function setupIPC() {
  // 获取粘贴板历史
  ipcMain.handle('get-clipboard-history', () => {
    return store.get('clipboardHistory', []);
  });

  // 获取自定义内容
  ipcMain.handle('get-custom-content', () => {
    return store.get('customContent', []);
  });

  // 保存自定义内容
  ipcMain.handle('save-custom-content', (event, content) => {
    store.set('customContent', content);
    return true;
  });

  // 添加自定义内容
  ipcMain.handle('add-custom-content', (event, item) => {
    const customContent = store.get('customContent', []);
    const newItem = {
      id: Date.now().toString(),
      content: item.content,
      alias: item.alias || '',
      timestamp: Date.now(),
      type: 'custom'
    };
    customContent.push(newItem);
    store.set('customContent', customContent);
    return newItem;
  });

  // 删除自定义内容
  ipcMain.handle('delete-custom-content', (event, id) => {
    const customContent = store.get('customContent', []);
    const filtered = customContent.filter(item => item.id !== id);
    store.set('customContent', filtered);
    return true;
  });

  // 复制内容到粘贴板
  ipcMain.handle('copy-to-clipboard', (event, content) => {
    clipboard.writeText(content);
    lastClipboardContent = content;
    return true;
  });

  // 获取别名映射
  ipcMain.handle('get-aliases', () => {
    const customContent = store.get('customContent', []);
    const aliases = {};
    customContent.forEach(item => {
      if (item.alias) {
        aliases[item.alias] = item.content;
      }
    });
    return aliases;
  });

  // 清空历史记录
  ipcMain.handle('clear-history', () => {
    store.set('clipboardHistory', []);
    return true;
  });

  // 删除历史记录项
  ipcMain.handle('delete-history-item', (event, id) => {
    const history = store.get('clipboardHistory', []);
    const filtered = history.filter(item => item.id !== id);
    store.set('clipboardHistory', filtered);
    return true;
  });

  // 获取设置
  ipcMain.handle('get-settings', () => {
    return {
      maxHistoryItems: store.get('maxHistoryItems', 1000),
      autoStart: store.get('autoStart', false)
    };
  });

  // 保存设置
  ipcMain.handle('save-settings', (event, settings) => {
    if (settings.maxHistoryItems !== undefined) {
      store.set('maxHistoryItems', settings.maxHistoryItems);
    }
    if (settings.autoStart !== undefined) {
      store.set('autoStart', settings.autoStart);
    }
    if (settings.shortcuts) {
      store.set('shortcuts', settings.shortcuts);
      // 重新注册快捷键
      registerGlobalShortcuts();
    }
    return true;
  });

  // 获取快捷键配置
  ipcMain.handle('get-shortcuts', () => {
    return store.get('shortcuts', {
      showWindow: 'CommandOrControl+D',
      hideWindow: 'CommandOrControl+Shift+F',
      translate: 'CommandOrControl+E'
    });
  });

  // 测试快捷键
  ipcMain.handle('test-shortcut', (event, shortcut) => {
    // 验证快捷键格式是否有效
    try {
      const ret = globalShortcut.isRegistered(shortcut);
      // 临时注册以测试
      if (!ret && shortcut) {
        const testReg = globalShortcut.register(shortcut, () => {});
        if (testReg) {
          globalShortcut.unregister(shortcut);
          return { success: true };
        }
      }
      return { success: false, error: '快捷键已被占用或格式错误' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // 隐藏窗口
  ipcMain.handle('hide-window', () => {
    hideWindow();
    return true;
  });
}

// 当 Electron 完成初始化并准备创建浏览器窗口时调用此方法
app.whenReady().then(() => {
  createWindow();
  setupIPC();
  startClipboardListener();
  registerGlobalShortcuts();

  // 初始化最后一次粘贴板内容
  lastClipboardContent = clipboard.readText();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 当所有窗口都被关闭时退出应用
app.on('window-all-closed', () => {
  // 在 macOS 上，除非用户用 Cmd + Q 确定地退出，否则保持应用运行
  if (process.platform !== 'darwin') {
    stopClipboardListener();
    app.quit();
  } else {
    // macOS 上隐藏窗口但继续监听粘贴板
    stopClipboardListener();
  }
});

// 应用退出前清理
app.on('will-quit', () => {
  stopClipboardListener();
  globalShortcut.unregisterAll();
});