import React, { useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';

type Phase = 'idle' | 'pending' | 'running' | 'done';
interface ChartCanvasProps extends React.SVGProps<SVGSVGElement> {
    ready: boolean;
    duration: number;
    indicatorReading?: string;
}

export const ChartCanvas: React.FC<ChartCanvasProps> = ({
    ready,
    duration,
    indicatorReading,
    children,
    ...svgProps
}) => {
    const ref = useRef<SVGSVGElement>(null);
    const [phase, setPhase] = useState<Phase>('idle');
    const previousReading = useRef(indicatorReading);

    useIsomorphicLayoutEffect(() => {
        // 长入场尚未结束就收到新读数时，下一次 CSS 过渡应采用读数更新时长。
        if (phase === 'running' && previousReading.current !== indicatorReading) setPhase('done');
        previousReading.current = indicatorReading;
    }, [phase, indicatorReading]);

    useIsomorphicLayoutEffect(() => {
        if (!ready || phase === 'done') return;
        const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        const finish = () => setPhase('done');
        if (!duration || preference?.matches) {
            finish();
            return;
        }
        if (phase === 'idle') {
            setPhase('pending');
            return;
        }

        let frame: number | undefined;
        let timer: number | undefined;
        let observer: IntersectionObserver | undefined;
        const onPreference = () => {
            if (preference?.matches) finish();
        };
        preference?.addEventListener?.('change', onPreference);
        if (phase === 'running') {
            timer = window.setTimeout(finish, duration);
        } else {
            // 首次 RAF 仍可能早于起始样式的首帧绘制，合并两种状态后浏览器就不会产生过渡。
            const begin = () => {
                if (frame !== undefined) return;
                observer?.disconnect();
                frame = requestAnimationFrame(() => {
                    frame = requestAnimationFrame(() => setPhase('running'));
                });
            };
            if (typeof IntersectionObserver === 'undefined') begin();
            else {
                observer = new IntersectionObserver((entries) => {
                    if (entries.some((entry) => entry.isIntersecting)) begin();
                });
                observer.observe(ref.current!);
            }
        }

        return () => {
            observer?.disconnect();
            if (frame !== undefined) cancelAnimationFrame(frame);
            if (timer !== undefined) window.clearTimeout(timer);
            preference?.removeEventListener?.('change', onPreference);
        };
    }, [ready, phase, duration]);

    const finishOnInteraction = () => {
        if (phase === 'pending' || phase === 'running') setPhase('done');
    };
    return (
        <svg
            {...svgProps}
            ref={ref}
            data-entry={ready && phase !== 'idle' ? phase : undefined}
            style={{ ...svgProps.style, '--chart-entry-duration': `${duration}ms` } as React.CSSProperties}
            onFocusCapture={finishOnInteraction}
            onPointerDownCapture={finishOnInteraction}
        >
            {children}
        </svg>
    );
};
ChartCanvas.displayName = 'ChartCanvas';
