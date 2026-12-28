import { describe, it, expect, expectTypeOf, vi } from 'vitest';
import { isValidElement, type ReactNode } from 'react';
import { render, screen, within } from '@testing-library/react';
import { setup } from '@test/utils';
import { Chart } from './Chart';
import styles from './chart.module.less';
import { normalize, axisTicks, polar } from './geometry';
import { cartesianScene } from './Cartesian';
import { pieScene, radarScene, gaugeScene } from './Polar';
import { mapScene } from './Specialty';
import { nearestMark, relatedMarks } from './interaction';
import { CANDLE_FALLING, CANDLE_RISING } from './geometry';
import type { ChartDataEvent, ChartProps, ChartTooltipItem, ChartType } from './types';

/** 普通类型复用同一组数据，便于验证缺测不会改变原始下标。 */
const basicSeries = [{ name: '到访', data: [12, null, 25] }];

/** 收集坐标轴/维度名的横坐标、文本与锚点，按 11px 字号校验标签不越出画布。 */
function collectAxisLabels(node: ReactNode, labels: Array<{ x: number; text: string; anchor: string }> = []) {
    if (Array.isArray(node)) {
        node.forEach((child) => collectAxisLabels(child, labels));
        return labels;
    }
    if (!isValidElement(node)) return labels;
    const props = node.props as { x?: number; children?: ReactNode; textAnchor?: string };
    if (node.type === 'text' && typeof props.x === 'number') {
        labels.push({ x: props.x, text: String(props.children), anchor: props.textAnchor ?? 'start' });
    }
    collectAxisLabels(props.children, labels);
    return labels;
}

/** 按 11px 字号估算标签半宽；中文字符最宽，按全宽计算是保守上界。 */
function halfLabelWidth(text: string): number {
    return (Array.from(text).length * 11) / 2;
}

/** 按字号与锚点估算文字左右边界：start 向右展开，end 向左展开，middle 两侧展开。 */
function labelBounds(text: string, x: number, anchor: string, fontSize: number) {
    const width = Array.from(text).length * fontSize;
    if (anchor === 'end') return { left: x - width, right: x };
    if (anchor === 'middle') return { left: x - width / 2, right: x + width / 2 };
    return { left: x, right: x + width };
}

describe('Chart', () => {
    it('兼容省略颜色的旧版事件，点击回调和提示项仍提供颜色字符串', () => {
        type ClickEvent = Parameters<NonNullable<ChartProps['onDataClick']>>[0];
        expectTypeOf<Omit<ChartDataEvent, 'color'>>().toExtend<ChartDataEvent>();
        expectTypeOf<ChartDataEvent['color']>().toEqualTypeOf<string | undefined>();
        expectTypeOf<ClickEvent['color']>().toEqualTypeOf<string>();
        expectTypeOf<ChartTooltipItem['color']>().toEqualTypeOf<string>();
    });

    it('自定义提示和点击回调获得默认色值，锁定后跟随主题并保留调用方颜色', async () => {
        const user = setup();
        const clickedColors: string[] = [];
        const { container } = render(
            <Chart
                categories={['周一']}
                series={[
                    { name: '本周', data: [10] },
                    { name: '上周', data: [8], color: 'var(--brand)' },
                    { name: '上月', data: [{ value: 6, color: '#123456' }] },
                ]}
                tooltip={{ render: ({ items }) => items.map((item) => item.color).join('/') }}
                onDataClick={(event) => clickedColors.push(event.color)}
            />
        );
        await user.click(screen.getByRole('button', { name: '本周，周一，10' }));
        expect(clickedColors).toEqual(['#19b7a7']);
        expect(screen.getByRole('tooltip')).toHaveTextContent('#19b7a7/var(--brand)/#123456');
        const viewport = container.querySelector<HTMLElement>(`.${styles.viewport}`)!;
        viewport.style.setProperty('--animal-chart-series-1', '#abcdef');
        expect(await screen.findByText('#abcdef/var(--brand)/#123456')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: '本周，周一，10' }));
        await user.click(screen.getByRole('button', { name: '上周，周一，8' }));
        await user.click(screen.getByRole('button', { name: '上月，周一，6' }));
        expect(clickedColors).toEqual(['#19b7a7', '#abcdef', 'var(--brand)', '#123456']);
    });

    it('同分类提示聚合系列，锁定后悬浮其他点不改变读数，方向键解除锁定并切换', async () => {
        const user = setup();
        render(
            <Chart
                categories={['周一', '周二']}
                series={[
                    { name: '本周', data: [10, 20] },
                    { name: '上周', data: [8, 16] },
                ]}
            />
        );
        const monday = screen.getByRole('button', { name: '本周，周一，10' });
        const tuesday = screen.getByRole('button', { name: '本周，周二，20' });
        await user.click(monday);
        expect(screen.getByRole('tooltip')).toHaveTextContent('上周8');
        await user.hover(tuesday);
        expect(screen.getByRole('tooltip')).toHaveTextContent('周一');
        await user.keyboard('{ArrowRight}');
        expect(tuesday).toHaveFocus();
        expect(monday).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('tooltip')).toHaveTextContent('周二');
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('提示开关、比例口径及自定义内容保持一致，图例可全部恢复', async () => {
        const user = setup();
        const series = [
            {
                name: '区域',
                data: [
                    { name: '果园', value: 30 },
                    { name: '海岸', value: 70 },
                ],
            },
        ];
        const { rerender } = render(<Chart type="ring" series={series} />);
        await user.click(screen.getByRole('button', { name: '区域，果园，30' }));
        expect(screen.getByRole('tooltip')).toHaveTextContent('占比 30%');
        await user.click(screen.getByRole('button', { name: '海岸' }));
        await user.click(screen.getByRole('button', { name: '区域，果园，30' }));
        expect(screen.getByRole('tooltip')).toHaveTextContent('占比 100%');
        await user.click(screen.getByRole('button', { name: '果园' }));
        expect(screen.getByRole('status')).toHaveTextContent('所有图例已隐藏');
        await user.click(screen.getByRole('button', { name: '恢复全部图例' }));
        expect(screen.getByRole('button', { name: '海岸' })).toHaveAttribute('aria-pressed', 'true');
        rerender(
            <Chart
                type="ring"
                series={series}
                selectable={false}
                tooltip={{ render: ({ items }) => <span>自定义：{items[0].percentage}%</span> }}
            />
        );
        await user.hover(screen.getByRole('button', { name: '区域，海岸，70' }));
        expect(screen.getByRole('tooltip')).toHaveTextContent('自定义：70%');
        rerender(<Chart type="ring" series={series} tooltip={false} />);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('时序按真实时间聚合，分类空白命中使用分类中心且不越出绘图区', () => {
        const props: ChartProps = {
            type: 'time',
            series: [
                {
                    name: '甲',
                    data: [
                        { x: 1000, y: 10 },
                        { x: 2000, y: 20 },
                    ],
                },
                { name: '乙', data: [{ x: 2000, y: 30 }] },
            ],
        };
        const scene = cartesianScene({ props, points: normalize(props), width: 640, height: 300, format: String });
        expect(relatedMarks(scene.marks, scene.marks[0], true)).toHaveLength(1);
        expect(relatedMarks(scene.marks, scene.marks[1], true).map((mark) => mark.point.value)).toEqual([20, 30]);
        expect(nearestMark(scene, scene.marks[0].x, scene.plot!.top + 1, true)?.point.x).toBe(1000);
        expect(nearestMark(scene, 0, 0, true)).toBeUndefined();
    });

    it('雷达空白按角度命中维度，零值和首尾角度保留归属，单项提示与圆外保持边界', () => {
        // 首维度全为零且存在缺测；按端点角度推断会把中心零值错误归给另一维度。
        const props: ChartProps = {
            type: 'radar',
            categories: ['甲', '乙', '丙', '丁'],
            max: 100,
            series: [
                { name: '本期', data: [0, 60, null, 50] },
                { name: '上期', data: [0, 70, 40, 55] },
            ],
        };
        const scene = radarScene({ props, points: normalize(props), width: 640, height: 300, format: String });
        const { cx, cy, radius } = scene.polarPlot!;
        const beforeTop = polar(cx, cy, radius * 0.9, -0.05);
        const afterTop = polar(cx, cy, radius * 0.9, 0.05);
        expect(nearestMark(scene, ...beforeTop, true)?.point.dataIndex).toBe(0);
        expect(nearestMark(scene, ...afterTop, true)?.point.dataIndex).toBe(0);
        const right = polar(cx, cy, radius * 0.95, Math.PI / 2);
        const active = nearestMark(scene, ...right, true)!;
        expect(active.point.dataIndex).toBe(1);
        expect(relatedMarks(scene.marks, active, true).map((mark) => mark.point.value)).toEqual([60, 70]);
        expect(nearestMark(scene, cx, cy + radius * 0.9, true)?.point.seriesName).toBe('上期');
        expect(nearestMark(scene, ...beforeTop, false)).toBeUndefined();
        expect(nearestMark(scene, cx + radius + 1, cy, true)).toBeUndefined();
        expect(nearestMark(scene, cx + radius * 0.9, cy + radius * 0.9, true)).toBeUndefined();
    });

    it.each<ChartType>(['column', 'bar', 'line', 'area', 'mount', 'mix', 'pie', 'ring', 'rose', 'funnel', 'word'])(
        '%s 保留有效数据和原始回调下标',
        async (type) => {
            const user = setup();
            const onDataClick = vi.fn();
            render(<Chart type={type} title="到访统计" series={basicSeries} onDataClick={onDataClick} />);
            const plot = screen.getByRole('group', { name: '到访统计' });
            expect(within(plot).getAllByRole('button')).toHaveLength(2);
            await user.click(within(plot).getByRole('button', { name: '到访，3，25' }));
            expect(onDataClick).toHaveBeenCalledWith(expect.objectContaining({ type, dataIndex: 2, value: 25 }));
        }
    );

    it('图例全部隐藏后可恢复，数据明细仍保留', async () => {
        const user = setup();
        render(<Chart title="到访统计" series={basicSeries} />);
        const toggle = screen.getByRole('button', { name: '到访' });
        await user.click(toggle);
        expect(toggle).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('status')).toHaveTextContent('所有图例已隐藏');
        expect(screen.getByText('查看数据（2）')).toBeInTheDocument();
        await user.click(toggle);
        expect(toggle).toHaveAttribute('aria-pressed', 'true');
        expect(within(screen.getByRole('group', { name: '到访统计' })).getAllByRole('button')).toHaveLength(2);
    });

    it('键盘 Enter 和 Space 激活数据点，Escape 关闭提示', async () => {
        const user = setup();
        const onDataClick = vi.fn();
        render(<Chart series={[{ name: '目标', data: [42] }]} onDataClick={onDataClick} />);
        await user.tab();
        expect(screen.getByRole('button', { name: '目标，1，42' })).toHaveFocus();
        expect(screen.getByRole('tooltip')).toHaveTextContent('42');
        await user.keyboard('{Home}{End}');
        expect(screen.getByRole('tooltip')).toHaveTextContent('42');
        await user.keyboard('{Enter} ');
        expect(onDataClick).toHaveBeenCalledTimes(2);
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('加载态与自定义空态不残留数据图形', () => {
        const { rerender } = render(<Chart series={basicSeries} loading />);
        expect(screen.getByRole('figure')).toHaveAttribute('aria-busy', 'true');
        expect(screen.getByRole('status')).toHaveTextContent('正在整理数据');
        expect(screen.queryByRole('group')).not.toBeInTheDocument();
        rerender(<Chart series={[]} emptyText="尚无访客" />);
        expect(screen.getByRole('status')).toHaveTextContent('尚无访客');
        rerender(<Chart series={[]} emptyText={<section>自定义完整空态</section>} />);
        expect(screen.getByRole('status').querySelector('svg')).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('自定义完整空态');
    });

    it('过滤无效输入和非法权重，不将 null 当作零值', () => {
        expect(
            normalize({ series: [{ name: '测量', data: [null, NaN, Infinity, 0, -4] }] }).map((p) => p.value)
        ).toEqual([0, -4]);
        const props: ChartProps = {
            type: 'bubble',
            series: [{ name: '测量', data: [{ x: 1 }, { x: 1, y: 2, size: 0 }, { x: 3, y: 4, size: 9 }] }],
        };
        expect(normalize(props)).toHaveLength(1);
        expect(normalize(props)[0]).toMatchObject({ dataIndex: 2, x: 3, value: 4, size: 9 });
    });

    it('分类折线在缺测处断开，零值仍可访问', () => {
        const { container } = render(<Chart type="line" series={[{ name: '测量', data: [4, 6, null, 0, 8] }]} />);
        const linePaths = container.querySelectorAll('path[stroke-linecap="round"]');
        expect(linePaths).toHaveLength(2);
        expect(linePaths[0].getAttribute('d')).toMatch(/^M.+ L/);
        expect(screen.getByRole('button', { name: '测量，4，0' })).toBeInTheDocument();
    });

    it('折线、面积与时序图的每个数据点都带可见圆点，孤立单点不会消失', () => {
        /** 单点线段的路径只有起点 M，不产生笔画；可见性来自数据图形自带的圆点。 */
        const cases: Array<[ChartType, ChartProps['series']]> = [
            ['line', [{ name: '测量', data: [4, null, 6, null, 8] }]],
            ['area', [{ name: '测量', data: [5] }]],
            ['time', [{ name: '测量', data: [{ x: 1700000000000, y: 5 }] }]],
        ];
        cases.forEach(([type, series]) => {
            const { container } = render(<Chart type={type} series={series} />);
            const marks = Array.from(container.querySelectorAll('[data-chart-mark]'));
            const dots = marks.map((mark) => mark.querySelector('circle[r="4"]'));
            expect(marks.length, type).toBeGreaterThan(0);
            dots.forEach((dot) => {
                // 圆点存在、使用系列色实心填充，而不是透明的命中区域。
                expect(dot, type).not.toBeNull();
                expect(dot!.getAttribute('fill'), type).toBe('var(--animal-chart-series-1)');
            });
        });
    });

    it('堆叠柱的正负值分别从零开始累计', () => {
        const { container } = render(
            <Chart
                stacked
                min={-20}
                max={20}
                series={[
                    { name: '甲', data: [10, -5] },
                    { name: '乙', data: [5, -10] },
                ]}
            />
        );
        const bars = Array.from(container.querySelectorAll('svg [role="button"] rect'));
        const heights = bars.map((bar) => Number(bar.getAttribute('height')));
        expect(heights[0]).toBeCloseTo(heights[2] * 2);
        expect(heights[3]).toBeCloseTo(heights[1] * 2);
        expect(Number(bars[2].getAttribute('y')) + heights[2]).toBeCloseTo(Number(bars[0].getAttribute('y')));
        expect(Number(bars[1].getAttribute('y')) + heights[1]).toBeCloseTo(Number(bars[3].getAttribute('y')));
    });

    it('数值坐标保留真实间隔，气泡面积与权重成正比', () => {
        const { container, rerender } = render(
            <Chart
                type="bubble"
                series={[
                    {
                        name: '活动',
                        data: [
                            { x: 0, y: 5, size: 1 },
                            { x: 10, y: 6, size: 4 },
                        ],
                    },
                ]}
            />
        );
        const circles = container.querySelectorAll('svg [role="button"] circle');
        expect(Number(circles[1].getAttribute('r')) / Number(circles[0].getAttribute('r'))).toBeCloseTo(2);
        rerender(
            <Chart
                type="time"
                series={[
                    {
                        name: '到访',
                        data: [
                            { x: 1000, y: 2 },
                            { x: 2000, y: 3 },
                            { x: 5000, y: 4 },
                        ],
                    },
                ]}
            />
        );
        const xs = Array.from(container.querySelectorAll('svg [role="button"] circle')).map((circle) =>
            Number(circle.getAttribute('cx'))
        );
        expect((xs[2] - xs[1]) / (xs[1] - xs[0])).toBeCloseTo(3);
    });

    it('散点提示保留横纵坐标和自定义格式', async () => {
        const user = setup();
        render(
            <Chart
                type="scatter"
                xFormatter={(v) => `${v}天`}
                valueFormatter={(v) => `${v}人`}
                series={[{ name: '访客', data: [{ x: 3, y: 8 }] }]}
            />
        );
        await user.click(screen.getByRole('button', { name: '访客，1，3天 · 8人' }));
        expect(screen.getByRole('tooltip')).toHaveTextContent('3天 · 8人');
    });

    it('单项环形仍有内环，零值饼图显示空态', () => {
        const { container, rerender } = render(<Chart type="ring" series={[{ name: '人数', data: [12] }]} />);
        const path = container.querySelector('svg [role="button"] path')!.getAttribute('d')!;
        // SVG 整圆首尾重合，需要外环与内环各两段圆弧。
        expect(path.match(/ A/g)).toHaveLength(4);
        expect(screen.getByText('合计')).toBeInTheDocument();
        rerender(<Chart type="pie" series={[{ name: '人数', data: [0, -4] }]} />);
        expect(screen.getByRole('status')).toHaveTextContent('暂无数据');
    });

    it('雷达缺测系列不补成零值多边形', () => {
        const { container } = render(
            <Chart type="radar" categories={['甲', '乙', '丙']} series={[{ name: '本期', data: [30, null, 60] }]} />
        );
        expect(container.querySelectorAll('polygon[stroke-width="2.5"]')).toHaveLength(0);
        expect(within(screen.getByRole('group', { name: '统计图表' })).getAllByRole('button')).toHaveLength(2);
    });

    it.each<ChartType>(['arcbar', 'gauge'])('%s 限制图形范围但提示仍保留实际值', async (type) => {
        const user = setup();
        render(<Chart type={type} series={[{ name: '目标', data: [150] }]} max={100} />);
        await user.click(screen.getByRole('button', { name: '目标，1，150' }));
        expect(screen.getByRole('tooltip')).toHaveTextContent('150');
    });

    it('多个圆弧独立更新，跨过零进度与反向变化时保留轨迹、焦点和锁定读数', async () => {
        const user = setup();
        const arcbar = (first: number) => (
            <Chart
                type="arcbar"
                min={20}
                max={100}
                series={[
                    { name: '北区', data: [first] },
                    { name: '南区', data: [60] },
                ]}
            />
        );
        const { container, rerender } = render(arcbar(0));
        const [north, south] = container.querySelectorAll<SVGPathElement>(`.${styles.arcbarProgress}`);
        const shape = north.getAttribute('d');
        expect(north).toHaveAttribute('pathLength', '1');
        expect(north).toHaveAttribute('stroke-dasharray', '1 2');
        expect(north).toHaveAttribute('stroke-dashoffset', '1');
        expect(north).toHaveAttribute('visibility', 'hidden');
        expect(south).toHaveAttribute('visibility', 'visible');
        expect(south).toHaveAttribute('stroke-dashoffset', '0.5');
        const mark = screen.getByRole('button', { name: '北区，1，0' });
        await user.tab();
        expect(mark).toHaveFocus();
        await user.keyboard('{Enter}');
        rerender(arcbar(140));
        expect(north).toHaveAttribute('stroke-dashoffset', '0');
        expect(north).toHaveAttribute('visibility', 'visible');
        expect(mark).toHaveAccessibleName('北区，1，140');
        expect(screen.getByRole('tooltip')).toHaveTextContent('140');
        rerender(arcbar(40));
        expect(north).toHaveAttribute('stroke-dashoffset', '0.75');
        rerender(arcbar(20));
        expect(north).toBeInTheDocument();
        expect(north).toHaveAttribute('d', shape);
        expect(north).toHaveAttribute('stroke-dashoffset', '1');
        expect(north).toHaveAttribute('visibility', 'hidden');
        expect(south).toBeInTheDocument();
        expect(south).toHaveAttribute('stroke-dashoffset', '0.5');
        expect(mark).toHaveFocus();
    });

    it('圆弧动画使用独立时长，支持关闭、全局禁用及无效时长回退', () => {
        const chart = (props: Partial<ChartProps> = {}) => (
            <Chart type="arcbar" series={[{ name: '水位', data: [60] }]} {...props} />
        );
        const { rerender } = render(chart());
        const duration = () => screen.getByRole('figure').style.getPropertyValue('--arcbar-duration');
        expect(duration()).toBe('350ms');
        rerender(chart({ arcbarAnimation: { duration: 750 } }));
        expect(duration()).toBe('750ms');
        rerender(chart({ gaugeNeedleAnimation: false }));
        expect(duration()).toBe('350ms');
        rerender(chart({ arcbarAnimation: false }));
        expect(duration()).toBe('0ms');
        rerender(chart({ arcbarAnimation: { duration: 0 } }));
        expect(duration()).toBe('0ms');
        rerender(chart({ animated: false, arcbarAnimation: { duration: 750 } }));
        expect(duration()).toBe('0ms');
        for (const invalid of [-1, NaN, Infinity]) {
            rerender(chart({ arcbarAnimation: { duration: invalid } }));
            expect(duration()).toBe('350ms');
        }
        rerender(chart({ type: 'gauge', arcbarAnimation: false }));
        expect(duration()).toBe('');
        expect(screen.getByRole('figure').style.getPropertyValue('--gauge-needle-duration')).toBe('350ms');
    });

    it('仪表盘跨越量程时复用指针，反向更新后锁定提示读取最新数值', async () => {
        const user = setup();
        const gauge = (value: number) => <Chart type="gauge" series={[{ name: '转速', data: [value] }]} />;
        const { container, rerender } = render(gauge(-10));
        // 从低于下限跳到高于上限会新增进度弧；重建指针节点会让浏览器跳过旋转过渡。
        const needle = container.querySelector<SVGLineElement>(`.${styles.gaugeNeedle}`)!;
        expect(needle.style.getPropertyValue('--gauge-needle-angle')).toBe(`${-Math.PI * 0.75}rad`);
        expect(needle.style.transformOrigin).toBe(`${needle.getAttribute('x1')}px ${needle.getAttribute('y1')}px`);
        await user.click(screen.getByRole('button', { name: '转速，1，-10' }));
        rerender(gauge(125));
        expect(needle).toBeInTheDocument();
        expect(needle.style.getPropertyValue('--gauge-needle-angle')).toBe(`${Math.PI * 0.75}rad`);
        expect(screen.getByRole('tooltip')).toHaveTextContent('125');
        rerender(gauge(50));
        expect(needle.style.getPropertyValue('--gauge-needle-angle')).toBe('0rad');
        expect(screen.getByRole('tooltip')).toHaveTextContent('50');
    });

    it.each([
        [-25, 75, -Math.PI * 0.375, 0.75],
        [-80, -20, Math.PI * 0.75, 0],
        [10, 30, -Math.PI * 0.75, 1],
    ])('仪表盘指针与弧线从数值零同步起步，量程 %s 至 %s', (min, max, startAngle, startOffset) => {
        const { container } = render(
            <Chart type="gauge" min={min} max={max} series={[{ name: '温度', data: [(min + max) / 2] }]} />
        );
        const needle = container.querySelector<SVGLineElement>(`.${styles.gaugeNeedle}`)!;
        const progress = container.querySelector<SVGPathElement>(`.${styles.gaugeProgress}`)!;
        expect(Number(progress.style.getPropertyValue('--arc-start-offset') || '1')).toBe(startOffset);
        expect(progress).toHaveAttribute('stroke-dashoffset', '0.5');
        const start = needle.style.getPropertyValue('--gauge-needle-start-angle');
        expect(start).toMatch(/rad$/);
        expect(Number.parseFloat(start)).toBeCloseTo(startAngle);
        expect(needle.style.getPropertyValue('--gauge-needle-angle')).toBe('0rad');
    });

    it('仪表盘支持调整或关闭指针动画，仅在仪表盘上应用时长配置', () => {
        const props: ChartProps = { type: 'gauge', series: [{ name: '转速', data: [50] }] };
        const { container, rerender } = render(<Chart {...props} />);
        const duration = () => screen.getByRole('figure').style.getPropertyValue('--gauge-needle-duration');
        expect(duration()).toBe('350ms');
        rerender(<Chart {...props} gaugeNeedleAnimation={{ duration: 1200 }} />);
        expect(duration()).toBe('1200ms');
        rerender(<Chart {...props} gaugeNeedleAnimation={{ duration: 0 }} />);
        expect(duration()).toBe('0ms');
        rerender(<Chart {...props} gaugeNeedleAnimation={false} />);
        expect(duration()).toBe('0ms');
        rerender(<Chart {...props} animated={false} gaugeNeedleAnimation={{ duration: 900 }} />);
        expect(duration()).toBe('0ms');
        for (const invalid of [-1, NaN, Infinity]) {
            rerender(<Chart {...props} gaugeNeedleAnimation={{ duration: invalid }} />);
            expect(duration()).toBe('350ms');
        }
        rerender(<Chart {...props} type="arcbar" gaugeNeedleAnimation={{ duration: 1200 }} />);
        expect(duration()).toBe('');
        expect(container.querySelector(`.${styles.gaugeNeedle}`)).toBeNull();
    });

    it('K 线提示包含四个值，非法价格区间不绘制', async () => {
        const user = setup();
        render(
            <Chart
                type="candle"
                series={[
                    {
                        name: '集市',
                        data: [
                            { open: 4, close: 6, low: 3, high: 8 },
                            { open: 10, close: 6, low: 3, high: 8 },
                        ],
                    },
                ]}
            />
        );
        const marks = within(screen.getByRole('group', { name: '统计图表' })).getAllByRole('button');
        expect(marks).toHaveLength(1);
        await user.click(marks[0]);
        expect(screen.getByRole('tooltip')).toHaveTextContent('开 4 / 收 6 / 低 3 / 高 8');
    });

    it('地图按区域名关联，不按输入顺序配对', async () => {
        const user = setup();
        const onDataClick = vi.fn();
        render(
            <Chart
                type="map"
                onDataClick={onDataClick}
                series={[
                    {
                        name: '人数',
                        data: [
                            { name: '乙', value: 8 },
                            { name: '甲', value: 4 },
                        ],
                    },
                ]}
                regions={[
                    {
                        name: '甲',
                        polygons: [
                            [
                                [0, 0],
                                [1, 0],
                                [1, 1],
                            ],
                        ],
                    },
                    {
                        name: '乙',
                        polygons: [
                            [
                                [1, 0],
                                [2, 0],
                                [2, 1],
                            ],
                        ],
                    },
                ]}
            />
        );
        await user.click(screen.getByRole('button', { name: '人数，甲，4' }));
        expect(onDataClick).toHaveBeenCalledWith(expect.objectContaining({ name: '甲', dataIndex: 1, value: 4 }));
    });

    it('画布跟随窄容器宽度，不再按最小画布宽度撑出横向滚动', () => {
        // jsdom 没有布局宽度，mock 240px 复现此前按 280px 绘制、需要横向滚动的窄容器。
        const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
        Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
            configurable: true,
            get: () => 240,
        });
        try {
            const { container } = render(<Chart categories={['周一']} series={[{ name: '到访', data: [12] }]} />);
            const svg = container.querySelector('svg');
            expect(svg).toHaveAttribute('width', '240');
            expect(svg).toHaveAttribute('viewBox', '0 0 240 300');
        } finally {
            if (original) Object.defineProperty(HTMLElement.prototype, 'clientWidth', original);
            else Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
        }
    });

    it('极窄画布保留正绘图区与雷达半径，分类顺序和维度名都不越界', () => {
        const lineProps: ChartProps = {
            type: 'line',
            categories: ['甲', '乙', '丙'],
            series: [{ name: '到访', data: [1, 2, 3] }],
        };
        const lineScene = cartesianScene({
            props: lineProps,
            points: normalize(lineProps),
            width: 60,
            height: 240,
            format: String,
        });
        expect(lineScene.plot!.right).toBeGreaterThan(lineScene.plot!.left);
        const xs = [0, 1, 2].map((index) => lineScene.marks.find((mark) => mark.point.dataIndex === index)!.x);
        expect(xs[0]).toBeLessThan(xs[1]);
        expect(xs[1]).toBeLessThan(xs[2]);

        const radarProps: ChartProps = {
            type: 'radar',
            categories: ['东侧果园与花田', '西侧海岸与礁石', '北侧营地与松林', '南侧花田与集市'],
            series: [{ name: '到访', data: [1, 2, 3, 4] }],
        };
        // 180px 覆盖已报告的裁切场景，100px 校验维度名按可用宽度截断，40px 校验放不下时隐藏标签。
        for (const width of [180, 100, 40]) {
            const radarSceneResult = radarScene({
                props: radarProps,
                points: normalize(radarProps),
                width,
                height: 240,
                format: String,
            });
            expect(radarSceneResult.polarPlot!.radius).toBeGreaterThan(0);
            const labels = collectAxisLabels(radarSceneResult.background);
            if (width === 40) expect(labels).toHaveLength(0);
            for (const { x, text } of labels) {
                expect(x - halfLabelWidth(text)).toBeGreaterThanOrEqual(0);
                expect(x + halfLabelWidth(text)).toBeLessThanOrEqual(width);
            }
        }
    });

    it('横向柱状图分类名按可用左边距截断，不再越出画布', () => {
        const barProps: ChartProps = {
            type: 'bar',
            categories: ['周一早市人数', '周二早市人数', '周三早市人数', '周四早市人数'],
            series: [{ name: '到访', data: [1, 2, 3, 4] }],
        };
        // 分类名右对齐画在 left-12：11px 字号下，含省略号的整段文字必须落在 x 左侧。
        for (const width of [280, 240, 200, 150, 120]) {
            const scene = cartesianScene({
                props: barProps,
                points: normalize(barProps),
                width,
                height: 240,
                format: String,
            });
            const labels = collectAxisLabels(scene.background).filter((label) => label.anchor === 'end');
            expect(labels.length).toBeGreaterThan(0);
            for (const { x, text } of labels) {
                expect(2 * halfLabelWidth(text)).toBeLessThanOrEqual(x);
            }
        }
        // 画布连一个字加省略号都放不下时，分类名不再渲染，避免生成被裁掉的空文字。
        const tinyScene = cartesianScene({
            props: barProps,
            points: normalize(barProps),
            width: 60,
            height: 240,
            format: String,
        });
        expect(collectAxisLabels(tinyScene.background).some((label) => label.anchor === 'end')).toBe(false);
    });

    it('窄容器下地图保持东西顺序，不再左右镜像', () => {
        const mapProps: ChartProps = {
            type: 'map',
            showLabels: true,
            categories: ['东部', '西部'],
            series: [{ name: '人数', data: [4, 6] }],
            regions: [
                {
                    name: '东部',
                    polygons: [
                        [
                            [0, 0],
                            [1, 0],
                            [1, 1],
                        ],
                    ],
                },
                {
                    name: '西部',
                    polygons: [
                        [
                            [1, 0],
                            [2, 0],
                            [2, 1],
                        ],
                    ],
                },
            ],
        };
        // 48px 是旧实现里固定留白宽度的临界点：更窄时缩放系数变负，地区会左右颠倒。
        for (const width of [280, 120, 60, 48, 40]) {
            const scene = mapScene({
                props: mapProps,
                points: normalize(mapProps),
                width,
                height: 240,
                format: String,
            });
            const labels = scene.marks.flatMap((mark) => collectAxisLabels(mark.node));
            const east = labels.find((label) => label.text === '东部');
            const west = labels.find((label) => label.text === '西部');
            expect(east).toBeDefined();
            expect(west).toBeDefined();
            expect(east!.x).toBeLessThan(west!.x);
        }
    });

    it('窄容器下饼图标签按可用宽度截断，不再越出画布', () => {
        const pieProps: ChartProps = {
            type: 'pie',
            showLabels: true,
            categories: ['广告渠道转化率', '自然流量占比'],
            series: [{ name: '来源', data: [50, 50] }],
        };
        // 标签画在外圈之外 15px，按 12px 字号估算左右边界，整段文字必须落在画布内。
        for (const width of [640, 400, 280, 200, 160, 140, 120]) {
            const scene = pieScene({
                props: pieProps,
                points: normalize(pieProps),
                width,
                height: 240,
                format: String,
            });
            const labels = scene.marks.flatMap((mark) => collectAxisLabels(mark.node));
            for (const { x, text, anchor } of labels) {
                const { left, right } = labelBounds(text, x, anchor, 12);
                expect(left).toBeGreaterThanOrEqual(0);
                expect(right).toBeLessThanOrEqual(width);
            }
        }
        // 画布连一个字符加省略号都放不下时，标签整体隐藏而不是被裁掉。
        const tinyScene = pieScene({
            props: pieProps,
            points: normalize(pieProps),
            width: 100,
            height: 240,
            format: String,
        });
        expect(tinyScene.marks.flatMap((mark) => collectAxisLabels(mark.node))).toHaveLength(0);
    });

    it('窄容器下纵轴刻度不越出画布左边', () => {
        const columnProps: ChartProps = {
            type: 'column',
            categories: ['一', '二', '三'],
            series: [{ name: '到访', data: [10, 20, 30] }],
        };
        // 纵轴刻度右对齐画在 left-10：11px 字号下，含省略号的整段文字必须落在 x 左侧。
        for (const width of [280, 200, 160, 145, 120, 100, 80]) {
            const scene = cartesianScene({
                props: columnProps,
                points: normalize(columnProps),
                width,
                height: 240,
                format: String,
            });
            const ticks = collectAxisLabels(scene.background).filter((label) => label.anchor === 'end');
            for (const { x, text } of ticks) {
                expect(x - 2 * halfLabelWidth(text)).toBeGreaterThanOrEqual(0);
            }
        }
    });

    it('自动刻度易读，同时尊重显式范围', () => {
        expect(axisTicks([32, 79])).toEqual([0, 20, 40, 60, 80]);
        expect(axisTicks([-12, 26])[0]).toBeLessThanOrEqual(-12);
        expect(axisTicks([32, 79], 10, 70)).toEqual([10, 25, 40, 55, 70]);
        // 只给一边：显式的一端保持原值，自动的一端仍取易读步长，不出现 1.75 一类刻度。
        expect(axisTicks([3, 7], 0)).toEqual([0, 2, 4, 6, 8]);
        expect(axisTicks([12.345, 48.2], 10)).toEqual([10, 20, 30, 40, 50]);
        expect(axisTicks([3, 7], undefined, 100)).toEqual([0, 25, 50, 75, 100]);
        // 显式边界不在步长网格上时保留为端点刻度，范围与调用方指定的一致。
        expect(axisTicks([23, 48], 5)).toEqual([5, 20, 40, 60]);
        expect(axisTicks([3, 7], undefined, 90)).toEqual([0, 25, 50, 75, 90]);
    });

    it('K 线默认红涨绿跌且图例同色，显式系列色覆盖涨跌配色', () => {
        // 第二根是合法的下跌 K 线：开盘与收盘都必须落在最低与最高之间。
        const data = [
            { open: 4, close: 6, low: 3, high: 8 },
            { open: 10, close: 6, low: 3, high: 12 },
        ];
        const paint = (container: HTMLElement) => ({
            bodies: Array.from(container.querySelectorAll('[data-chart-mark] rect'), (rect) =>
                rect.getAttribute('fill')
            ),
            wicks: Array.from(container.querySelectorAll('[data-chart-mark] line'), (line) =>
                line.getAttribute('stroke')
            ),
        });
        const preset = render(<Chart type="candle" series={[{ name: '集市', data }]} />);
        expect(paint(preset.container)).toEqual({
            bodies: [CANDLE_RISING, CANDLE_FALLING],
            wicks: [CANDLE_RISING, CANDLE_FALLING],
        });
        expect(preset.container.querySelector('[aria-label="图例"] button [aria-hidden="true"]')).toHaveStyle({
            background: CANDLE_RISING,
        });
        preset.unmount();
        const custom = render(<Chart type="candle" series={[{ name: '集市', data, color: '#123456' }]} />);
        expect(paint(custom.container)).toEqual({ bodies: ['#123456', '#123456'], wicks: ['#123456', '#123456'] });
        expect(custom.container.querySelector('[aria-label="图例"] button [aria-hidden="true"]')).toHaveStyle({
            background: '#123456',
        });
    });

    it('仪表盘在极窄画布下指针仍指向正确方向', () => {
        const gaugeProps: ChartProps = { type: 'gauge', series: [{ name: '转速', data: [50] }] };
        /** 深度优先收集指定标签的 SVG 元素属性。 */
        const collect = (node: ReactNode, tag: string, found: Array<Record<string, number>> = []) => {
            if (Array.isArray(node)) node.forEach((child) => collect(child, tag, found));
            else if (isValidElement(node)) {
                if (node.type === tag) found.push(node.props as Record<string, number>);
                collect((node.props as { children?: ReactNode }).children, tag, found);
            }
            return found;
        };
        // 读数 50/100 位于量程正中，指针必须竖直向上；半径被压到下限时长度不能变成负数。
        for (const width of [640, 120, 60]) {
            const scene = gaugeScene({
                props: gaugeProps,
                points: normalize(gaugeProps),
                width,
                height: 180,
                format: String,
            });
            const [needle] = collect(scene.marks[0].node, 'line');
            const [pivot] = collect(scene.marks[0].node, 'circle');
            expect(needle.x1, `width=${width}`).toBe(pivot.cx);
            expect(needle.x2, `width=${width}`).toBe(pivot.cx);
            expect(needle.y1, `width=${width}`).toBe(pivot.cy);
            expect(needle.y2, `width=${width}`).toBeLessThan(pivot.cy);
        }
    });
});
