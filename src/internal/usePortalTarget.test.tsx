import React from 'react';
import { act, screen } from '@testing-library/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { Drawer } from '../components/Drawer';
import { Modal } from '../components/Modal';
import { useNotification } from '../components/Notification';
import { ThemeProvider } from '../theme/ThemeProvider';

function Notice() {
    const [api, holder] = useNotification();
    React.useEffect(() => {
        api.success({ message: '通知', duration: 0 });
    }, [api]);
    return holder;
}

it.each([
    { name: '通知', overlay: <Notice />, role: 'status', open: true },
    { name: '关闭的抽屉', overlay: <Drawer open={false} />, role: 'dialog', open: false },
    { name: '打开的抽屉', overlay: <Drawer open title="抽屉" />, role: 'dialog', open: true },
    { name: '打开的弹窗', overlay: <Modal open title="弹窗" typewriter={false} />, role: 'dialog', open: true },
])('$name 水合时保留已输入的内容和原节点', async ({ overlay, role, open }) => {
    const app = (
        <ThemeProvider theme="dark">
            {overlay}
            <input defaultValue="" />
        </ThemeProvider>
    );
    const container = document.createElement('div');
    try {
        vi.stubGlobal('window', undefined);
        vi.stubGlobal('document', undefined);
        container.innerHTML = renderToString(app);
    } finally {
        vi.unstubAllGlobals();
    }
    document.body.appendChild(container);
    const input = container.querySelector('input')!;
    input.value = '用户在 JS 加载前已输入';
    const originalOverflow = document.body.style.overflow;
    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    try {
        await act(async () => {
            root = hydrateRoot(container, app, { onRecoverableError });
        });
        expect(onRecoverableError).not.toHaveBeenCalled();
        expect(container.querySelector('input')).toBe(input);
        expect(input).toHaveValue('用户在 JS 加载前已输入');

        const panel = screen.getByRole(role, { hidden: !open });
        expect(container).not.toContainElement(panel);
        expect(panel.closest('[data-animal-theme]')).toHaveAttribute('data-animal-theme', 'dark');
        if (!open) expect(panel).toHaveAttribute('aria-hidden', 'true');
        if (role === 'dialog' && open) {
            expect(document.body.style.overflow).toBe('hidden');
            expect(panel.contains(document.activeElement)).toBe(true);
        } else {
            expect(document.body.style.overflow).toBe(originalOverflow);
        }
    } finally {
        act(() => root?.unmount());
        container.remove();
    }
    expect(document.body.style.overflow).toBe(originalOverflow);
});
