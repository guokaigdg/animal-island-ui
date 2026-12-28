import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { setup } from '@test/utils';
import { ThemeProvider } from './ThemeProvider';
import { ThemeScript } from './ThemeScript';
import { useTheme } from './context';
import { Select } from '../components/Select';
import { Modal } from '../components/Modal';
import { Drawer } from '../components/Drawer';
import { Notification, useNotification } from '../components/Notification';

const Probe = () => {
    const { theme, resolvedTheme, setTheme } = useTheme();
    return (
        <button onClick={() => setTheme('dark')}>
            {theme}/{resolvedTheme}
        </button>
    );
};
const html = document.documentElement;
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    delete html.dataset.animalTheme;
    html.style.removeProperty('--animal-primary-color');
});

describe('ThemeProvider', () => {
    it('不使用 Provider 或未配置偏好时保持亮色，不接管宿主页面', async () => {
        const user = setup();
        const page = render(<Probe />);
        expect(screen.getByText('light/light')).toBeVisible();
        page.rerender(
            <ThemeProvider>
                <Probe />
            </ThemeProvider>
        );
        await user.click(screen.getByText('light/light'));
        expect(screen.getByText('dark/dark').closest('[data-animal-theme]')).toHaveAttribute(
            'data-animal-theme',
            'dark'
        );
        expect(html).not.toHaveAttribute('data-animal-theme');
        expect(localStorage.length).toBe(0);
    });

    it('受控偏好只发出请求，等待父级更新', async () => {
        const user = setup();
        const change = vi.fn();
        localStorage.setItem('mode', 'dark');
        const page = render(
            <ThemeProvider theme="light" storageKey="mode" onThemeChange={change}>
                <Probe />
            </ThemeProvider>
        );
        await user.click(screen.getByText('light/light'));
        expect(change).toHaveBeenCalledWith('dark');
        expect(screen.getByText('light/light')).toBeVisible();
        page.rerender(
            <ThemeProvider theme="dark">
                <Probe />
            </ThemeProvider>
        );
        expect(screen.getByText('dark/dark')).toBeVisible();
    });

    it('全局模式读取偏好、同步跨页更新与删除，卸载时还原原有属性和变量', async () => {
        const user = setup();
        html.dataset.animalTheme = 'system';
        html.style.setProperty('--animal-primary-color', 'red', 'important');
        localStorage.setItem('mode', 'dark');
        const page = render(
            <React.StrictMode>
                <ThemeProvider global storageKey="mode" tokens={{ '--animal-primary-color': 'gold' }}>
                    <Probe />
                </ThemeProvider>
            </React.StrictMode>
        );
        expect(html.dataset.animalTheme).toBe('dark');
        expect(html.style.getPropertyValue('--animal-primary-color')).toBe('gold');
        act(() => {
            window.dispatchEvent(new StorageEvent('storage', { key: 'mode', newValue: null }));
        });
        expect(html.dataset.animalTheme).toBe('light');
        localStorage.clear();
        await user.click(screen.getByText('light/light'));
        expect(localStorage.getItem('mode')).toBe('dark');
        act(() => {
            window.dispatchEvent(new StorageEvent('storage', { key: null }));
        });
        expect(html.dataset.animalTheme).toBe('light');
        page.unmount();
        expect(html.dataset.animalTheme).toBe('system');
        expect(html.style.getPropertyValue('--animal-primary-color')).toBe('red');
        expect(html.style.getPropertyPriority('--animal-primary-color')).toBe('important');
    });
    it('存储不可用时允许内存内切换', async () => {
        const user = setup();
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        render(
            <ThemeProvider storageKey="mode">
                <Probe />
            </ThemeProvider>
        );
        await user.click(screen.getByText('light/light'));
        expect(screen.getByText('dark/dark')).toBeVisible();
    });

    it('跟随系统变化，手动选择后移除监听', async () => {
        const user = setup();
        const target = new EventTarget();
        const remove = vi.spyOn(target, 'removeEventListener');
        const media = Object.assign(target, { matches: false });
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => media)
        );
        render(
            <ThemeProvider defaultTheme="system">
                <Probe />
            </ThemeProvider>
        );
        expect(screen.getByText('system/light')).toBeVisible();
        act(() => {
            media.matches = true;
            media.dispatchEvent(new Event('change'));
        });
        await user.click(screen.getByText('system/dark'));
        expect(remove).toHaveBeenCalledWith('change', expect.any(Function));
        expect(screen.getByText('dark/dark')).toBeVisible();
    });

    it('全局弹层直接继承文档的主题和 CSS 覆盖', async () => {
        const user = setup();
        render(
            <ThemeProvider global theme="dark">
                <Select options={[{ key: 'one', label: '樱桃' }]} />
            </ThemeProvider>
        );
        await user.click(screen.getByRole('combobox'));
        expect(screen.getByRole('listbox').closest('[data-animal-theme]')).toBe(html);
    });

    it('局部主题的下拉菜单继承父级覆盖，打开时可切换', async () => {
        const user = setup();
        const app = (dark: boolean) => (
            <ThemeProvider theme="light" tokens={{ '--animal-text-color': 'tan' }}>
                <ThemeProvider theme={dark ? 'dark' : 'light'} tokens={{ '--animal-select-popup-bg': 'plum' }}>
                    <Select options={[{ key: 'one', label: '樱桃' }]} />
                </ThemeProvider>
            </ThemeProvider>
        );
        const page = render(app(true));
        await user.click(screen.getByRole('combobox'));
        const panel = screen.getByRole('listbox').closest<HTMLElement>('[data-animal-theme]')!;
        expect(page.container).not.toContainElement(panel);
        expect(panel.dataset.animalTheme).toBe('dark');
        expect(panel.style.getPropertyValue('--animal-select-popup-bg')).toBe('plum');
        expect(panel.style.getPropertyValue('--animal-text-color')).toBe('tan');
        page.rerender(app(false));
        expect(panel.dataset.animalTheme).toBe('light');
    });

    it.each([Modal, Drawer])('弹层保留作用域和变量', async (Dialog) => {
        render(
            <ThemeProvider theme="dark" tokens={{ '--animal-bg-surface': 'olive' }}>
                <Dialog open>浮层</Dialog>
            </ThemeProvider>
        );
        const panel = (await screen.findByRole('dialog')).closest<HTMLElement>('[data-animal-theme]')!;
        expect(panel.dataset.animalTheme).toBe('dark');
        expect(panel.style.getPropertyValue('--animal-bg-surface')).toBe('olive');
    });

    it('同位置的局部和静态通知共享排列空间，按实例隔离 key 和主题', async () => {
        const user = setup();
        const Notice = ({ name }: { name: string }) => {
            const [api, holder] = useNotification();
            return (
                <>
                    {holder}
                    <button onClick={() => api.success({ message: name, key: 'same', duration: 0 })}>{name}</button>
                </>
            );
        };
        const app = (dark: boolean) => (
            <>
                <ThemeProvider theme={dark ? 'dark' : 'light'}>
                    <Notice name="一" />
                </ThemeProvider>
                <ThemeProvider theme="light">
                    <Notice name="二" />
                </ThemeProvider>
            </>
        );
        const page = render(app(true));
        await user.click(screen.getByRole('button', { name: '一' }));
        await user.click(screen.getByRole('button', { name: '二' }));
        act(() => Notification.success({ message: '静态', key: 'same', duration: 0 }));
        const notices = screen.getAllByRole('status');
        expect(notices).toHaveLength(3);
        const stack = notices[0].parentElement;
        expect(stack).toHaveAttribute('data-position', 'top');
        expect(notices[1].parentElement).toBe(stack);
        expect(notices[2].parentElement).toBe(stack);
        expect(notices[0]).toHaveAttribute('data-animal-theme', 'dark');
        expect(notices[1]).toHaveAttribute('data-animal-theme', 'light');
        expect(notices[2]).not.toHaveAttribute('data-animal-theme');
        page.rerender(app(false));
        expect(notices[0]).toHaveAttribute('data-animal-theme', 'light');
        page.unmount();
        expect(screen.getByRole('status')).toHaveTextContent('静态');
        act(() => Notification.destroy());
        expect(document.querySelector('[data-animal-notification-root]')).toBeNull();
    });

    it('首屏脚本带 nonce，存储键无法提前闭合 script', () => {
        const markup = renderToStaticMarkup(<ThemeScript nonce="abc" storageKey="</script><img>" />);
        expect(markup).toContain('nonce="abc"');
        expect(markup).not.toContain('<img>');
        expect(markup.match(/<\/script>/g)).toHaveLength(1);
    });
});
