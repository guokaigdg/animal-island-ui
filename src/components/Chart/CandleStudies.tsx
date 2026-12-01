import React from 'react';
import { formatChartVolume, isChartVolume, linePath, type DataPoint } from './geometry';

export const CANDLE_MA_COLOR = '#97703e';

export interface VolumePane {
    priceBottom: number;
    top: number;
    bottom: number;
    max?: number;
}

export function volumePane(points: DataPoint[], top: number, bottom: number): VolumePane {
    const priceBottom = bottom - Math.max(46, Math.min(96, Math.round((bottom - top) * 0.27)));
    let max: number | undefined;
    for (const point of points) {
        const volume = point.candle?.volume;
        if (isChartVolume(volume)) max = Math.max(max ?? 0, volume);
    }
    return { priceBottom, top: priceBottom + 22, bottom, max };
}

export function volumeAxes(pane: VolumePane, left: number, right: number, showAxes: boolean) {
    return (
        <g key="volume-pane" className="chart-grid">
            <text x={left} y={pane.top - 6}>
                {pane.max === undefined ? '暂无成交量' : '成交量'}
            </text>
            {showAxes && (
                <>
                    <line x1={left} x2={right} y1={pane.bottom} y2={pane.bottom} />
                    {pane.max !== undefined && left >= 42 && (
                        <>
                            {pane.max > 0 && (
                                <text x={left - 10} y={pane.top + 4} textAnchor="end">
                                    {formatChartVolume(pane.max)}
                                </text>
                            )}
                            <text x={left - 10} y={pane.bottom + 4} textAnchor="end">
                                0
                            </text>
                        </>
                    )}
                </>
            )}
        </g>
    );
}

export function volumeBar(pane: VolumePane, volume: number | undefined, x: number, width: number, color: string) {
    if (!isChartVolume(volume)) return null;
    const left = x - width / 2;
    if (volume === 0) {
        return (
            <line
                data-candle-volume={volume}
                x1={left}
                x2={left + width}
                y1={pane.bottom}
                y2={pane.bottom}
                stroke={color}
            />
        );
    }
    const height = (volume / pane.max!) * (pane.bottom - pane.top);
    return (
        <rect
            data-candle-volume={volume}
            x={left}
            y={pane.bottom - height}
            width={width}
            height={height}
            fill={color}
            fillOpacity={0.7}
        />
    );
}

export function movingAverageLine(
    data: DataPoint[],
    xAt: (point: DataPoint) => number,
    yAt: (value: number) => number
) {
    const runs: [number, number][][] = [];
    let previous = -2;
    for (const point of data) {
        if (point.candleAverage === undefined) continue;
        if (point.dataIndex !== previous + 1) runs.push([]);
        runs[runs.length - 1].push([xAt(point), yAt(point.candleAverage)]);
        previous = point.dataIndex;
    }
    return runs.map((run, i) =>
        run.length === 1 ? (
            <circle key={i} data-candle-ma="" cx={run[0][0]} cy={run[0][1]} r={2.5} fill={CANDLE_MA_COLOR} />
        ) : (
            <path
                key={i}
                data-candle-ma=""
                d={linePath(run)}
                fill="none"
                stroke={CANDLE_MA_COLOR}
                strokeWidth={2}
                strokeLinejoin="round"
            />
        )
    );
}
