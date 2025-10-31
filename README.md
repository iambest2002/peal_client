# 历史粘贴板（Electron）

一个使用 Electron 构建的跨平台桌面应用：自动记录系统粘贴板历史、支持搜索与别名、可配置自定义常用内容（如密码、账号、代码片段、模板文本等），并提供全局快捷键呼出窗口进行快速复制粘贴。

## 🚀 功能特性

- ✅ 粘贴板历史：自动监听系统粘贴板并入库去重
- 🔍 搜索与别名：输入别名可一键替换为对应文本
- 📌 自定义常用内容：配置常用片段，默认显示在第 3 行开始的位置
- ⌨️ 全局快捷键：可自定义显示/隐藏/翻译等快捷键
- 📐 悬浮置顶：`alwaysOnTop + panel`，并按鼠标位置出现
- 💾 本地持久化：使用 `electron-store` 存储
- 🧰 现代 UI：卡片式、网格布局、滚动列表
- 📦 一键打包：支持 macOS DMG 等产物

## 📋 技术栈

- Electron（主/渲染/预加载）
- HTML / CSS / 原生 JS（Renderer）
- electron-store（配置与数据持久化）
- electron-builder（打包分发）

## 🛠️ 安装与运行

### 环境要求

- Node.js 16.0 或更高版本
- npm 或 yarn 包管理器

### 安装依赖

```bash
git clone <repository-url>
cd peal_client

# 推荐使用 yarn（也可用 npm）
yarn install
# 或
npm install
```

### 运行应用

```bash
# 开发模式（带 DevTools）
yarn dev   # 或 npm run dev

# 普通运行
yarn start # 或 npm start
```

### 构建应用

```bash
# 打包应用（不生成安装包）
npm run pack

# 生成分发包
npm run dist
```

## 🧠 架构与目录

```
peal_client/
├── main.js        # 主进程：窗口、全局快捷键、IPC、剪贴板监听
├── preload.js     # 预加载：暴露受限 API 给 Renderer（contextBridge）
├── index.html     # UI 结构
├── styles.css     # 样式与排版
├── renderer.js    # 渲染进程逻辑：渲染、搜索、复制、设置
├── package.json   # 脚本与打包配置
├── install.sh     # 一键安装脚本（支持 yarn / npm）
└── README.md
```

## 🔩 关键模块说明

### 主进程（`main.js`）
- `BrowserWindow`：窗口参数包含 `alwaysOnTop: true` 与 `type: 'panel'`
- `screen.getCursorScreenPoint()`：获取鼠标位置，显示窗口时靠近鼠标定位
- `globalShortcut`：根据 `electron-store` 中的 `shortcuts` 注册快捷键
- `clipboard`：轮询读取剪贴板内容（去重、限量存储）
- `ipcMain.handle(...)`：提供数据读写、复制、设置保存与测试等能力

### 预加载（`preload.js`）
- `contextBridge.exposeInMainWorld('electronAPI', {...})` 暴露安全 API

### 渲染进程（`renderer.js`）
- 合并与排序：前 2 条为历史记录，第 3 行开始展示自定义内容
- 搜索与别名：命中别名时直接复制其对应文本
- 复制后自动隐藏窗口（300ms 延迟）
- 设置页：自定义内容管理、快捷键设置、最大历史数等

### 数据存储
- 使用 `electron-store`，默认键：
  - `clipboardHistory`: 粘贴板历史数组
  - `customContent`: 自定义内容数组（{id, content, alias, timestamp}）
  - `shortcuts`: { showWindow, hideWindow, translate }
  - `maxHistoryItems`: 历史上限（默认 1000）

## 🧪 使用教程（典型场景）

1) 快速复制历史
- 使用快捷键（默认 Cmd+D）呼出窗口（在鼠标附近置顶显示）
- 点击任意项即复制并自动隐藏

2) 使用别名快速粘贴
- 在搜索框输入定义好的别名（如 `wxpwd`），回车或者点击，即复制别名对应内容

3) 管理自定义内容
- 设置 → “自定义内容管理”：输入内容与可选别名 → 点击“添加内容”
- 列表支持删除、刷新
- 自定义内容在列表第 3 行起优先展示

4) 定制快捷键
- 设置 → “快捷键设置”：点击输入框，按下组合键以录入（支持 Cmd/Ctrl/Alt/Shift）
- 点击“测试”验证是否可注册，点击“保存配置”立即生效

## 🔐 安全与隐私
- 应用仅在本机存储数据，不上传网络
- 开启 `contextIsolation`，禁用 `nodeIntegration`
- 请合理设置系统辅助权限，以保证全局快捷键、剪贴板等能力正常

## 🧱 打包（macOS DMG）

已在 `package.json > build.mac.target` 配置为 `dmg`。命令：

```bash
# 使用 yarn
yarn dist

# 或使用 npm
npm run dist
```

打包产物默认输出到 `dist/` 目录，文件名形如：
`历史粘贴板-<version>-mac.dmg`

> 提示：首次打包会下载 Electron 与打包依赖，若国内网络较慢，建议切换到国内镜像源（如 npmmirror）。

## 🛠 常见问题（FAQ）

- Q: `electron: command not found`？
  - A: 我们已将脚本改为 `npx electron`，确保本地依赖可用；或直接用 `yarn start`。
- Q: 下载依赖很慢？
  - A: 配置 `npm/yarn` 使用国内镜像（如 `https://registry.npmmirror.com`）。
- Q: 快捷键冲突？
  - A: 在设置页“测试”与“保存配置”后会自动重新注册，若系统层面占用需更换组合。

## 📚 延伸阅读
- Electron 官网与 API： https://www.electronjs.org/
- Electron Builder： https://www.electron.build/
- electron-store： https://github.com/sindresorhus/electron-store

### 适合 JavaScript 和 Electron 小白
- 📖 **基本知识.md**: 包含详细的 JavaScript 基础语法教程和 Electron 核心概念
- 🎯 **练习指南.md**: 10个渐进式练习，从基础到进阶
- 🚀 **快速开始**: 完整的启动教程和常见问题解答
- 🏢 **进程概念图解.md**: 用公司比喻解释 Electron 进程概念

### 学习顺序建议
1. 先阅读 `基本知识.md` 中的 JavaScript 基础部分
2. 理解 `进程概念图解.md` 中的 Electron 核心概念
3. 按照 `练习指南.md` 完成练习
4. 修改和扩展项目功能

## 🎯 核心概念

### 主进程 (Main Process)
- 控制应用程序生命周期
- 创建和管理渲染进程
- 处理系统级 API
- 文件：`main.js`

### 渲染进程 (Renderer Process)
- 显示用户界面
- 运行 HTML/CSS/JavaScript
- 文件：`index.html`, `styles.css`, `renderer.js`

### 进程间通信 (IPC)
- 主进程和渲染进程之间的通信
- 通过 `ipcMain` 和 `ipcRenderer` 实现
- 预加载脚本：`preload.js`

## 🔧 开发指南

### 添加新功能

1. **主进程功能**：在 `main.js` 中添加
2. **渲染进程功能**：在 `renderer.js` 中添加
3. **IPC 通信**：在 `preload.js` 中暴露 API

### 调试技巧

1. **开发者工具**：开发模式下自动打开
2. **控制台日志**：使用 `console.log()` 输出调试信息
3. **热重载**：修改代码后重新启动应用

### 安全最佳实践

- ✅ 启用上下文隔离 (`contextIsolation: true`)
- ✅ 禁用节点集成 (`nodeIntegration: false`)
- ✅ 使用预加载脚本暴露安全的 API
- ✅ 验证所有用户输入

## 📚 学习资源

### Electron 官方文档
- [Electron 官网](https://www.electronjs.org/)
- [API 文档](https://www.electronjs.org/docs/api)
- [教程](https://www.electronjs.org/docs/tutorial)

### 相关技术
- [Node.js 文档](https://nodejs.org/docs/)
- [HTML5 规范](https://developer.mozilla.org/en-US/docs/Web/HTML)
- [CSS3 指南](https://developer.mozilla.org/en-US/docs/Web/CSS)
- [JavaScript ES6+](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

## 🎨 自定义主题

应用支持自定义主题，可以通过修改 `styles.css` 中的 CSS 变量来实现：

```css
:root {
  --primary-color: #3498db;
  --secondary-color: #2c3e50;
  --success-color: #27ae60;
  --danger-color: #e74c3c;
  --warning-color: #f39c12;
}
```

## 🐛 常见问题

### Q: 应用无法启动
A: 检查 Node.js 版本是否满足要求，确保所有依赖已正确安装

### Q: 开发者工具无法打开
A: 使用 `npm run dev` 命令启动开发模式

### Q: 数据无法保存
A: 检查 `electron-store` 是否正确安装和配置

### Q: 打包失败
A: 确保 `electron-builder` 已安装，检查构建配置

## 🤝 贡献

欢迎提交 Issue 和 Pull Request 来改进这个项目！

## 📄 许可证

MIT License - 详见 LICENSE 文件

## 🙏 致谢

感谢 Electron 团队和所有开源贡献者！

---

**Happy Coding! 🎉**
