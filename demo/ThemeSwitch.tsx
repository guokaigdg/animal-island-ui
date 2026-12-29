import React from 'react';
import { SunIcon, MoonIcon, MonitorIcon } from 'naive-icons';
import { useTheme } from '../src';
import './theme.less';

const modes = [
    ['light', '亮色', SunIcon],
    ['dark', '暗色', MoonIcon],
    ['system', '跟随系统', MonitorIcon],
] as const;

export const ThemeSwitch: React.FC<{ withLabels?: boolean }> = ({ withLabels = false }) => {
    const { theme, setTheme } = useTheme();
    return (
        <div
            className={withLabels ? 'demo-theme-switch demo-theme-switch-labeled' : 'demo-theme-switch'}
            role="group"
            aria-label={withLabels ? '预览主题' : '外观'}
        >
            {modes.map(([mode, label, Icon]) => (
                <button
                    type="button"
                    key={mode}
                    title={label}
                    aria-label={label}
                    aria-pressed={theme === mode}
                    onClick={() => setTheme(mode)}
                >
                    <Icon color="var(--animal-icon-color)" size={18} aria-hidden />
                    {withLabels && label}
                </button>
            ))}
        </div>
    );
};
ThemeSwitch.displayName = 'ThemeSwitch';
