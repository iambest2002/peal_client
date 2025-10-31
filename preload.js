const { contextBridge, ipcRenderer } = require('electron');

// 暴露受保护的方法给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 获取粘贴板历史
  getClipboardHistory: () => ipcRenderer.invoke('get-clipboard-history'),
  
  // 获取自定义内容
  getCustomContent: () => ipcRenderer.invoke('get-custom-content'),
  
  // 保存自定义内容
  saveCustomContent: (content) => ipcRenderer.invoke('save-custom-content', content),
  
  // 添加自定义内容
  addCustomContent: (item) => ipcRenderer.invoke('add-custom-content', item),
  
  // 删除自定义内容
  deleteCustomContent: (id) => ipcRenderer.invoke('delete-custom-content', id),
  
  // 复制到粘贴板
  copyToClipboard: (content) => ipcRenderer.invoke('copy-to-clipboard', content),
  
  // 获取别名映射
  getAliases: () => ipcRenderer.invoke('get-aliases'),
  
  // 清空历史记录
  clearHistory: () => ipcRenderer.invoke('clear-history'),
  
  // 删除历史记录项
  deleteHistoryItem: (id) => ipcRenderer.invoke('delete-history-item', id),
  
  // 获取设置
  getSettings: () => ipcRenderer.invoke('get-settings'),
  
  // 保存设置
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  
  // 获取快捷键配置
  getShortcuts: () => ipcRenderer.invoke('get-shortcuts'),
  
  // 测试快捷键
  testShortcut: (shortcut) => ipcRenderer.invoke('test-shortcut', shortcut),
  
  // 隐藏窗口
  hideWindow: () => ipcRenderer.invoke('hide-window'),
  
  // 监听粘贴板变化
  onClipboardChanged: (callback) => {
    ipcRenderer.on('clipboard-changed', (event, content) => callback(content));
  },
  
  // 监听翻译快捷键
  onTranslateShortcut: (callback) => {
    ipcRenderer.on('shortcut-translate', callback);
  },
  
  // 移除监听器
  removeClipboardListener: () => {
    ipcRenderer.removeAllListeners('clipboard-changed');
    ipcRenderer.removeAllListeners('shortcut-translate');
  }
});
