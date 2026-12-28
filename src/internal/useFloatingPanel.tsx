import { usePortalTheme } from '../theme/context';
import { useEffect, useRef, useState, type FocusEvent, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';

type Placement = 'start' | 'center' | 'side';
const GAP = 6;

function positionPanel(rect: DOMRect, layer: HTMLElement, panel: HTMLElement, placement: Placement) {
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    const width = viewport?.width ?? window.innerWidth;
    const height = viewport?.height ?? window.innerHeight;
    const right = left + width;
    const above = rect.top - top - GAP;
    const below = top + height - rect.bottom - GAP;
    // 限高的是外层，内容保持自然尺寸，否则滚动后会按已裁剪的高度误判翻转方向。
    const panelWidth = panel.offsetWidth;
    const panelHeight = panel.offsetHeight;
    const fitsRight = rect.right + GAP + panelWidth <= right;
    const fitsLeft = rect.left - GAP - panelWidth >= left;
    const flip = below < panelHeight && above > below;
    let maxHeight = Math.max(0, Math.floor(Math.min(height, flip ? above : below)));
    let x = placement === 'start' ? rect.left : rect.left + (rect.width - panelWidth) / 2;
    let y = flip ? rect.top - GAP - Math.min(maxHeight, panelHeight) : rect.bottom + GAP;
    if (placement === 'side' && (fitsRight || fitsLeft)) {
        x = fitsRight ? rect.right + GAP : rect.left - GAP - panelWidth;
        const centerY = rect.top + (rect.height - panelHeight) / 2;
        if (centerY >= top && centerY + panelHeight <= top + height) {
            y = centerY;
            maxHeight = height;
        }
    }
    Object.assign(layer.style, {
        left: `${Math.max(left, Math.min(x, right - panelWidth))}px`,
        top: `${Math.max(top, y)}px`,
        maxWidth: `${Math.floor(width)}px`,
        maxHeight: `${maxHeight}px`,
        overflow: panelHeight > maxHeight || panelWidth > width ? 'auto' : 'visible',
    });
}

export function useFloatingPanel(open: boolean, onClose: () => void, placement: Placement = 'start') {
    const portalTheme = usePortalTheme();
    const triggerRef = useRef<HTMLDivElement>(null);
    const layerRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef(onClose);
    const [container, setContainer] = useState<HTMLElement | null>(null);

    useIsomorphicLayoutEffect(() => {
        closeRef.current = onClose;
    }, [onClose]);

    useIsomorphicLayoutEffect(() => {
        if (!open) {
            setContainer(null);
            return;
        }
        // 留在所属 dialog 的焦点范围内，绕开 Modal 的异形裁剪和 Drawer 的滚动正文。
        const dialog = triggerRef.current?.closest<HTMLElement>('dialog, [role="dialog"][aria-modal="true"]');
        setContainer(dialog ?? document.body);
    }, [open]);

    useIsomorphicLayoutEffect(() => {
        const trigger = triggerRef.current;
        const layer = layerRef.current;
        const panel = layer?.firstElementChild;
        if (!open || !container || !trigger || !layer || !(panel instanceof HTMLElement)) return;

        let rect = trigger.getBoundingClientRect();
        const update = () => {
            rect = trigger.getBoundingClientRect();
            positionPanel(rect, layer, panel, placement);
        };
        // 兄弟节点增高只会移动触发器，ResizeObserver 收不到这类变化。
        const track = () => {
            const next = trigger.getBoundingClientRect();
            if (
                rect.left !== next.left ||
                rect.top !== next.top ||
                rect.width !== next.width ||
                rect.height !== next.height
            ) {
                rect = next;
                positionPanel(rect, layer, panel, placement);
            }
            frame = requestAnimationFrame(track);
        };
        positionPanel(rect, layer, panel, placement);
        let frame = requestAnimationFrame(track);
        const onScroll = (event: Event) => {
            if (!(event.target instanceof Node) || !layer.contains(event.target)) update();
        };
        const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update);
        observer?.observe(panel);
        // 抽屉刚开始入场时触发器仍在屏外。只有曾经可见的触发器离开视口才表示需要关闭。
        let seen = false;
        const visibility =
            typeof IntersectionObserver === 'undefined'
                ? undefined
                : new IntersectionObserver((entries) => {
                      const entry = entries[entries.length - 1];
                      layer.style.visibility = entry.isIntersecting ? '' : 'hidden';
                      if (entry.isIntersecting) seen = true;
                      else if (seen) closeRef.current();
                  });
        visibility?.observe(trigger);
        const viewport = window.visualViewport;
        window.addEventListener('resize', update);
        window.addEventListener('scroll', onScroll, true);
        viewport?.addEventListener('resize', update);
        viewport?.addEventListener('scroll', update);
        const onMotionEnd = (event: Event) => {
            if (event.target instanceof Element && event.target.contains(trigger)) update();
        };
        container.addEventListener('transitionend', onMotionEnd);
        container.addEventListener('animationend', onMotionEnd);
        return () => {
            cancelAnimationFrame(frame);
            observer?.disconnect();
            visibility?.disconnect();
            window.removeEventListener('resize', update);
            window.removeEventListener('scroll', onScroll, true);
            viewport?.removeEventListener('resize', update);
            viewport?.removeEventListener('scroll', update);
            container.removeEventListener('transitionend', onMotionEnd);
            container.removeEventListener('animationend', onMotionEnd);
        };
    }, [open, container, placement]);

    useEffect(() => {
        const trigger = triggerRef.current;
        if (!open || !trigger) return;
        const outside = (event: MouseEvent) => {
            const target = event.target as Node;
            if (!trigger.contains(target) && !layerRef.current?.contains(target)) closeRef.current();
        };
        document.addEventListener('mousedown', outside);
        return () => document.removeEventListener('mousedown', outside);
    }, [open]);

    const onBlur = (event: FocusEvent<HTMLDivElement>) => {
        const next = event.relatedTarget;
        if (open && next instanceof Node && !event.currentTarget.contains(next) && !layerRef.current?.contains(next))
            onClose();
    };

    const renderPanel =
        open && container
            ? (panel: ReactElement) =>
                  createPortal(
                      <div
                          {...portalTheme}
                          ref={layerRef}
                          tabIndex={-1}
                          style={{ ...portalTheme.style, position: 'fixed', width: 'max-content', zIndex: 999 }}
                      >
                          {panel}
                      </div>,
                      container
                  )
            : undefined;

    return { triggerRef, layerRef, renderPanel, onBlur };
}
