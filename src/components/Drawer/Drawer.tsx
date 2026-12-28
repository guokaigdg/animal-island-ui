import { usePortalTheme } from '../../theme/context';
import React, { useEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';
import { Cursor } from '../Cursor';
import { DialogContext, useDialog } from '../../internal/useDialog';
import { usePortalTarget } from '../../internal/usePortalTarget';
import styles from './drawer.module.less';

export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom';

export interface DrawerProps {
    /** 是否可见 */
    open: boolean;
    /** 标题 */
    title?: React.ReactNode;
    /** 弹出位置，默认 'right' */
    placement?: DrawerPlacement;
    /** 宽度（left / right 时生效），默认 378 */
    width?: number | string;
    /** 高度（top / bottom 时生效），默认 300 */
    height?: number | string;
    /** 点击遮罩关闭，默认 true */
    maskClosable?: boolean;
    /** 背景下沉景深效果，默认 true */
    pushBackground?: boolean;
    /** 底部区域，传 null 或不传则不渲染 */
    footer?: React.ReactNode | null;
    /** 关闭回调 */
    onClose?: () => void;
    /** 自定义内容 */
    children?: React.ReactNode;
    className?: string;
    /** 遮罩层自定义样式 */
    maskStyle?: React.CSSProperties;
}

type BackgroundState = {
    holders: number;
    frame: number;
    original: Pick<CSSStyleDeclaration, 'transform' | 'borderRadius' | 'overflow' | 'transition' | 'willChange'>;
};

// 抽屉可以按任意顺序关闭。还原 transition 后才释放快照，避免快速重开时记住临时过渡样式。
const backgrounds = new WeakMap<HTMLElement, BackgroundState>();

function pushElement(el: HTMLElement) {
    const style = el.style;
    let state = backgrounds.get(el);
    if (!state) {
        const { transform, borderRadius, overflow, transition, willChange } = style;
        state = { holders: 0, frame: 0, original: { transform, borderRadius, overflow, transition, willChange } };
        backgrounds.set(el, state);
    } else if (state.holders === 0) {
        cancelAnimationFrame(state.frame);
    }
    state.holders++;
    if (state.holders > 1) return;

    style.transition = 'transform 0.36s cubic-bezier(0.2, 0, 0.2, 1), border-radius 0.36s ease';
    // 背景加 blur 会使大面积内容重新光栅化，首次打开时会卡顿。
    style.willChange = 'transform';
    state.frame = requestAnimationFrame(() => {
        style.transform = 'scale(0.94)';
        style.borderRadius = '14px';
        style.overflow = 'hidden';
    });
}

function releaseElement(el: HTMLElement) {
    const state = backgrounds.get(el);
    if (!state) return;
    state.holders--;
    if (state.holders > 0) return;
    cancelAnimationFrame(state.frame);
    const { transform, borderRadius, overflow, transition, willChange } = state.original;
    Object.assign(el.style, { transform, borderRadius, overflow });
    // 先让浏览器按下沉时的过渡恢复 transform，下一帧再交还原来的 transition。
    state.frame = requestAnimationFrame(() => {
        Object.assign(el.style, { transition, willChange });
        backgrounds.delete(el);
    });
}

/**
 * Drawer 下沉景深抽屉
 *
 * 抽屉本体始终在 DOM 中（参考 index.html 的下沉景深抽屉结构）：
 * - 关闭态由 placement 类（transform: translateX/Y(...)）定义，
 *   打开态由 panelOpen 覆盖（transform: none），浏览器能稳定捕获两端状态，
 *   transition 入场/退场自动反向播放。
 * - 关闭时用 aria-hidden 把抽屉排除在无障碍树之外，关闭状态下也保留 focus 行为兼容。
 * - 面板上加 inert={!open} 防止关闭时被 Tab 进入。
 */
export const Drawer: React.FC<DrawerProps> = ({
    open,
    title,
    placement = 'right',
    width = 378,
    height = 300,
    maskClosable = true,
    pushBackground = true,
    footer,
    onClose,
    children,
    className,
    maskStyle,
}) => {
    const target = usePortalTarget();
    const active = open && target !== null;
    const { scope, dialogRef, zIndex } = useDialog(active, onClose);

    useEffect(() => {
        if (!active || !pushBackground) return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

        const candidates = Array.from(document.body.children).filter((el): el is HTMLElement => {
            if (!(el instanceof HTMLElement)) return false;
            // 跳过脚本/样式/无脚本标签
            const tag = el.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return false;
            // 跳过显式标记忽略的元素
            if (el.hasAttribute('data-animal-drawer-ignore')) return false;
            // Cursor 包裹器本身不是 fixed，给它加 transform 会改变内部遮罩的定位基准。
            if (el.hasAttribute('data-animal-drawer-portal') || el.querySelector(':scope > [data-animal-modal-mask]'))
                return false;
            // 跳过 fixed 定位（遮罩、面板、其他 portal 均为 fixed，自动排除）
            return getComputedStyle(el).position !== 'fixed';
        });

        candidates.forEach(pushElement);
        return () => candidates.forEach(releaseElement);
    }, [active, pushBackground]);

    const handleMaskClick = useCallback(() => {
        if (maskClosable) onClose?.();
    }, [maskClosable, onClose]);

    const handleContentClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
    }, []);

    const portalTheme = usePortalTheme();
    const idPrefix = `animal-drawer-${useId().replace(/:/g, '')}`;
    const titleId = `${idPrefix}-title`;
    if (!target) return null;

    // 挂载后关闭时保留 DOM：关闭态由 placement 类（transform: translateX/Y(...)）定义，
    // 打开态由 .panelOpen 覆盖（transform: none），CSS transition 入场/退场自动反向播放。
    // 关闭时通过 inert + aria-hidden 把抽屉从无障碍树和 Tab 顺序中排除。
    // inert 的写法随 React 版本而变：
    //   - React 18 只接受字符串（布尔 true 会被丢弃并打印 “non-boolean attribute” 告警）；
    //   - React 19 改为布尔属性（空字符串会被当作 false 并告警）。
    const inertValue = Number.parseInt(React.version, 10) >= 19 ? true : '';
    const inertProps = !open ? ({ inert: inertValue } as unknown as React.HTMLAttributes<HTMLDivElement>) : {};

    const panelClass = [
        styles.panel,
        placement === 'left' && styles.panelLeft,
        placement === 'right' && styles.panelRight,
        placement === 'top' && styles.panelTop,
        placement === 'bottom' && styles.panelBottom,
        open && styles.panelOpen,
        className,
    ]
        .filter(Boolean)
        .join(' ');

    const panelStyle: React.CSSProperties = {};
    if (placement === 'left' || placement === 'right') {
        panelStyle.width = typeof width === 'number' ? `${width}px` : width;
    } else {
        panelStyle.height = typeof height === 'number' ? `${height}px` : height;
    }

    const drawerContent = (
        <div {...portalTheme} data-animal-drawer-portal>
            <Cursor>
                <div
                    data-animal-drawer-mask
                    className={[styles.mask, open && styles.maskOpen].filter(Boolean).join(' ')}
                    style={{ zIndex, ...maskStyle }}
                    onClick={handleMaskClick}
                    aria-hidden={!open}
                    {...inertProps}
                >
                    <div
                        ref={dialogRef}
                        className={panelClass}
                        style={panelStyle}
                        onClick={handleContentClick}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={title ? titleId : undefined}
                        aria-hidden={!open}
                        tabIndex={-1}
                    >
                        {title && (
                            <div className={styles.header}>
                                <div className={styles.title} id={titleId}>
                                    {title}
                                </div>
                                <button type="button" className={styles.close} onClick={onClose} aria-label="关闭">
                                    ×
                                </button>
                            </div>
                        )}
                        <div className={styles.body}>{children}</div>
                        {footer && <div className={styles.footer}>{footer}</div>}
                    </div>
                </div>
            </Cursor>
        </div>
    );

    return createPortal(<DialogContext.Provider value={scope}>{drawerContent}</DialogContext.Provider>, target);
};

Drawer.displayName = 'Drawer';
