import React, { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { useIsomorphicLayoutEffect } from '../internal/useIsomorphicLayoutEffect';
import { PortalThemeContext, ThemeContext, usePortalTheme } from './context';
import type { ThemeMode, ThemeTokens, ThemeContextValue } from './context';

export interface ThemeProviderProps {
    /** 受控模式 */
    theme?: ThemeMode;
    /** 非受控初始偏好，默认亮色 */
    defaultTheme?: ThemeMode;
    /** 用户切换偏好时触发 */
    onThemeChange?: (theme: ThemeMode) => void;
    /** 将主题应用于 html，仅用于应用根节点 */
    global?: boolean;
    /** 非受控模式的 localStorage 键，省略时不持久化 */
    storageKey?: string;
    /** 覆盖本作用域内的主题变量 */
    tokens?: ThemeTokens;
    children?: React.ReactNode;
}

const query = '(prefers-color-scheme: dark)';
const prefersDark = () => window.matchMedia?.(query).matches ?? false;
const light = () => false;
const skip = () => () => {};
function subscribe(listener: () => void) {
    const media = window.matchMedia?.(query);
    if (!media) return skip();
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
}

function preference(value: string | null, fallback: ThemeMode): ThemeMode {
    return value === 'dark' || value === 'light' || value === 'system' ? value : fallback;
}

function applyGlobalTheme(mode: ThemeMode, tokens?: ThemeTokens) {
    const root = document.documentElement;
    const previous = root.getAttribute('data-animal-theme');
    root.dataset.animalTheme = mode;
    const restore = Object.entries(tokens ?? {}).map(([name, value]) => {
        const old = root.style.getPropertyValue(name);
        const priority = root.style.getPropertyPriority(name);
        root.style.setProperty(name, value);
        return () => root.style.setProperty(name, old, priority);
    });
    return () => {
        if (previous === null) root.removeAttribute('data-animal-theme');
        else root.dataset.animalTheme = previous;
        restore.forEach((undo) => undo());
    };
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
    theme,
    defaultTheme = 'light',
    onThemeChange,
    storageKey,
    global = false,
    tokens,
    children,
}) => {
    const parent = usePortalTheme();
    const [local, setLocal] = useState(defaultTheme);
    const mode = theme ?? local;
    const key = theme === undefined ? storageKey : undefined;
    const follow = mode === 'system';
    const dark = useSyncExternalStore(follow ? subscribe : skip, follow ? prefersDark : light, light);

    useIsomorphicLayoutEffect(() => {
        if (!key) return;
        try {
            const storage = window.localStorage;
            setLocal(preference(storage.getItem(key), defaultTheme));
            const sync = (event: StorageEvent) => {
                if (event.storageArea && event.storageArea !== storage) return;
                if (event.key === key || event.key === null) setLocal(preference(event.newValue, defaultTheme));
            };
            window.addEventListener('storage', sync);
            return () => window.removeEventListener('storage', sync);
        } catch {
            // 隐私模式可能拒绝访问存储，仍可在内存中切换。
        }
    }, [key, defaultTheme]);

    const setTheme = useCallback(
        (next: ThemeMode) => {
            if (theme === undefined) {
                setLocal(next);
                if (key) {
                    try {
                        window.localStorage.setItem(key, next);
                    } catch {
                        // 读取成功也可能因配额不足而写入失败。
                    }
                }
            }
            onThemeChange?.(next);
        },
        [key, theme, onThemeChange]
    );

    useIsomorphicLayoutEffect(() => {
        if (global) return applyGlobalTheme(mode, tokens);
    }, [global, mode, tokens]);

    const value = useMemo<ThemeContextValue>(
        () => ({
            theme: mode,
            resolvedTheme: mode === 'dark' || dark ? 'dark' : 'light',
            setTheme,
        }),
        [mode, dark, setTheme]
    );

    const scope = useMemo(
        () => ({
            // 全局弹层已继承 html，重复声明调色板会遮住宿主在根元素上的覆盖。
            'data-animal-theme': global ? undefined : mode,
            style: { ...parent.style, ...tokens },
        }),
        [global, mode, parent.style, tokens]
    );

    return (
        <ThemeContext.Provider value={value}>
            <PortalThemeContext.Provider value={scope}>
                {global ? (
                    children
                ) : (
                    <div data-animal-theme={mode} style={{ display: 'contents', ...scope.style }}>
                        {children}
                    </div>
                )}
            </PortalThemeContext.Provider>
        </ThemeContext.Provider>
    );
};
ThemeProvider.displayName = 'ThemeProvider';
