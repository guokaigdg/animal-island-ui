# Color themes

Import `animal-island-ui/style` once. With no configuration, the original light theme stays active even when the OS prefers dark. The CSS-only entry point is `<html data-animal-theme="dark">`. Supported values are `light`, `dark` and `system`. CSS media queries handle system changes, including before hydration. The attribute sets the native `color-scheme`. Apps own their page background and can use `var(--animal-bg-page)` and `var(--animal-text-color)`.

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
                <Input placeholder="Island" />
            </ThemeProvider>
        </ThemeProvider>
    );
}
```

Use one global provider per document. It writes to `html` and restores the previous attribute and overridden properties when unmounted. By default a provider scopes styles to a `div` with `display: contents`. Place this boundary outside elements with restricted children such as a table row. Pass local overrides in `tokens` so they also reach floating content. A nested provider inherits overrides and selects its own mode.

`theme` controls the mode. Handle `onThemeChange` in the parent. For uncontrolled usage `defaultTheme` defaults to `light`. Setting `storageKey` opts into localStorage and cross-tab updates. A denied storage request falls back to memory. `useTheme()` exposes the requested `theme`, the effective `resolvedTheme` and `setTheme`. Use CSS variables for colors so ordinary components can switch without reading the hook.

## Server rendering

Emit a known preference on `html`. For browser storage, render `<ThemeScript defaultTheme="system" storageKey="island-mode" nonce={nonce} />` in the document head before the first paint, with the same settings as the global provider. Supply the nonce when the content security policy requires one. If React hydrates the document itself, allow this pre-hydration attribute change on `html` with `suppressHydrationWarning`. For `system` the server snapshot of the hook is light. CSS selects the right palette immediately. Keep server markup independent of the browser preference.

## Portals

`Modal`, `Drawer` and the `useNotification()` holder omit portals during server rendering and the first hydration pass. They mount portals into `document.body` after hydration. Client-only rendering mounts them immediately.

Use the provider for scoped dialogs and menus. CSS inheritance follows DOM ancestry, so an attribute on a plain container cannot propagate through a portal to the body. Modal, Drawer, Image, Pagination and shared floating panels forward the scope without changing stacking or focus boundaries. Static `Notification` calls use the document theme. To bind notifications to a subtree, call `const [api, holder] = useNotification()`, render `{holder}` inside that provider and use `api.success(...)`. Each holder owns its entries, keys and timers. Notifications at the same position stack together across holders and the static API.

## Palette and tokens

Light mode preserves the scope of existing `--animal-*` overrides. For example, changing `--animal-primary-color` still affects the weekday in Time. DatePicker selection and the Progress gradient used fixed colors in earlier releases and now use the separate `--animal-accent` token. Dark mode uses warm wood surfaces, cream text, mint accents and golden focus cues. A darker solid base keeps the primary button's pressed depth. Colored cards, ribbon folds, patterns and charts have separate roles. Explicit user colors take precedence. Photos, icon fills and syntax hues keep their identities. Review custom foreground and background pairs together.

## Icon strokes

The default `naive-icons` ink follows `--animal-icon-color` (light `#2a2a2a`, dark `#d8c5aa`). Loading buttons with a solid fill and solid danger buttons use `--animal-icon-on-accent`. Transparent primary ghost buttons keep the default icon color while loading. Icon slots such as Avatar, Button and Divider recognize the default 48×48 SVG with its original ink. A different `color` or `currentColor` opts out. For standalone icons use `<MapIcon color="var(--animal-icon-color)" />` so paths with their own ink stroke also follow the theme. Colored details and fills stay intact.

The DTCG color data in `src/tokens/primitives.json` supplies sRGB colors. `light.json` and `dark.json` bind the same semantic names to that palette. `components.json` maps component overrides to semantic fallbacks. For example, `--animal-button-primary-bg` falls back to `--animal-button-face` at the button itself. Component overrides may be unset. Use the generated `ThemeToken` and `ThemeTokens` types to find supported color properties.

After a token change run `npm run tokens` and include the generated Less files, token types and chart palette. `npm run check:tokens` validates both palettes, generated files and component hex literals. See [theme checks](../development/testing.md#theme-checks).
