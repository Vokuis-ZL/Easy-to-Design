# Easy to Design (ETD)

**中文** | [English](README_en.md)

> [!WARNING]
> 本项目是基于 M3E 的桌面端项目，现已废弃，仅供大家学习和轻度使用，不建议完全投入生产环境。

Easy to Design 是一个 **Tauri 桌面应用**：拖拽 Material 3 风格组件搭建界面，一键导出多平台代码与设计令牌。

## 功能

- 可视化画布编辑：拖拽放置组件、4dp 网格对齐、页面与链接、撤销与版本快照
- 多平台导出：
  - Android（Jetpack Compose）
  - iOS（SwiftUI）
  - 微信小程序
  - React + TypeScript
  - 纯 HTML/CSS 单文件
  - Flutter
- 设计令牌：导出 DTCG 标准令牌，以及给 AI Agent 使用的设计规范文件
- 主题与皮肤：76 个品牌令牌，四套视觉语言（glass / clay / mui / wild）
- 四语界面：中文 / English / 日本語 / 한국어

## 技术栈

- Tauri 2（Rust 后端）+ React 19 + Vite 7 + TypeScript（strict）
- Rust 负责原生能力（存储、文件读写、剪贴板、外链、窗口控制），画布与业务逻辑在 TypeScript

## 快速开始

环境要求：Node.js、pnpm、Rust 工具链，以及 Tauri 各平台的系统依赖。

```bash
pnpm install

pnpm dev            # 仅前端，浏览器调试
pnpm tauri dev      # 启动桌面应用
pnpm build:tauri    # 打包安装包
```

## 常用命令

```bash
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint
pnpm test           # vitest run
pnpm verify         # CSS 守卫 + g11n 检查 + typecheck + lint + test
pnpm build          # 类型检查 + vite build
cd src-tauri && cargo test
```

## 目录结构

```text
src-tauri/          Rust crate（启动流程、原子写存储、命令表面）
src/lib/            领域逻辑：IR、导出器、令牌、皮肤、动效、字体、设置
src/components/     UI 组件，Canvas 为编辑内核
src/ui/*.css        按界面分区的样式覆盖层
src/locales/        中文 / English / 日本語 / 한국어 词典
src/galaxy/         自包含 HTML 素材
vendor/             外部参考资源与字体，不参与构建
```

## 开发约定

改界面之前先读 `DESIGN_RULES.md`（排版、表面、景深、圆角、动效等约束）；
架构说明与不变量见 `AGENTS.md`。提交前跑 `pnpm verify`。

## 许可与声明

第三方组件与资源许可见 `THIRD-PARTY-NOTICES.txt`。

再次提醒：本项目已废弃，仅供学习与轻度使用，不建议用于生产环境。
