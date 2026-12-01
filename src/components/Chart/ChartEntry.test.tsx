import { StrictMode } from 'react';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setup } from '@test/utils';
import { Chart } from './Chart';
import cartesian from './cartesian-entry.module.less';
import styles from './chart.module.less';
import polar from './polar-entry.module.less';
import specialty from './specialty-entry.module.less';
import type { ChartProps, ChartType } from './types';

const series = [
    {
        name: '到访',
        data: [
            { name: '果园', x: 1, y: 12 },
            { name: '海岸', x: 2, y: 24 },
            { name: '广场', x: 3, y: 36 },
        ],
    },
];
const candleSeries = [{ name: '集市', data: [{ open: 12, close: 14, low: 10, high: 16, volume: 80 }] }];
const regions: ChartProps['regions'] = [
    {
        name: '果园',
        polygons: [
            [
                [0, 0],
                [1, 0],
                [0, 1],
            ],
        ],
    },
];

const wipe = 'g[clip-path] [role="button"]';
const sector = `mask circle.${polar.sweep}`;
const shapes: Record<ChartType, string> = {
    column: `rect.${cartesian.vertical}`,
    bar: `rect.${cartesian.horizontal}`,
    line: wipe,
    area: wipe,
    mount: `path.${cartesian.vertical}`,
    mix: wipe,
    scatter: `circle.${cartesian.point}`,
    bubble: `circle.${cartesian.point}`,
    pie: sector,
    ring: sector,
    rose: sector,
    radar: `polygon.${polar.radar}`,
    arcbar: `path.${styles.arcbarProgress}`,
    gauge: `line.${styles.gaugeNeedle}`,
    funnel: `.${specialty.funnelStage} > path`,
    word: `text.${specialty.word}`,
    candle: wipe,
    map: `.${specialty.region} > path`,
    time: wipe,
};

function mockIntersection() {
    const targets = new Map<Element, (visible: boolean) => void>();
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            target?: Element;
            constructor(
                private callback: (entries: Pick<IntersectionObserverEntry, 'isIntersecting' | 'target'>[]) => void
            ) {}
            observe(target: Element) {
                this.target = target;
                targets.set(target, (isIntersecting) => this.callback([{ target, isIntersecting }]));
            }
            disconnect() {
                if (this.target) targets.delete(this.target);
            }
        }
    );
    return (visible: boolean) => act(() => Array.from(targets.values()).forEach((notify) => notify(visible)));
}

const plot = () => screen.getByRole('group', { name: '统计图表' });
const frame = () =>
    act(() => {
        vi.advanceTimersToNextFrame();
    });
const advance = (ms: number) =>
    act(() => {
        vi.advanceTimersByTime(ms);
    });

describe('Chart 初始化动画', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it.each(Object.keys(shapes) as ChartType[])('%s 为数据图形保留初始帧，再进入动画并结束', (type) => {
        render(<Chart type={type} series={type === 'candle' ? candleSeries : series} regions={regions} />);
        const svg = plot();
        expect(svg).toHaveAttribute('data-entry', 'pending');
        expect(svg.style.getPropertyValue('--chart-entry-duration')).toBe('800ms');
        expect(svg.querySelector(shapes[type])).toBeInTheDocument();
        expect(within(svg).getAllByRole('button').length).toBeGreaterThan(0);
        frame();
        expect(svg).toHaveAttribute('data-entry', 'pending');
        frame();
        expect(svg).toHaveAttribute('data-entry', 'running');
        advance(799);
        expect(svg).toHaveAttribute('data-entry', 'running');
        advance(1);
        expect(svg).toHaveAttribute('data-entry', 'done');
    });

    it('视口外等待异步数据首次可见，重复滚动、更新尺寸及数据都保持完成状态', () => {
        const intersect = mockIntersection();
        const chart = (props: Partial<ChartProps>) => (
            <StrictMode>
                <Chart series={series} {...props} />
            </StrictMode>
        );
        const { container, rerender } = render(chart({ loading: true }));
        expect(container.querySelector('[data-entry]')).toBeNull();
        rerender(chart({ series: [] }));
        expect(container.querySelector('[data-entry]')).toBeNull();
        rerender(chart({}));
        intersect(false);
        advance(1000);
        expect(plot()).toHaveAttribute('data-entry', 'pending');
        intersect(true);
        frame();
        frame();
        expect(plot()).toHaveAttribute('data-entry', 'running');
        advance(1000);
        intersect(false);
        intersect(true);
        rerender(chart({ series: [{ name: '到访', data: [42] }] }));
        const svg = plot();
        Object.defineProperty(svg.parentElement!, 'clientWidth', { configurable: true, value: 472 });
        act(() => {
            window.dispatchEvent(new Event('resize'));
        });
        expect(svg).toHaveAttribute('width', '472');
        expect(svg).toHaveAttribute('data-entry', 'done');
        expect(within(svg).getByRole('button', { name: '到访，1，42' })).toBeInTheDocument();
    });

    it('换图类型和重新挂载各自触发一次入场', () => {
        const { rerender } = render(<Chart type="column" series={series} />);
        frame();
        frame();
        advance(1000);
        rerender(<Chart type="bar" series={series} />);
        expect(plot()).toHaveAttribute('data-entry', 'pending');
        frame();
        frame();
        expect(plot()).toHaveAttribute('data-entry', 'running');
        rerender(<Chart key="new" type="bar" series={series} />);
        expect(plot()).toHaveAttribute('data-entry', 'pending');
    });

    it('同页多张图的裁剪和扇区遮罩分别引用本图定义', () => {
        const { container } = render(
            <>
                <Chart type="line" series={series} />
                <Chart type="area" series={series} />
                <Chart type="pie" series={series} />
                <Chart type="ring" series={series} />
            </>
        );
        const definitions = container.querySelectorAll('svg defs [id]');
        expect(new Set(Array.from(definitions, (element) => element.id)).size).toBe(4);
        for (const definition of definitions) {
            const svg = definition.closest('svg')!;
            if (definition.localName === 'mask') {
                const target = svg.querySelector<SVGGElement>(`.${polar.sector}`)!;
                expect(target.style.getPropertyValue('--chart-sector-mask')).toContain(`#${definition.id}`);
            } else {
                expect(svg.querySelector('g[clip-path]')).toHaveAttribute('clip-path', `url(#${definition.id})`);
            }
        }
    });

    it.each<Partial<ChartProps>>([
        { type: 'column', animated: false, entryDuration: 1800 },
        { type: 'line', entryDuration: 0 },
        { type: 'gauge', gaugeNeedleAnimation: false, entryDuration: 1800 },
        { type: 'arcbar', arcbarAnimation: false, entryDuration: 1800 },
        { type: 'gauge', gaugeNeedleAnimation: { duration: 0 } },
        { type: 'arcbar', arcbarAnimation: { duration: 0 } },
    ])('关闭动画后 $type 首帧直接呈现最终图形', (props) => {
        render(<Chart series={series} {...props} />);
        expect(plot()).toHaveAttribute('data-entry', 'done');
        frame();
        frame();
        expect(plot()).toHaveAttribute('data-entry', 'done');
    });

    it('系统偏好减少动态效果时直接呈现最终图形', () => {
        vi.stubGlobal('matchMedia', (query: string) => ({
            matches: query === '(prefers-reduced-motion: reduce)',
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        }));
        render(<Chart series={series} entryDuration={1800} />);
        expect(plot()).toHaveAttribute('data-entry', 'done');
    });

    it('入场中切换减少动态效果会马上结束并清理定时器', () => {
        const preference = Object.assign(new EventTarget(), { matches: false });
        vi.stubGlobal('matchMedia', () => preference);
        render(<Chart series={series} />);
        frame();
        frame();
        expect(plot()).toHaveAttribute('data-entry', 'running');
        act(() => {
            preference.matches = true;
            preference.dispatchEvent(new Event('change'));
        });
        expect(plot()).toHaveAttribute('data-entry', 'done');
        expect(vi.getTimerCount()).toBe(0);
    });

    it('首帧与下一帧之间卸载时取消剩余的绘制任务', () => {
        const { unmount } = render(<Chart series={series} />);
        frame();
        expect(plot()).toHaveAttribute('data-entry', 'pending');
        unmount();
        expect(vi.getTimerCount()).toBe(0);
    });

    it.each(['gauge', 'arcbar'] as const)('%s 按独立时长结束入场', (type) => {
        const animation = { duration: 1200 };
        render(<Chart type={type} series={series} gaugeNeedleAnimation={animation} arcbarAnimation={animation} />);
        frame();
        frame();
        advance(1199);
        expect(plot()).toHaveAttribute('data-entry', 'running');
        advance(1);
        expect(plot()).toHaveAttribute('data-entry', 'done');
    });

    it.each(['gauge', 'arcbar'] as const)('%s 入场中仅在读数改变时切换到更新动画', (type) => {
        const chart = (value: number) => {
            const values = type === 'arcbar' ? [40, value] : [value];
            const readings = values.map((reading, index) => ({ name: `水位站${index + 1}`, data: [reading] }));
            return <Chart type={type} series={readings} entryDuration={1800} />;
        };
        const { rerender } = render(chart(25));
        frame();
        frame();
        advance(400);
        rerender(chart(25));
        expect(plot()).toHaveAttribute('data-entry', 'running');
        rerender(chart(78));
        expect(plot()).toHaveAttribute('data-entry', 'done');
        expect(within(plot()).getByText('78')).toBeInTheDocument();
    });

    it('折线图使用传入的入场时长，无效值回退到默认时长', () => {
        const chart = (entryDuration: number) => <Chart type="line" series={series} entryDuration={entryDuration} />;
        const { rerender } = render(chart(1500));
        frame();
        frame();
        advance(1499);
        expect(plot()).toHaveAttribute('data-entry', 'running');
        advance(1);
        expect(plot()).toHaveAttribute('data-entry', 'done');
        for (const invalid of [-1, NaN, Infinity]) {
            rerender(chart(invalid));
            expect(plot().style.getPropertyValue('--chart-entry-duration')).toBe('800ms');
        }
    });

    it.each([
        ['gauge', 'gaugeNeedleAnimation', '--gauge-needle-duration'],
        ['arcbar', 'arcbarAnimation', '--arcbar-duration'],
    ] as const)('%s 的入场时长独立于后续读数的过渡时长', (type, option, updateDuration) => {
        const chart = (entryDuration: number) => (
            <Chart
                key={entryDuration}
                type={type}
                series={series}
                entryDuration={entryDuration}
                {...{ [option]: { duration: 500 } }}
            />
        );
        const { rerender } = render(chart(1200));
        expect(plot().style.getPropertyValue('--chart-entry-duration')).toBe('1200ms');
        expect(screen.getByRole('figure').style.getPropertyValue(updateDuration)).toBe('500ms');
        frame();
        frame();
        advance(1199);
        expect(plot()).toHaveAttribute('data-entry', 'running');
        advance(1);
        expect(plot()).toHaveAttribute('data-entry', 'done');
        rerender(chart(0));
        expect(plot()).toHaveAttribute('data-entry', 'done');
        expect(screen.getByRole('figure').style.getPropertyValue(updateDuration)).toBe('500ms');
        rerender(chart(-1));
        expect(plot().style.getPropertyValue('--chart-entry-duration')).toBe('500ms');
    });

    it('入场时可聚焦并锁定原始数据，悬浮及恢复图例不会重播', async () => {
        vi.useRealTimers();
        mockIntersection();
        const onDataClick = vi.fn();
        render(<Chart series={series} onDataClick={onDataClick} />);
        const user = setup();
        expect(plot()).toHaveAttribute('data-entry', 'pending');
        await user.tab();
        expect(plot()).toHaveAttribute('data-entry', 'done');
        const mark = screen.getByRole('button', { name: '到访，海岸，24' });
        await user.hover(mark);
        await user.click(mark);
        expect(onDataClick).toHaveBeenCalledWith(
            expect.objectContaining({ datum: series[0].data[1], dataIndex: 1, value: 24 })
        );
        expect(mark).toHaveAttribute('aria-pressed', 'true');
        expect(plot()).toHaveAttribute('data-entry', 'done');
        await user.click(screen.getByRole('button', { name: '到访' }));
        await user.click(screen.getByRole('button', { name: '恢复全部图例' }));
        expect(plot()).toHaveAttribute('data-entry', 'done');
    });
});
