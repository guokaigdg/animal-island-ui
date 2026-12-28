# Animal Island UI

<div align="center">
    <img src="./docs/img/logo.png" alt="animal-island-ui" style="border-radius: 24px; width: 220px; display: block; margin: 0 auto;" />
</div>
<p align="center">
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-orange.svg?style=flat-square" alt="License: MIT"></a>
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
    English | <a href="./docs/README.zh-CN.md">简体中文</a> | <a href="./docs/README.ja.md">日本語</a>
</p>

<h2>
    <img src="./docs/img/icons/bell.svg" width="18" alt="" />
    Introduction
</h2>

Animal Island UI is a lightweight React component library written in TypeScript. The author designed every visual element, layout, icon, and animation from scratch to give the library its cozy island feel.

<h2>
    <img src="./docs/img/icons/monitor.svg" width="18" alt="" />
    Preview
</h2>

- Online Preview: [animal-island-ui](https://guokaigdg.github.io/animal-island-ui/#/)

<h2>
    <img src="./docs/img/icons/git-branch.svg" width="18" alt="" />
    Related Projects
</h2>

- Icons (**naive-icons**): <https://github.com/guokaigdg/naive-icons>
- Vue version (**animal-island-vue**): <https://github.com/guokaigdg/animal-island-vue>
- WeChat Mini Program version (**animal-island-wx**): <https://github.com/lns567/animal-island-wx>
- Flutter version (**animal-island-ui-flutter**): <https://github.com/Ibuprofenighty/animal-island-ui-flutter>

<h2>
    <img src="./docs/img/icons/users.svg" width="18" alt="" />
    Community Showcase
</h2>

Share your work and discover new ideas from the community in [Discussions → Show and tell](https://github.com/guokaigdg/animal-island-ui/discussions/categories/show-and-tell).

<h2>
    <img src="./docs/img/icons/ai-agent.svg" width="18" alt="" />
    Generate Animal Island UI Pages with AI
</h2>

### Option 1: Install the skill (recommended for AI coding agents)

If you use an AI coding agent such as Claude Code, Codex, or Cursor, run the following command to install the [animal-island-ui-style skill](./skills/animal-island-ui-style/README.md).

```bash
skills add guokaigdg/animal-island-ui
```

### Option 2: One-click prompt (no code, nothing to install)

Prefer to create a page without writing code? Use the [one-click prompt](./docs/one-click-prompt.md). You won't need npm or a build tool.

**How to use the prompt**

1. Copy the entire prompt from the code block in [`docs/one-click-prompt.md`](./docs/one-click-prompt.md).
2. Paste it into an AI tool that can open URLs (such as Cursor, Claude, ChatGPT, Gemini, v0, or Bolt) and send it.
3. When the AI asks what kind of page you want, reply with a short phrase such as _personal blog_, _product list_, or _FAQ_.
4. Save the generated file as `index.html` and double-click it to preview the page in your browser.

<h2>
    <img src="./docs/img/icons/download.svg" width="18" alt="" />
    Installation
</h2>

```bash
npm install animal-island-ui
```

<h2>
    <img src="./docs/img/icons/rocket.svg" width="18" alt="" />
    Quick Start
</h2>

> ⚠️ **Add `import 'animal-island-ui/style'` to your app's entry point.** Without this import, the components' default styles and fonts won't load.

```tsx
import { Button, Card } from 'animal-island-ui';
import 'animal-island-ui/style';

function App() {
    return (
        <div>
            <Button type="primary">Start Adventure</Button>
            <Card color="app-blue">Welcome to the island!</Card>
        </div>
    );
}
```

Light is the default. Set `data-animal-theme="dark"` or `"system"` on `html`. See [color themes](./docs/design-system/themes.md) for React, scoped overrides and SSR.

<h2>
    <img src="./docs/img/icons/copy.svg" width="18" alt="" />
    Documentation
</h2>

The documentation is organized by audience and use case. The original documents are in English, with Chinese translations in [`docs/zh-CN/`](./docs/zh-CN/).

| Document                                                                      | Purpose                                                                                                                                                 |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`docs/design-system/`](./docs/design-system/README.md)                       | The definitive guide to design tokens, design rules, pixel-level specifications for each component, and the CSS variable template.                      |
| [`skills/animal-island-ui-style/`](./skills/animal-island-ui-style/README.md) | A skill for building pages in React projects or generating standalone HTML files. It includes a props reference for each component.                     |
| [`docs/one-click-prompt.md`](./docs/one-click-prompt.md)                      | A prompt for creating a page without writing code. The AI reads the design specifications and generates an `index.html` file you can open in a browser. |
| [`docs/design-prompts.md`](./docs/design-prompts.md)                          | Prompts for design and image generation tools such as v0, Figma AI, Midjourney, and DALL-E, with links to the relevant design specifications.           |
| [`docs/development/`](./docs/development/README.md)                           | A guide to the repository structure, component development, coding standards, testing, and build requirements.                                          |
| [`docs/adr/`](./docs/adr/README.md)                                           | Architecture decision records (ADRs).                                                                                                                   |
| [`AGENTS.md`](./AGENTS.md)                                                    | Instructions for AI coding agents working in this repository.                                                                                           |
| [`CONTRIBUTING.md`](./CONTRIBUTING.md)                                        | How to contribute to the project.                                                                                                                       |

<h2>
    <img src="./docs/img/icons/terminal.svg" width="18" alt="" />
    Local Development
</h2>

```bash
# Clone the repository
git clone https://github.com/guokaigdg/animal-island-ui.git
cd animal-island-ui

# Install dependencies
npm install

# Start the demo development server
npm run dev

# Build the component library
npm run build

# Build the demo site
npm run build:demo
```

<h2>
    <img src="./docs/img/icons/shield.svg" width="18" alt="" />
    License & Disclaimer
</h2>

- Distributed under the **MIT License** — free to use, copy, modify, merge, publish, distribute, sublicense, and sell copies of the Software, including in commercial products (see the [LICENSE](LICENSE) file for the full text). The copyright notice and this permission notice must be included in all copies or substantial portions of the Software.
- The Software is provided "AS IS", without warranty of any kind; the authors are not liable for any claims, damages, or other liability arising from its use. Users are solely responsible for any risks arising from the use of this component library.
- Animal Island UI is an independent open-source project. It is not an official product of any game company. No game company has authorized or endorsed it.
- All visual assets (icons, illustrations, animations) in this repository are original works created for this project.

<h2>
    <img src="./docs/img/icons/medal.svg" width="18" alt="" />
    Acknowledgments
</h2>

Special thanks to [OpenAI](https://openai.com/) for supporting the maintenance of Animal Island UI through the [Codex for Open Source](https://openai.com/form/codex-for-oss/) program.

<h2>
    <img src="./docs/img/icons/heart.svg" width="18" alt="" />
    Support
</h2>

- The easiest way to support Animal Island UI is to star the repository and share it with others. If you have an idea or suggestion, feel free to open an [issue](https://github.com/guokaigdg/animal-island-ui/issues) or submit a pull request.

- If you've found the project useful, you can also treat the developer's cat to a can of tuna. After all, the cat keeps the island running! [Sponsor this Island](https://guokaigdg.github.io/home/payment.html)
