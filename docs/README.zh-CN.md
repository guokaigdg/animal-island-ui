# Animal Island UI

<div align="center">
    <img src="img/logo.png" alt="animal-island-ui" style="border-radius: 24px; width: 220px; display: block; margin: 0 auto;" />
</div>
<p align="center">
    <a href="../LICENSE"><img src="https://img.shields.io/badge/license-MIT-orange.svg?style=flat-square" alt="License: MIT"></a>
    <a href="https://www.npmjs.com/package/animal-island-ui"><img src="https://img.shields.io/npm/dm/animal-island-ui.svg?style=flat-square" alt="Monthly downloads"></a>
    <a href="https://www.npmjs.com/package/animal-island-ui"><img src="https://img.shields.io/npm/v/animal-island-ui?label=version&style=flat-square" alt="Version"></a>
    <img src="https://img.shields.io/badge/a11y-WAI--ARIA%20APG-brightgreen?style=flat-square" alt="Accessibility">
    <br/>
    <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=white" alt="React 19">
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
    <a href="https://github.com/guokaigdg/animal-island-ui/stargazers"><img src="https://img.shields.io/github/stars/guokaigdg/animal-island-ui?style=flat-square" alt="Stars"></a>
    <a href="https://atomgit.com/guokaigdg/animal-island-ui"><img alt="AtomGit Star" src="https://atomgit.com/guokaigdg/animal-island-ui/star/badge.svg"></a>
</p>

<p align="center">
    <a href="https://trendshift.io/repositories/34594?utm_source=trendshift-badge&amp;utm_medium=badge&amp;utm_campaign=badge-trendshift-34594" target="_blank" rel="noopener noreferrer"><img src="https://trendshift.io/api/badge/trendshift/repositories/34594/daily?language=TypeScript" alt="guokaigdg%2Fanimal-island-ui | Trendshift" width="250" height="55"/></a>
    <a href="https://hellogithub.com/repository/guokaigdg/animal-island-ui" target="_blank"><img src="https://api.hellogithub.com/v1/widgets/recommend.svg?rid=98ecff41d142466d8d72694a6fadf9e9&claim_uid=pyGqTPIRMdo7fBS&theme=neutral" alt="Featured｜HelloGitHub" style="width: 250px; height: 54px;" width="250" height="54" /></a>
    <a href="https://atomgit.com/guokaigdg/animal-island-ui"><img alt="AtomGit G-Star" src="https://atomgit.com/guokaigdg/animal-island-ui/star/new_badge.svg"></a>
</p>

<p align="center">
    <a href="../README.md">English</a> | 简体中文 | <a href="./README.ja.md">日本語</a>
</p>

<h2>
    <img src="img/icons/bell.svg" width="18" alt="" />
    介绍
</h2>

Animal Island UI 是一款用 TypeScript 编写的轻量级 React 组件库，采用温馨治愈的海岛风格。所有视觉元素、布局、图标和动画均由作者独立设计与实现。

<h2>
    <img src="img/icons/monitor.svg" width="18" alt="" />
    预览
</h2>

- 在线预览：[animal-island-ui](https://guokaigdg.github.io/animal-island-ui/#/)

<h2>
    <img src="img/icons/git-branch.svg" width="18" alt="" />
    相关项目
</h2>

- 图标（**naive-icons**）：<https://github.com/guokaigdg/naive-icons>
- Vue 版本（**animal-island-vue**）：<https://github.com/guokaigdg/animal-island-vue>
- 微信小程序版本（**animal-island-wx**）：<https://github.com/lns567/animal-island-wx>
- Flutter 版本（**animal-island-ui-flutter**）：<https://github.com/Ibuprofenighty/animal-island-ui-flutter>

<h2>
    <img src="img/icons/users.svg" width="18" alt="" />
    社区作品
</h2>

在 [Discussions → Show and tell](https://github.com/guokaigdg/animal-island-ui/discussions/categories/show-and-tell) 分享你的作品，发现更多社区创意。

<h2>
    <img src="img/icons/ai-agent.svg" width="18" alt="" />
    用 AI 生成 Animal Island UI 风格的页面
</h2>

### 方式一：为 AI 编程助手安装 skill（推荐）

如果你使用 Claude Code、Codex 或 Cursor 等 AI 编程助手，可以运行以下命令安装 [animal-island-ui-style skill](../skills/animal-island-ui-style/README.md)。

```bash
skills add guokaigdg/animal-island-ui
```

### 方式二：一键提示词（无需编写代码或安装依赖）

想直接生成页面？使用[一键提示词](./one-click-prompt.md)即可，无需 npm 或构建工具。

**使用步骤**

1. 完整复制 [`docs/one-click-prompt.md`](./one-click-prompt.md) 代码块中的提示词。
2. 将提示词粘贴到支持访问 URL 的 AI 工具（如 Cursor、Claude、ChatGPT、Gemini、v0 或 Bolt）中并发送。
3. AI 会询问你想创建什么样的页面。用一句话回答即可，例如「个人博客」「商品列表」或「FAQ」。
4. 将生成的文件保存为 `index.html`，双击即可在浏览器中预览。

<h2>
    <img src="img/icons/download.svg" width="18" alt="" />
    安装
</h2>

```bash
npm install animal-island-ui
```

<h2>
    <img src="img/icons/rocket.svg" width="18" alt="" />
    快速上手
</h2>

> ⚠️ **请务必在应用入口添加 `import 'animal-island-ui/style'`**，否则组件的默认样式和字体将无法加载。

```tsx
import { Button, Card } from 'animal-island-ui';
import 'animal-island-ui/style';

function App() {
    return (
        <div>
            <Button type="primary">开始冒险</Button>
            <Card color="app-blue">欢迎来到小岛！</Card>
        </div>
    );
}
```

默认保持亮色。在 `html` 上设置 `data-animal-theme="dark"` 或 `"system"` 即可切换。React、局部覆盖与 SSR 用法见[颜色主题](./zh-CN/design-system/themes.md)。

<h2>
    <img src="img/icons/copy.svg" width="18" alt="" />
    文档
</h2>

文档按读者和使用场景分类。原文为英文，中文译文位于 [`docs/zh-CN/`](./zh-CN/)。

| 文档                                                                           | 用途                                                                                                    |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| [`docs/design-system/`](./zh-CN/design-system/README.md)                       | 设计系统的权威规范，涵盖设计令牌（Design Tokens）、设计规则、各组件的像素级规范和 CSS 变量模板。        |
| [`skills/animal-island-ui-style/`](../skills/animal-island-ui-style/README.md) | 帮助 AI 编程助手在 React 项目中搭建页面，或生成独立的 HTML 文件。附各组件的 props 参考。                |
| [`docs/one-click-prompt.md`](./zh-CN/one-click-prompt.md)                      | 无需编写代码即可生成页面的一键提示词。AI 会读取设计规范，生成可直接在浏览器中预览的 `index.html` 文件。 |
| [`docs/design-prompts.md`](./zh-CN/design-prompts.md)                          | 适用于 v0、Figma AI、Midjourney、DALL-E 等设计和图像生成工具的提示词，附相关设计规范的链接。            |
| [`docs/development/`](./zh-CN/development/README.md)                           | 本仓库的开发指南，涵盖目录结构、组件开发、代码规范、测试和构建要求。                                    |
| [`docs/adr/`](./zh-CN/adr/README.md)                                           | 架构决策记录（ADR）。                                                                                   |
| [`AGENTS.md`](../AGENTS.md)                                                    | AI 编程助手在本仓库中应遵循的开发指南。                                                                 |
| [`CONTRIBUTING.md`](../CONTRIBUTING.md)                                        | 项目贡献指南。                                                                                          |

<h2>
    <img src="img/icons/terminal.svg" width="18" alt="" />
    本地开发
</h2>

```bash
# 克隆仓库
git clone https://github.com/guokaigdg/animal-island-ui.git
cd animal-island-ui

# 安装依赖
npm install

# 启动 Demo 开发服务器
npm run dev

# 构建组件库
npm run build

# 构建 Demo 站点
npm run build:demo
```

<h2>
    <img src="img/icons/shield.svg" width="18" alt="" />
    许可与免责声明
</h2>

- 本项目基于 **MIT 协议**发布 —— 可自由使用、复制、修改、合并、发布、分发、再许可及出售本软件副本，包括商业用途（完整文本见 [LICENSE](../LICENSE) 文件）。须在所有副本或实质部分中保留上述版权声明与本许可声明。
- 本软件按「原样」提供，不附带任何担保；作者不对其使用产生的任何索赔、损失或其他责任负责，使用本组件库产生的任何风险由使用者自行承担。
- 本项目为独立开发的开源项目，并非任何游戏公司的官方产品，亦未获得任何游戏公司的授权或背书。
- 本仓库内所有视觉素材（图标、插画、动画）均为本项目原创作品。

<h2>
    <img src="img/icons/medal.svg" width="18" alt="" />
    致谢
</h2>

特别感谢 [OpenAI](https://openai.com/) 通过 [Codex for Open Source](https://openai.com/form/codex-for-oss/) 计划支持 Animal Island UI 的维护工作。

<h2>
    <img src="img/icons/heart.svg" width="18" alt="" />
    支持
</h2>

- 为项目点亮一颗 Star，再把它分享给更多人，就是对 Animal Island UI 最直接的支持。如果你有想法或建议，欢迎提交 [Issue](https://github.com/guokaigdg/animal-island-ui/issues) 或 PR。

- 如果项目对你有所帮助，也可以请开发者的猫吃个罐罐——喵星人才是小岛运转的真正燃料。[赞助小岛](https://guokaigdg.github.io/home/payment.html)
