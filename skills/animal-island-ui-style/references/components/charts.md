# Chart

Import `Chart` and its types from `animal-island-ui`; import `animal-island-ui/style` once.
19 chart types share legends, tooltips, keyboard access and an expandable data table.
This is an independent React API; uCharts configurations are not accepted.

# Demo labels and type selection

The demo's bottom **图表统计** category has a single **Chart 图表** entry; one page hosts a sticky switcher with **全部** plus the 19 types, and only the selected demo is mounted — **全部** keeps the original overview. Use the lowercase `ChartType` values from [data declarations](chart-data.md) in code. Display labels `Mountain`, `Mixed`, `WordCloud`, `Candlestick` and `TimeSeries` map to `mount`, `mix`, `word`, `candle` and `time`; `ArcBar` maps to `arcbar`. These labels do not introduce exported components or API aliases.

For example, **Mountain 山峰图** uses `<Chart type="mount" smooth series={series} />` for rounded peaks. The full label mapping and demo routes are in [Chart navigation](https://github.com/guokaigdg/animal-island-ui/blob/main/docs/design-system/demo-site.md#chart-navigation).

# Public declarations

Props copied verbatim from source. See [data declarations](chart-data.md) for input types and [interaction declarations](chart-interaction.md) for tooltip options.

```ts
import type React from 'react';
import type { ChartType, ChartSeries, ChartMapRegion, ChartDataEvent, ChartTooltipOptions, ChartCandleFeature, ChartCandleFeatures } from 'animal-island-ui';

export interface ChartGaugeNeedleAnimationOptions {
    /** 指针更新时长（毫秒），默认 350；显式设置时也作为未指定 entryDuration 的入场时长 */
    duration?: number;
}

export interface ChartArcbarAnimationOptions {
    /** 进度更新时长（毫秒），默认 350；显式设置时也作为未指定 entryDuration 的入场时长 */
    duration?: number;
}

/** 海岛风统计图，共用图例、数据提示、键盘访问与空态。 */
export interface ChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
    /** 图表类型，默认 column */
    type?: ChartType;
    /** 数据系列；饼/环/玫瑰/漏斗/词云/地图读取首个系列 */
    series: readonly ChartSeries[];
    /** 分类标签；缺省时采用点名称或从 1 开始的序号 */
    categories?: readonly string[];
    /** 标题 */
    title?: React.ReactNode;
    /** 辅助说明 */
    description?: React.ReactNode;
    /** 绘图区高度，默认 300，最小 180px */
    height?: number;
    /** 配色组；系列色与单点色优先于此值 */
    colors?: readonly string[];
    /** 显示可点击图例，默认 true */
    legend?: boolean;
    /** 数据提示开关或配置，默认 true；触摸或键盘聚焦也可查看 */
    tooltip?: boolean | ChartTooltipOptions;
    /** 高亮当前数据或图例并淡化其他图形，默认 true */
    highlight?: boolean;
    /** 点击/Enter/Space 锁定读数，再次激活或 Escape 解除，默认 true */
    selectable?: boolean;
    /** 柱状/条状图采用正负分开的堆叠，默认 false */
    stacked?: boolean;
    /** 折线/面积/混合/时序图使用平滑曲线，山峰图使用圆润峰顶，默认 false */
    smooth?: boolean;
    /** 显示坐标轴与网格，默认 true */
    showAxes?: boolean;
    /** 显示扇区、漏斗或数据点标签，默认 false */
    showLabels?: boolean;
    /** 受控 K 线工具，可独立选择；advanced 开启全部工具 */
    candleFeatures?: ChartCandleFeatures;
    /** K 线初始工具，默认空数组 */
    defaultCandleFeatures?: ChartCandleFeatures;
    /** 用户切换工具后请求的功能列表 */
    onCandleFeaturesChange?: (features: ChartCandleFeature[]) => void;
    /** 数值轴/雷达/仪表盘最小值；圆弧与仪表盘默认 0 */
    min?: number;
    /** 数值轴/雷达/仪表盘最大值；圆弧与仪表盘默认 100 */
    max?: number;
    /** 数值格式化，供刻度、数据提示、数值中心使用 */
    valueFormatter?: (value: number) => string;
    /** 数值横轴格式化；时序图默认显示本地 HH:mm */
    xFormatter?: (value: number) => string;
    /** 地图轮廓，仅 map 使用；不内置或请求地理数据 */
    regions?: readonly ChartMapRegion[];
    /** 加载状态，默认 false */
    loading?: boolean;
    /** 空态内容 */
    emptyText?: React.ReactNode;
    /** arcbar 从空轨道过渡到当前进度，默认 true */
    arcbarAnimation?: boolean | ChartArcbarAnimationOptions;
    /** gauge 指针首次从零刻度转到目标，之后随读数平滑转动，默认 true */
    gaugeNeedleAnimation?: boolean | ChartGaugeNeedleAnimationOptions;
    /** 全部图表首次进入视口时播放绘制动画，并控制圆弧与指针过渡；默认 true，遵循减少动态效果设置 */
    animated?: boolean;
    /** 首次绘制的时长（毫秒），默认 800；0 跳过入场动画，优先于指针和圆弧的时长配置 */
    entryDuration?: number;
    /** 数据点击/Enter/Space 回调 */
    onDataClick?: (event: ChartDataEvent & { color: string }) => void;
}
```

# Usage

```tsx
<Chart
    type="column"
    title="Weekly visits"
    categories={['Mon', 'Tue', 'Wed']}
    series={[{ name: 'Visitors', data: [32, 46, 38] }]}
    colors={['#19b7a7']}
    onDataClick={(point) => console.log(point.name, point.value)}
/>
```

- `column`/`bar`: `stacked` separates positive and negative sums. `line`/`area` preserve category gaps; `smooth` also works for `mix`/`time`.
- `mount`: the default keeps pointed peaks. Set `smooth` for rounded peaks with horizontal tangents at the summit and base; peak height still represents the same value, including negative values.
- `mix`: series `type` selects column/line/area on the same axis. `scatter`/`bubble`: pass `{ x, y, size? }`; `time`: x is a millisecond timestamp, y is required.
- `pie`/`ring`/`rose`/`funnel`/`word`/`map` read the first series; use `{ name, value }`. Proportion charts omit negative values. Zero values never create positive sector areas.
- `radar`: at least three categories with a comparable common scale. `arcbar`/`gauge`: first valid point per series; gauge uses only the first visible series; default range 0–100.
- `candle`: supply `{ open, close, low, high, volume? }` per period. Open and close must lie inside the low–high range. Use finite, nonnegative volume in consistent units across series. Omit it for a missing reading.
- Value axes include zero and pick readable steps. Set both `min` and `max` to divide that range evenly, or only one to pin that end while the other stays on readable steps.
- `map`: provide planar `regions`; names match point names. No bundled map boundaries, projection or remote requests. Nested outlines use evenodd fill.
- Use unique series names and replace array references when data changes. `null`, non-finite values and incomplete coordinates are missing data, not zeros.
- Legend hover/focus highlights the matching series or item; click toggles visibility. Tab enters the plot, arrows/Home/End browse marks; Enter/Space locks or unlocks a reading and calls onDataClick; Escape dismisses it. A restore-all action remains available when legends are hidden. The data table retains hidden points and omitted words.
- Height is plot height; the canvas follows the measured container width, so narrow layouts never introduce horizontal scrolling. Narrow canvases shrink margins, radii and label budgets instead of overflowing: pie/ring/rose labels and axis ticks are truncated to the available width and dropped when even one character plus the ellipsis does not fit, and map outlines keep their original orientation. `loading` and empty/hidden states are built in. String emptyText uses NoData; a React element is rendered as the complete custom empty content.
- Intended for dashboard-sized datasets; preprocess large datasets. No zoom/pan, arbitrary secondary value axes or automatic data aggregation. Shared tooltips compare existing points without aggregating their values.

# Entry animation

All 19 chart types animate by default. Entry plays once the plot is in view and has drawable data. Hovering, scrolling back, resizing and updating a series keep the plot in its current state. Entry takes 800 ms by default. Set `entryDuration={1200}` for a 1.2-second reveal, or `entryDuration={0}` to skip entry. Use `animated={false}` to disable both entry and reading transitions. The system’s reduced-motion preference also disables entry and reading transitions.

# Gauge and arc progress

Use `gaugeNeedleAnimation` to configure the gauge needle and `arcbarAnimation` to configure the progress arcs. On first display, the gauge needle and its colored arc animate from numeric zero clamped to the configured scale, and each `arcbar` series fills from 0% of its track. Later readings move each indicator from its displayed position, including when a value reverses during a transition.

Both options default to `true`. Reading updates take 350 ms by default. A finite, nonnegative `duration` overrides both entry and update timing. Set `entryDuration` to override only entry. A zero duration skips the corresponding transition. Setting the indicator animation prop to `false` disables both entry and updates.

```tsx
<Chart type="gauge" series={[{ name: 'Humidity', data: [humidity] }]} gaugeNeedleAnimation={{ duration: 200 }} />
<Chart type="arcbar" series={[{ name: 'Uploads', data: [percentComplete] }]} arcbarAnimation={{ duration: 200 }} />
```

# Candlestick tools

The toolbar starts with all three tools off. Use `defaultCandleFeatures="advanced"` for the complete preset or `defaultCandleFeatures={['volume']}` to start with the volume pane alone. MA5 uses five consecutive closes from one series. Enabling drawing makes the trendline tool available. Activate it to place two endpoints in the price pane.

To keep the selection in application state, pass `candleFeatures` and handle `onCandleFeaturesChange`. The callback receives the next list of enabled features, including when the user switches the whole preset.

```tsx
import { useState } from 'react';
import { Chart, type ChartCandleFeature, type ChartSeries } from 'animal-island-ui';

function MarketChart({ series }: { series: ChartSeries[] }) {
    const [features, setFeatures] = useState<ChartCandleFeature[]>(['volume']);
    return <Chart type="candle" series={series} candleFeatures={features} onCandleFeaturesChange={setFeatures} />;
}
```

Canonical visual specifications: [Chart design system](https://github.com/guokaigdg/animal-island-ui/blob/main/docs/design-system/components/charts.md).
