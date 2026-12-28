# ADR 0008 — 颜色主题

## 决策

本记录取代 [ADR 0002](0002-dual-design-token-system.md) 中的颜色来源约定。亮色和暗色共用语义名称。[主题 Token](../design-system/themes.md) 在开发阶段生成 Less 与 TypeScript。CSS 根据最近的主题边界决定模式和颜色。组件变量在使用处回退，使后代覆盖生效。保留现有公共变量和统一样式入口。

## 影响

SSR 和纯 CSS 应用可在 React 启动前选定色板。离开原 DOM 子树的 Portal 需携带 Provider 作用域。新增颜色需要同时提供两种模式并重新生成文件。
