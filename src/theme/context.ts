import { createContext, useContext } from 'react';
import type { CSSProperties } from 'react';
import type { ThemeToken } from './tokens';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = Exclude<ThemeMode, 'system'>;
export type ThemeTokens = Partial<Record<ThemeToken, string>>;

export interface ThemeContextValue {
    /** 用户偏好 */
    theme: ThemeMode;
    /** 当前生效的配色 */
    resolvedTheme: ResolvedTheme;
    /** 受控模式下只触发 onThemeChange */
    setTheme: (theme: ThemeMode) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
    theme: 'light',
    resolvedTheme: 'light',
    setTheme: () => {},
});

export const useTheme = (): ThemeContextValue => useContext(ThemeContext);

export const PortalThemeContext = createContext<{
    'data-animal-theme'?: ThemeMode;
    style?: CSSProperties & ThemeTokens;
}>({});

// Portal 保留 React 上下文，却可能离开声明 CSS 变量的 DOM 子树。
export const usePortalTheme = () => useContext(PortalThemeContext);
