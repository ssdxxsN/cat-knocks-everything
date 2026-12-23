# 猫咪推翻一切

一个使用 Three.js 制作的浏览器小游戏。跳上桌面，推落物品，在主人出现前躲到桌下。

## 本地运行

需要 Node.js 22.12 或更新版本。在项目目录运行以下命令。

| 操作 | 命令 |
| --- | --- |
| 按锁文件安装依赖 | `npm ci` |
| 启动开发服务器 | `npm run dev` |
| 构建生产版本 | `npm run build` |
| 预览生产版本 | `npm run preview -- --host 127.0.0.1 --port 4173` |

如果 Windows PowerShell 阻止执行 `npm.ps1`，可将命令中的 `npm` 换成 `npm.cmd`。

构建输出位于 `dist/`。游戏运行所需的模型和音效随仓库提供，音效来源见 [SOURCES.md](public/audio/SOURCES.md)。

## 操作

WASD 或方向键移动，空格跳跃，鼠标左键挥爪，R 重置。
