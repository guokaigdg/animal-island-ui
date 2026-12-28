import React, { useId, useMemo, useRef, useState } from 'react';
import { PencilIcon, UndoIcon } from 'naive-icons';
import { Button } from '../Button';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';
import type { CandlePlot } from './geometry';
import { DrawingEditor, type Anchor, type TrendLine } from './DrawingEditor';
import type { ChartSeries } from './types';
import styles from './candle-drawing.module.less';

function position(anchor: Anchor, labels: readonly string[], plot: CandlePlot) {
    let index = anchor.index;
    if (labels[index] !== anchor.label) {
        // 实时行情移除最早一根 K 线时，按日期重定位；重复日期无法唯一定位时隐藏标注。
        index = labels.indexOf(anchor.label);
        if (index < 0 || labels.lastIndexOf(anchor.label) !== index) return undefined;
    }
    return {
        x: plot.left + ((index + 0.5) / plot.count) * (plot.right - plot.left),
        y: plot.bottom - ((anchor.price - plot.min) / (plot.max - plot.min)) * (plot.bottom - plot.top),
    };
}

interface CandleDrawingOptions {
    enabled: boolean;
    plot?: CandlePlot;
    series: readonly ChartSeries[];
    categories?: readonly string[];
    format?: (value: number) => string;
}

export function useCandleDrawing({ enabled, plot, series, categories, format = String }: CandleDrawingOptions) {
    const clipId = useId();
    const trigger = useRef<HTMLButtonElement | null>(null);
    const previousIdentity = useRef<string | null>(null);
    const [editing, setEditing] = useState(false);
    const [lines, setLines] = useState<readonly TrendLine[]>([]);
    const identity = useMemo(
        () => (enabled ? JSON.stringify(series.map((entry) => entry.name)) : null),
        [enabled, series]
    );
    const available = enabled && Boolean(plot);
    const active = available && editing;
    useIsomorphicLayoutEffect(() => {
        if (!available && editing) setEditing(false);
        if (identity === null) return;
        if (previousIdentity.current !== null && identity !== previousIdentity.current) {
            setEditing(false);
            setLines((current) => (current.length ? [] : current));
        }
        previousIdentity.current = identity;
    }, [available, editing, identity]);
    const count = enabled ? (plot?.count ?? 0) : 0;
    const labels = useMemo(
        () =>
            Array.from({ length: count }, (_, i) => {
                if (categories?.[i] !== undefined) return categories[i];
                for (const entry of series) {
                    const datum = entry.data[i];
                    if (datum && typeof datum === 'object' && datum.name !== undefined) return datum.name;
                }
                return String(i + 1);
            }),
        [count, categories, series]
    );
    const finish = (line?: TrendLine) => {
        if (line) setLines((current) => [...current, line]);
        setEditing(false);
        trigger.current?.focus({ preventScroll: true });
    };
    const visible =
        enabled && plot
            ? lines.flatMap((line) => {
                  const from = position(line[0], labels, plot);
                  const to = position(line[1], labels, plot);
                  return from && to ? [{ line, from, to }] : [];
              })
            : [];
    const controls = enabled && (
        <div className={styles.tools} role="group" aria-label="趋势线工具">
            <Button
                size="small"
                icon={<PencilIcon color="var(--animal-icon-color)" size={15} />}
                disabled={!available}
                onClick={(event) => {
                    trigger.current = event.currentTarget;
                    setEditing(!active);
                }}
            >
                {active ? '取消划线' : '绘制趋势线'}
            </Button>
            <Button
                type="text"
                size="small"
                icon={<UndoIcon color="var(--animal-icon-color)" size={15} />}
                disabled={active || lines.length === 0}
                onClick={() => setLines((current) => current.slice(0, -1))}
            >
                撤销趋势线
            </Button>
            {active && <span className={styles.hint}>依次点击起点和终点，或用方向键移动、回车确认。</span>}
        </div>
    );
    const overlay = enabled && plot && (active || visible.length > 0) && (
        <>
            <defs>
                <clipPath id={clipId}>
                    <rect x={plot.left} y={plot.top} width={plot.right - plot.left} height={plot.bottom - plot.top} />
                </clipPath>
            </defs>
            {/* 点击成交量区的 SVG 数据点可以抢走键盘焦点，即使它的 tabIndex 为 -1。 */}
            {active && (
                <rect
                    width="100%"
                    height="100%"
                    fill="transparent"
                    aria-hidden="true"
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={(event) => event.stopPropagation()}
                />
            )}
            <g clipPath={`url(#${clipId})`}>
                {visible.map(({ line, from, to }, i) => (
                    <line
                        key={i}
                        className={styles.line}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        role="img"
                        aria-label={`趋势线，${line[0].label} ${format(line[0].price)} 至 ${line[1].label} ${format(line[1].price)}`}
                    />
                ))}
                {active && (
                    <DrawingEditor
                        plot={plot}
                        project={(anchor) => position(anchor, labels, plot)}
                        labels={labels}
                        format={format}
                        onFinish={finish}
                    />
                )}
            </g>
        </>
    );
    return { active, controls, overlay, cancel: () => finish() };
}
