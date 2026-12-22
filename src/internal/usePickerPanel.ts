import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useFloatingPanel } from './useFloatingPanel';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';

// 与 DatePicker、TimePicker 的 .panel 退场过渡保持一致。
const CLOSE_ANIMATION_MS = 200;

export function usePickerPanel(open: boolean, onClose: () => void) {
    const [visible, setVisible] = useState(false);
    const [closing, setClosing] = useState(false);
    const closePanel = useCallback(() => setClosing(true), []);
    const { triggerRef, layerRef, renderPanel, onBlur } = useFloatingPanel(open, closePanel);
    const hasPanel = Boolean(renderPanel);
    const onCloseRef = useRef(onClose);
    useIsomorphicLayoutEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useIsomorphicLayoutEffect(() => {
        if (!hasPanel) {
            setVisible(false);
            setClosing(false);
            return;
        }
        const frame = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(frame);
    }, [hasPanel]);

    useIsomorphicLayoutEffect(() => {
        // 退场的按钮仍在 Portal 内，若继续参与 Tab 顺序，表单末尾的选择器会把焦点困在面板里。
        layerRef.current?.toggleAttribute('inert', closing);
    }, [closing, layerRef]);

    useEffect(() => {
        if (!closing || !open) return;
        const timer = window.setTimeout(() => {
            setClosing(false);
            onCloseRef.current();
        }, CLOSE_ANIMATION_MS);
        return () => window.clearTimeout(timer);
    }, [closing, open]);

    // Portal 位于容器末尾，Tab 应按触发区、面板按钮、下一个字段的顺序移动。
    const onKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
        const trigger = triggerRef.current;
        const layer = layerRef.current;
        if (!trigger || !layer || event.key !== 'Tab' || closing) return;
        if (event.shiftKey && event.target === trigger) {
            // 弹窗在 document 的 keydown 阶段计算最后一个可聚焦元素，不能等 blur 再排除 Portal。
            layer.setAttribute('inert', '');
            closePanel();
            return;
        }
        const lastTrigger = trigger.querySelector('button') ?? trigger;
        const buttons = layer.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
        if (!buttons.length) return;
        if (!event.shiftKey && event.target === lastTrigger) {
            event.preventDefault();
            buttons[0].focus();
        } else if (event.shiftKey && event.target === buttons[0]) {
            event.preventDefault();
            lastTrigger.focus();
        } else if (!event.shiftKey && event.target === buttons[buttons.length - 1]) {
            lastTrigger.focus({ preventScroll: true });
            closePanel();
        }
    };

    return { triggerRef, renderPanel, visible, closing, closePanel, onBlur, onKeyDownCapture };
}
