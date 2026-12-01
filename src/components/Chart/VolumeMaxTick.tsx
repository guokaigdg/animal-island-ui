import React, { useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';

interface VolumeMaxTickProps {
    x: number;
    y: number;
    label: string;
}

export const VolumeMaxTick: React.FC<VolumeMaxTickProps> = ({ x, y, label }) => {
    const ref = useRef<SVGTextElement>(null);
    useIsomorphicLayoutEffect(() => {
        const element = ref.current;
        if (!element) return;
        const measure = () => {
            const box = element.getBBox?.();
            if (box && box.width > 0 && box.x >= 0) {
                element.removeAttribute('visibility');
            } else {
                element.setAttribute('visibility', 'hidden');
            }
        };
        measure();
        // 隐藏刻度仍参与布局，字体加载或主题变更后即可重新测量。
        const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
        observer?.observe(element);
        return () => observer?.disconnect();
    }, [label, x]);

    return (
        <text ref={ref} x={x} y={y} textAnchor="end" visibility="hidden">
            {label}
        </text>
    );
};

VolumeMaxTick.displayName = 'VolumeMaxTick';
