#!/bin/bash

# Electron Demo 安装脚本
echo "🚀 开始安装 Electron Demo..."

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未找到 Node.js"
    echo "请先安装 Node.js: https://nodejs.org/"
    exit 1
fi

# 检查 npm 是否安装
if ! command -v npm &> /dev/null; then
    echo "❌ 错误: 未找到 npm"
    echo "请先安装 npm"
    exit 1
fi

# 显示版本信息
echo "✅ Node.js 版本: $(node --version)"
echo "✅ npm 版本: $(npm --version)"

# 安装依赖
echo "📦 正在安装依赖..."
if command -v yarn &> /dev/null; then
    echo "使用 yarn 安装依赖..."
    yarn install
else
    echo "使用 npm 安装依赖..."
    npm install
fi

if [ $? -eq 0 ]; then
    echo "✅ 依赖安装成功!"
    echo ""
    echo "🎉 安装完成! 现在你可以运行以下命令:"
    echo ""
    if command -v yarn &> /dev/null; then
        echo "  开发模式: yarn dev 或 npm run dev"
        echo "  普通模式: yarn start 或 npm start"
        echo "  打包应用: yarn pack 或 npm run pack"
    else
        echo "  开发模式: npm run dev"
        echo "  普通模式: npm start"
        echo "  打包应用: npm run pack"
    fi
    echo ""
    echo "📚 更多信息请查看 README.md"
else
    echo "❌ 依赖安装失败"
    echo "请检查网络连接或尝试使用国内镜像:"
    echo "npm config set registry https://registry.npmmirror.com"
    exit 1
fi
