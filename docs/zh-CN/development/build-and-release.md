# 构建与发布

`npm run build` 产出发布物：`vite build` 把 JavaScript、CSS 与静态资源输出到 `dist/`，随后 `tsc --project tsconfig.build.json --emitDeclarationOnly` 把类型声明输出到 `dist/types/`。下面这些选择背后的理由记录在 [../adr/](../adr/)，本页是契约本身。

## 构建契约

`vite.config.ts` 在 `@vitejs/plugin-react` 之上注册了四个插件来支撑按需引入。改动构建逻辑时若不保住以下契约，就会破坏消费者的 tree-shaking：

- **双格式输出** —— ES 输出到 `dist/es/`，CJS 输出到 `dist/cjs/`，两者都开 `preserveModules: true` 与 `preserveModulesRoot: 'src'`，消费者才能按组件 tree-shake，未使用组件的字体与图片也不会进入他们的产物包。不要关掉 `preserveModules`。
- **external 不打包** —— Vite 将 peerDependencies（`react`、`react-dom`）和运行时依赖（`classnames`、`dayjs`、`naive-icons`）及其所有子路径（如 `react/jsx-runtime`）都标记为 external。
- **`cssCodeSplit: true`，样式单入口交付** —— 组件 CSS 按模块拆分，并由 `emitGlobalStyleEntryPlugin` 聚合进 `dist/index.css`，但组件 JavaScript 里**不带任何 CSS 导入**。发布出去的 `import "./x.css"` 是文件式导入，Node 拒绝解析，整个包在纯 Node 里加载失败（`ERR_UNKNOWN_FILE_EXTENSION`），顺着模块图走的 SSR 打包器同样失败。样式统一通过 `animal-island-ui/style` 这一个入口交付。不要关掉 `cssCodeSplit`，也不要把逐组件 CSS 导入加回来。
- **资源不内联** —— `@laynezh/vite-plugin-lib-assets`（`outputPath: 'files'`、`limit: 0`）把字体与图片写到 `dist/files/`，而不是让 library mode 强制内联。
- **全局样式入口** —— `emitGlobalStyleEntryPlugin` 把 `dist/es/` 下的全部 css chunk（module 与普通 css，如 `Cursor/cursor.css`）聚合进 `dist/index.css`（即 `animal-island-ui/style` 指向的文件），随后删除这些已聚合的源 chunk —— 没有任何 JS 再引用它们，留在包里只是体积死重。同时清理 `dist/files/` 里的孤儿资源。改完某个组件的 CSS 后，确认这些样式仍出现在 `dist/index.css` 里。
- **插画是字符串，不是模块** —— 场景 SVG 一律用 `new URL('./x.svg', import.meta.url).href` 引用，绝不用 `import`。用 `import` 会在发布的 JavaScript 里留下 `import x from "../../files/x.svg"`，Node 同样解析不了。Vite 的 library mode 会把这类资源内联成 data URI（`shouldInline` 对 `build.lib` 直接返回 `true`），这也是唯一能在消费方打包器里存活的形式。于是四张插画（约 315 KB SVG）住进了 JavaScript，以百分号编码的 data URI 形式比源文件大约 20%。
- **产物里不许有文件式导入** —— `npm run check:bundle` 扫描 `dist/es` 与 `dist/cjs`，命中 `import` / `require` 任何 `.css`、`.less`、`.svg`、`.png` 之类的文件就失败。发布的 JavaScript 必须能被纯 Node 和 SSR 打包器加载。
- **ESM 兼容的类型声明** —— `scripts/fix-dts-extensions.mjs` 把 `dist/types/` 里的相对说明符改写成 ESM 形式（`./Button` → `./Button.js`，`./components/Button` → `./components/Button/index.js`），并去掉样式副作用导入。本包是 ESM（`"type": "module"`），消费方用 `moduleResolution: "node16"` / `"nodenext"` 时无法解析 `tsc` 从源码原样抄来的无扩展名、目录式说明符 —— 模块图整体解析失败，**所有导出退化成 `any`**，消费方的类型检查被静默关掉（issue #79）。`npm run check:types` 会在 `dist/types/` 里仍有缺扩展名或指向不存在 `.d.ts` 的相对说明符时让构建失败。这与上面的 `rewriteCssAssetUrls` 是同一条纪律：让发布产物去适配本包自己的 exports 契约，而不是让消费方迁就我们的源码风格。
- **字体只留 woff2** —— `stripWoffFallbackPlugin` 删掉与 woff2 一起产出的 woff 备份，字体体积降低约 40%。
- `pruneEmptyDirsPlugin('dist')` 清理上述步骤留下的空目录。

## 包契约

`package.json` 已经为按需引入配好，保持这个状态：

- `exports` 把 `.` 映射到 ES / CJS / types 三件套，`./style` 映射到 `dist/index.css`，`./es/*` 映射到保留模块结构的 ES 产物并带 `types` 条件指向 `dist/types/*`，深路径 import 在任何 `moduleResolution` 下都拿得到类型。
- `sideEffects: false` 让打包器可以丢弃未使用的模块。
- `files` 列出构建产物、README 和 CHANGELOG。
- `dependencies` 只保留三个运行时依赖，分别是 `classnames`（组合类名）、`naive-icons`（图标集）与 `dayjs`（日期层，见 [ADR 0005](../adr/0005-dayjs-as-the-date-layer.md)）。包管理器会自动安装这三个包。不得再新增运行时依赖。

`prepublishOnly` 会执行 `npm run build && npm run check:types`，因此每次发布带出去的都是新鲜产物，且绝不会带上 ESM 模块图解析不了的类型声明。

## 发布到 npm

推送 `v*` tag 会触发 `.github/workflows/publish.yml`。手动运行时，请填写已有的 tag 名（如 `v4.1.2`），或从该 tag 运行并留空输入框。工作流在安装依赖前校验所选 tag 必须精确匹配 `package.json` 中的版本号（前缀为 `v`）。只有 `npm run ci` 通过后才会执行 `npm publish --provenance`。

**Trusted Publishing（OIDC）。** 工作流只申请 `id-token: write`，**完全不使用任何 npm token** —— npm 用 GitHub Actions 的 OIDC 身份换取一次性凭据，发布自带 provenance 证明。因此需要在 npmjs.com 上登记 **Trusted Publisher**（包 → Settings → Trusted Publisher → GitHub Actions）：组织/用户 `guokaigdg`、仓库 `animal-island-ui`、工作流 `publish.yml`，并且 **environment name 留空** —— 工作流没有声明 environment，填了名字就对不上 OIDC claim。没有登记时工作流会明确报 `EOTP`，不会静默失败。

长期有效的发布 token 已经不再是可持续的方案：npm 正在弃用可绕过 2FA 的颗粒度 token，并计划在 2027 年 1 月前后禁止它们直接发布（见
[2026 年 7 月的 npm install-time security and GAT bypass2fa deprecation](https://blog.github.com/changelog/2026-07-08-npm-install-time-security-and-gat-bypass2fa-deprecation/)）。
Trusted Publishing 正是官方给出的替代方案，顺带消除了手动持有 token 时会遇到的 token 过期、缺 2FA、安全密钥无法在嵌入式浏览器里完成授权这几类故障。

**发版流程。** 先把 `package.json` 与 `package-lock.json` 的 `version` 提上去，写 `CHANGELOG.md` 对应段落，提交并推送 `main`，然后打 tag 并推送 tag。tag 同时驱动 npm 发布与 demo 部署，GitHub Release 放在之后创建。

```bash
npm version 4.1.2 --no-git-tag-version   # 提升 package.json + lock 的版本号
# …写 CHANGELOG.md、提交、推送 main…
git tag -a v4.1.2 -m "v4.1.2"
git push origin main v4.1.2              # 推送 tag 触发 npm 发布 + demo 部署
```

**npm 12 的安装脚本。** npm 12 默认不再执行依赖的 `preinstall` / `install` / `postinstall`，除非写进白名单，因此 `package.json` 里带了一个 `allowScripts` 块，覆盖两个声明了安装脚本的依赖：`esbuild`（链接平台二进制）与 `fsevents`（macOS 上的原生文件监听）。这个字段归 npm 自己管 —— 它会重写整个块，所以条目是**按包名**放行，依赖升级不会重新追问。`npm approve-scripts --allow-scripts-pending` 可以列出更新的 npm 会追着问哪些。不要手写 `pkg@version` 形式：npm 11 会**追加**第二个 `allowScripts` 块而不是合并，文件里就会留下重复键。

## 徽章

`npm run badges`（`scripts/generate-coverage-badges.mjs`）读取 `coverage/coverage-summary.json` 与 `coverage/vitest-results.json`，写出 `coverage/badges/coverage.json`，通过扫描 `src/components/` 下含有同名 `<Name>.tsx` 的目录统计组件数，并改写 `README.md` 与 `docs/README.zh-CN.md` 里硬编码的 `tests-NN` 和 `components-NN` 徽章。先跑 `npm run test:cov` —— 覆盖率汇总文件缺失时脚本会直接报错退出。

## Demo 站点

`npm run build:demo` 用 `vite.config.demo.ts` 把 demo 构建到 `demo-dist/`；首页版本号在构建时从 `package.json` 的 `version` 读取，发版后无需改动 demo 即可生效。

`.github/workflows/deploy-demo.yml` 负责发布：推送 `v*` tag 时构建 `demo-dist/` 并用 `actions/deploy-pages` 部署；也可以手动运行（Actions → Deploy demo → Run workflow）补发当前 `main`。仓库的 Pages Source 需要保持为 **GitHub Actions**（Settings → Pages → Source）；发布不经过任何分支，因此不依赖 `gh-pages` 的提交 —— 往那个分支推东西不会更新站点。

`github-pages` 环境还用部署规则保护站点（Settings → Environments → github-pages → Deployment branches and tags）。这些规则管的是「谁可以部署」，默认只放行 `main` 分支 —— tag 触发的运行会被拒绝，报 `Tag "vX" is not allowed to deploy to github-pages due to environment protection rules`。需要在那里再加一条 **tag** 规则（`v*`），否则 tag 这条路永远部署不出去。

demo 永远不进 npm 产物。
