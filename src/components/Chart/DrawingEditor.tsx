import React, { useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';
import type { CandlePlot } from './geometry';
import styles from './candle-drawing.module.less';

export type Anchor = { index: number; label: string; price: number };
export type TrendLine = readonly [Anchor, Anchor];

interface DrawingEditorProps {
    plot: CandlePlot;
    project: (anchor: Anchor) => { x: number; y: number } | undefined;
    labels: readonly string[];
    format: (value: number) => string;
    onFinish: (line?: TrendLine) => void;
}

export const DrawingEditor: React.FC<DrawingEditorProps> = ({ plot, project, labels, format, onFinish }) => {
    const surface = useRef<SVGRectElement>(null);
    const [start, setStart] = useState<Anchor>();
    const [cursor, setCursor] = useState({ index: Math.floor(plot.count / 2), price: (plot.max + plot.min) / 2 });
    const anchorAt = (index: number, price: number): Anchor => {
        const slot = Math.max(0, Math.min(plot.count - 1, index));
        return { index: slot, label: labels[slot], price: Math.max(plot.min, Math.min(plot.max, price)) };
    };
    const cursorAnchor = anchorAt(cursor.index, cursor.price);
    const cursorPoint = project(cursorAnchor)!;
    const startPoint = start && project(start);
    const pick = (anchor: Anchor) => {
        setCursor(anchor);
        if (!start || !startPoint) setStart(anchor);
        else if (startPoint.x !== project(anchor)!.x || anchor.price !== start.price) onFinish([start, anchor]);
    };
    const pointerAnchor = (event: React.MouseEvent<SVGRectElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return undefined;
        return anchorAt(
            Math.floor(((event.clientX - rect.left) / rect.width) * plot.count),
            plot.max - ((event.clientY - rect.top) / rect.height) * (plot.max - plot.min)
        );
    };
    useIsomorphicLayoutEffect(() => {
        surface.current?.focus({ preventScroll: true });
    }, []);

    return (
        <>
            {startPoint && (
                <g className={styles.preview} aria-hidden="true">
                    <line x1={startPoint.x} y1={startPoint.y} x2={cursorPoint.x} y2={cursorPoint.y} />
                    <circle cx={startPoint.x} cy={startPoint.y} r={3.5} />
                </g>
            )}
            <circle className={styles.cursor} cx={cursorPoint.x} cy={cursorPoint.y} r={4} aria-hidden="true" />
            <rect
                ref={surface}
                className={styles.surface}
                x={plot.left}
                y={plot.top}
                width={plot.right - plot.left}
                height={plot.bottom - plot.top}
                role="button"
                tabIndex={0}
                aria-label={`选择${startPoint ? '终点' : '起点'}，${cursorAnchor.label}，价格 ${format(cursorAnchor.price)}。方向键移动，回车确认，Esc 取消`}
                onPointerMove={(event) => {
                    const anchor = pointerAnchor(event);
                    if (anchor) setCursor(anchor);
                }}
                onClick={(event) => {
                    event.stopPropagation();
                    const anchor = pointerAnchor(event);
                    if (event.button === 0 && anchor) pick(anchor);
                }}
                onKeyDown={(event) => {
                    const { index, price } = cursorAnchor;
                    const step = (plot.max - plot.min) / 100;
                    switch (event.key) {
                        case 'ArrowLeft':
                            setCursor(anchorAt(index - 1, price));
                            break;
                        case 'ArrowRight':
                            setCursor(anchorAt(index + 1, price));
                            break;
                        case 'ArrowUp':
                            setCursor(anchorAt(index, price + step));
                            break;
                        case 'ArrowDown':
                            setCursor(anchorAt(index, price - step));
                            break;
                        case 'Enter':
                        case ' ':
                            pick(cursorAnchor);
                            break;
                        case 'Escape':
                            onFinish();
                            break;
                        default:
                            return;
                    }
                    event.preventDefault();
                    event.stopPropagation();
                }}
            />
        </>
    );
};
DrawingEditor.displayName = 'DrawingEditor';
