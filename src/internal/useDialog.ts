import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { lockBodyScroll, unlockBodyScroll } from './scrollLock';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';

interface Scope {
    parent: Scope | null;
}

interface Layer {
    scope: Scope;
    dialog: HTMLElement;
    opener: HTMLElement | null;
    close: () => void;
    setLevel: (level: number) => void;
}

// Portal 保留 React 上下文，但 DOM 里的两个弹层可能只是 body 下的兄弟节点。
export const DialogContext = createContext<Scope | null>(null);
const layers: Layer[] = [];

function isDescendant(scope: Scope, ancestor: Scope) {
    for (let parent = scope.parent; parent; parent = parent.parent) {
        if (parent === ancestor) return true;
    }
    return false;
}

const focusableSelector = [
    'a[href]',
    'area[href]',
    'button',
    'input:not([type="hidden"])',
    'select',
    'textarea',
    '[tabindex]',
    'audio[controls]',
    'video[controls]',
    '[contenteditable]:not([contenteditable="false"])',
].join(',');

function isVisible(el: HTMLElement) {
    if (el.checkVisibility) return el.checkVisibility({ visibilityProperty: true });
    if (getComputedStyle(el).visibility !== 'visible') return false;
    for (let node: HTMLElement | null = el; node; node = node.parentElement) {
        if (getComputedStyle(node).display === 'none') return false;
    }
    return true;
}

function getFocusable(dialog: HTMLElement) {
    return Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (el) =>
            el.tabIndex >= 0 &&
            !el.matches(':disabled') &&
            !el.closest('[hidden], [inert], [aria-hidden="true"]') &&
            isVisible(el)
    );
}

function focusFirst(dialog: HTMLElement) {
    (getFocusable(dialog)[0] ?? dialog).focus();
}

function topVisibleLayer() {
    // Suspense 会隐藏 Portal 的容器，但保留普通 effect 及弹层原有的堆叠顺序。
    for (let i = layers.length - 1; i >= 0; i--) {
        const layer = layers[i];
        if (layer.dialog.isConnected && isVisible(layer.dialog)) return layer;
    }
}

function onKeyDown(event: KeyboardEvent) {
    // Select 和日期面板等子控件会先消费 Escape。
    if (event.defaultPrevented || event.isComposing || (event.key !== 'Escape' && event.key !== 'Tab')) return;
    const top = topVisibleLayer();
    if (!top) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        top.close();
        return;
    }
    const { dialog } = top;
    const focusables = getFocusable(dialog);
    const first = focusables[0] ?? dialog;
    const last = focusables[focusables.length - 1] ?? dialog;
    const active = document.activeElement;
    if (active === dialog || !dialog.contains(active) || active === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
    }
}

function register(layer: Layer) {
    // 同一轮挂载时子组件的 effect 先执行，后注册的父层应插到它下面。
    const child = layers.findIndex((entry) => isDescendant(entry.scope, layer.scope));
    if (child < 0) {
        layers.push(layer);
    } else {
        layer.opener = layers[child].opener;
        layers.splice(child, 0, layer);
    }
    layers.forEach((entry, index) => entry.setLevel(index));
    if (layers.length === 1) document.addEventListener('keydown', onKeyDown);
    if (child < 0) focusFirst(layer.dialog);

    return () => {
        const index = layers.indexOf(layer);
        layers.splice(index, 1);
        if (!layers.length) document.removeEventListener('keydown', onKeyDown);
        const above = layers[index];
        if (above) {
            // 下层先卸载时，不能抢走上层焦点，也不能让它以后把焦点还给已卸载的节点。
            if (layer.dialog.contains(above.opener)) above.opener = layer.opener;
            layers.forEach((entry, i) => entry.setLevel(i));
            return;
        }
        const next = topVisibleLayer();
        if (layer.opener?.isConnected && (!next || next.dialog.contains(layer.opener))) {
            layer.opener.focus();
        } else if (next) {
            focusFirst(next.dialog);
        }
    };
}

export function useDialog(open: boolean, onClose?: () => void) {
    const parent = useContext(DialogContext);
    const scope = useMemo(() => ({ parent }), [parent]);
    const dialogRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef(onClose);
    const [level, setLevel] = useState(0);

    useIsomorphicLayoutEffect(() => {
        closeRef.current = onClose;
    }, [onClose]);

    useIsomorphicLayoutEffect(() => {
        if (!open || !dialogRef.current) return;
        lockBodyScroll();
        return unlockBodyScroll;
    }, [open]);

    // Drawer 退场时仍留在 DOM，layout cleanup 里归还的焦点会被 React 恢复到抽屉内。
    useEffect(() => {
        if (!open || !dialogRef.current) return;
        return register({
            scope,
            dialog: dialogRef.current,
            opener: document.activeElement instanceof HTMLElement ? document.activeElement : null,
            close: () => closeRef.current?.(),
            setLevel,
        });
    }, [open, scope]);

    // 与 Modal、Drawer、Image 和 Upload 的遮罩基础层级保持一致。
    return { scope, dialogRef, zIndex: level ? 1000 + level : undefined };
}
