import { useEffect, useRef, useState, type FocusEvent, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';

type Placement = 'start' | 'center' | 'side';
const GAP = 6;

function positionPanel(trigger: HTMLElement, layer: HTMLElement, panel: HTMLElement, placement: Placement) {
    const rect = trigger.getBoundingClientRect();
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
    const triggerRef = useRef<HTMLDivElement>(null);
    const layerRef = useRef<HTMLDivElement>(null);
    const [container, setContainer] = useState<HTMLElement | null>(null);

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

        const update = () => positionPanel(trigger, layer, panel, placement);
        const onScroll = (event: Event) => {
            if (!(event.target instanceof Node) || !layer.contains(event.target)) update();
        };
        update();
        const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update);
        observer?.observe(trigger);
        observer?.observe(panel);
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
            observer?.disconnect();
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
            if (!trigger.contains(target) && !layerRef.current?.contains(target)) onClose();
        };
        const visibility =
            typeof IntersectionObserver === 'undefined'
                ? undefined
                : new IntersectionObserver(([entry]) => {
                      if (!entry.isIntersecting) onClose();
                  });
        visibility?.observe(trigger);
        document.addEventListener('mousedown', outside);
        return () => {
            visibility?.disconnect();
            document.removeEventListener('mousedown', outside);
        };
    }, [open, onClose]);

    const onBlur = (event: FocusEvent<HTMLDivElement>) => {
        const next = event.relatedTarget;
        if (open && next instanceof Node && !event.currentTarget.contains(next) && !layerRef.current?.contains(next))
            onClose();
    };

    const renderPanel =
        open && container
            ? (panel: ReactElement) =>
                  createPortal(
                      <div ref={layerRef} style={{ position: 'fixed', width: 'max-content', zIndex: 999 }}>
                          {panel}
                      </div>,
                      container
                  )
            : undefined;

    return { triggerRef, layerRef, renderPanel, onBlur };
}
