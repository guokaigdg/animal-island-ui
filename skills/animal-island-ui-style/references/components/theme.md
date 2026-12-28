# Theme API

Import `animal-island-ui/style` once. Use the installed package declarations to check availability. With no preference, the library uses its original light colors. For a CSS-only switch, put `data-animal-theme="light"`, `"dark"` or `"system"` on `html`.

```tsx
type ThemeMode = 'light' | 'dark' | 'system';
type ResolvedTheme = Exclude<ThemeMode, 'system'>;
type ThemeTokens = Partial<Record<ThemeToken, string>>;

interface ThemeProviderProps {
    theme?: ThemeMode;
    defaultTheme?: ThemeMode;
    onThemeChange?: (theme: ThemeMode) => void;
    global?: boolean;
    storageKey?: string;
    tokens?: ThemeTokens;
    children?: React.ReactNode;
}

interface ThemeScriptProps {
    defaultTheme?: ThemeMode;
    storageKey?: string;
    nonce?: string;
}

interface ThemeContextValue {
    theme: ThemeMode;
    resolvedTheme: ResolvedTheme;
    setTheme: (theme: ThemeMode) => void;
}

declare function useTheme(): ThemeContextValue;
```

Use `<FlowerIcon color="var(--animal-icon-color)" />` for standalone `naive-icons` that follow the nearest theme.

`ThemeToken` is the generated union of supported color property names. A provider is local by default. Use one `global` provider for the document. Pass component overrides via `tokens` to propagate them through portals.

```tsx
import { ThemeProvider, Button } from 'animal-island-ui';

<ThemeProvider global defaultTheme="system" storageKey="island-mode">
    <ThemeProvider theme="dark" tokens={{ '--animal-button-primary-bg': '#524333' }}>
        <Button type="primary">Continue</Button>
    </ThemeProvider>
</ThemeProvider>
```

Use `theme` and `onThemeChange` for a controlled preference. Uncontrolled persistence requires a storage key. For SSR put `ThemeScript` in the head before paint and match the global provider's `storageKey` and `defaultTheme`. Use [scoped notifications](Notification.md) inside a local provider.
