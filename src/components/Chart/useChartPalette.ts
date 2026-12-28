import { useState, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';
import { chartPalette } from '../../theme/chartPalette';

// SVG 可以直接使用 CSS 变量，回调里的颜色还可能被传给 Canvas 或颜色解析器。
export function readChartPalette(node: HTMLElement | null) {
    const css = node && getComputedStyle(node);
    return new Map(
        Object.entries(chartPalette).map(([key, fallback]) => [
            `var(${key})`,
            css?.getPropertyValue(key).trim() || fallback,
        ])
    );
}

export function useChartPalette(viewport: RefObject<HTMLElement | null>, enabled: boolean) {
    const [palette, setPalette] = useState<Map<string, string> | null>(null);
    useIsomorphicLayoutEffect(() => {
        const node = viewport.current;
        if (!enabled || !node) {
            setPalette(null);
            return;
        }
        const update = () => {
            const next = readChartPalette(node);
            setPalette((prev) => (prev && [...next].every(([k, v]) => prev.get(k) === v) ? prev : next));
        };
        update();
        // 锁定的自定义提示也要响应纯 CSS 主题切换，且不在每次指针移动时读取样式。
        const observer = new MutationObserver(update);
        for (let el: HTMLElement | null = node; el; el = el.parentElement) {
            observer.observe(el, { attributeFilter: ['data-animal-theme', 'class', 'style'] });
        }
        const media = window.matchMedia?.('(prefers-color-scheme: dark)');
        media?.addEventListener?.('change', update);
        return () => {
            observer.disconnect();
            media?.removeEventListener?.('change', update);
        };
    }, [enabled, viewport]);
    return palette;
}
