# 颜色主题

引入一次 `animal-island-ui/style`。未配置主题时，即使系统偏好暗色，也保持原有亮色。纯 CSS 用法为 `<html data-animal-theme="dark">`，支持 `light`、`dark` 和 `system`。CSS 媒体查询在 hydration 前后都能响应系统变化。主题属性同步设置原生控件的 `color-scheme`。页面背景由应用管理，可使用 `var(--animal-bg-page)` 和 `var(--animal-text-color)`。

## React

```tsx
import { Input, ThemeProvider, useTheme } from 'animal-island-ui';
import 'animal-island-ui/style';

function Toggle() {
    const { resolvedTheme, setTheme } = useTheme();
    return <button onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>Light / Dark</button>;
}

export function App() {
    return (
        <ThemeProvider global defaultTheme="system" storageKey="island-mode">
            <Toggle />
            <ThemeProvider theme="dark" tokens={{ '--animal-input-bg': '#392f25' }}>
                <Input placeholder="岛名" />
            </ThemeProvider>
        </ThemeProvider>
    );
}
```

每个文档只使用一个全局 Provider。它设置 `html` 上的属性和变量，卸载时恢复原值。默认的局部 Provider 使用 `display: contents` 的 `div` 划定范围。对于表格行等限制直接子元素类型的结构，应将 Provider 放在结构外层。用 `tokens` 传入局部覆盖，浮层也会继承这些值。嵌套的 Provider 继承父级覆盖，并独立选择模式。

用 `theme` 控制模式，父级通过 `onThemeChange` 响应切换请求。非受控模式的 `defaultTheme` 默认为 `light`。设置 `storageKey` 才会使用 localStorage 并同步其他标签页，存储不可用时仍可在内存中切换。`useTheme()` 提供用户偏好 `theme`、实际配色 `resolvedTheme` 和 `setTheme`。普通组件使用 CSS 变量即可切换颜色，无需订阅 Hook。

## 服务端渲染

偏好已知时直接在 `html` 输出主题属性。偏好保存在浏览器时，在文档 head 中于首次绘制前渲染 `<ThemeScript defaultTheme="system" storageKey="island-mode" nonce={nonce} />`，配置与全局 Provider 保持一致。内容安全策略要求 nonce 时传入对应值。如果 React 对整个文档进行 hydration，可在 `html` 上用 `suppressHydrationWarning` 允许提前修改属性。`system` 模式下 Hook 的服务端快照为亮色，CSS 会立即选择正确的色板。服务端标记应独立于浏览器偏好。

## Portal

在服务端和客户端首次水合时，`Modal`、`Drawer` 与 `useNotification()` 的 holder 都不渲染 Portal。水合后，Portal 会挂载到 `document.body`。纯客户端渲染时直接挂载。

局部弹窗和菜单应使用 Provider。CSS 变量按 DOM 层级继承，普通容器上的主题属性无法直接传到挂载在 body 的 Portal。Modal、Drawer、Image、Pagination 和共享浮层转发作用域，并保留原有层叠与焦点边界。静态 `Notification` 方法跟随文档主题。局部通知可使用 `const [api, holder] = useNotification()`，把 `{holder}` 渲染在对应的 Provider 内，再调用 `api.success(...)`。每个 holder 独立管理通知、key 和计时器。同一位置的通知共用一列，包括静态 API 发出的通知。

## 色板与 Token

亮色模式保留原有 `--animal-*` 变量的作用范围。例如，覆盖 `--animal-primary-color` 仍会改变 Time 的星期文字颜色。DatePicker 的选中日期和 Progress 的渐变在旧版中使用固定色值，现由独立的 `--animal-accent` 控制。暗色模式使用暖木色表面、奶油色文字、薄荷色强调和金黄色焦点。主按钮通过较深的底座保留按压层次。彩色卡片、缎带折角、纹理和图表分别使用对应的颜色。用户显式传入的颜色优先。照片、图标填充和语法高亮保留自身色彩。自定义颜色时应同时检查前景与背景。

## 图标描边

`naive-icons` 的默认墨色描边使用 `--animal-icon-color`，亮色为 `#2a2a2a`，暗色为 `#d8c5aa`。实心加载按钮和实心危险按钮使用 `--animal-icon-on-accent`。透明的幽灵主按钮在加载时保留默认图标颜色。Avatar、Button、Divider 等图标插槽会识别默认墨色的 48×48 SVG。传入其他 `color` 或 `currentColor` 可自行控制颜色。独立图标使用 `<MapIcon color="var(--animal-icon-color)" />`，这样内部单独声明墨色描边的路径也会跟随主题。彩色细节和填充保持原样。

`src/tokens/primitives.json` 使用 DTCG 颜色数据记录 sRGB 色板。`light.json` 和 `dark.json` 将相同的语义名称映射到色板。`components.json` 为组件覆盖项指定语义回退值。例如 `--animal-button-primary-bg` 在按钮使用处回退至 `--animal-button-face`。组件覆盖项可以不设置。可通过生成的 `ThemeToken` 和 `ThemeTokens` 类型查询支持的颜色变量。

修改 Token 后运行 `npm run tokens`，并保留生成的 Less 文件、Token 类型和图表色板。`npm run check:tokens` 校验两套色板、生成文件和组件中的十六进制色值。详见[主题检查](../development/testing.md#主题检查)。
