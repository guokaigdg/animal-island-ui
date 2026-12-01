import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { setup } from '@test/utils';
import { Chart } from './Chart';
import type { ChartCandle, ChartCandleFeature, ChartSeries } from './types';

function candle(close: number, volume?: number): ChartCandle {
    return { open: close, close, low: close, high: close, volume };
}

const series = [{ name: '果价', data: [10, 15, 13, 8, 17, 19].map((price, i) => candle(price, 100 * (i + 1))) }];
const featureNames = ['成交量', 'MA5 均线', '划线'];

describe('Chart K 线工具', () => {
    it('基础模式可以单独开启成交量，再一键开启或关闭整组工具', async () => {
        const user = setup();
        const changed = vi.fn();
        const { container } = render(<Chart type="candle" series={series} onCandleFeaturesChange={changed} />);
        const advanced = screen.getByRole('switch', { name: '高级模式' });
        const features = featureNames.map((name) => screen.getByRole('button', { name }));
        expect(advanced).not.toBeChecked();
        features.forEach((button) => expect(button).toHaveAttribute('aria-pressed', 'false'));
        expect(container.querySelector('[data-candle-volume]')).toBeNull();
        await user.click(features[0]);
        expect(advanced).not.toBeChecked();
        expect(changed).toHaveBeenLastCalledWith(['volume']);
        expect(container.querySelector('[data-candle-volume]')).toBeInTheDocument();
        expect(container.querySelector('[data-candle-ma]')).toBeNull();
        await user.click(advanced);
        expect(advanced).toBeChecked();
        features.forEach((button) => expect(button).toHaveAttribute('aria-pressed', 'true'));
        expect(container.querySelector('[data-candle-ma]')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: '绘制趋势线' })).toBeInTheDocument();
        await user.click(advanced);
        expect(changed).toHaveBeenLastCalledWith([]);
        expect(advanced).not.toBeChecked();
        expect(container.querySelector('[data-candle-volume], [data-candle-ma]')).toBeNull();
        expect(screen.queryByRole('button', { name: '绘制趋势线' })).toBeNull();
    });

    it('回调修改成交量配置时不会影响非受控状态', async () => {
        const user = setup();
        const consumeFeatures = vi.fn((features: ChartCandleFeature[]) => features.splice(0));
        const { container } = render(<Chart type="candle" series={series} onCandleFeaturesChange={consumeFeatures} />);
        const volume = screen.getByRole('button', { name: '成交量' });
        await user.click(volume);
        expect(consumeFeatures).toHaveReturnedWith(['volume']);
        expect(volume).toHaveAttribute('aria-pressed', 'true');
        expect(container.querySelector('[data-candle-volume]')).toBeInTheDocument();
    });

    it('受控配置以外部值为准，其他类型忽略 K 线配置', async () => {
        const user = setup();
        const changed = vi.fn();
        const { container, rerender } = render(
            <Chart type="candle" series={series} candleFeatures={[]} onCandleFeaturesChange={changed} />
        );
        const volume = screen.getByRole('button', { name: '成交量' });
        await user.click(volume);
        expect(changed).toHaveBeenLastCalledWith(['volume']);
        expect(volume).toHaveAttribute('aria-pressed', 'false');
        rerender(<Chart type="candle" series={series} candleFeatures={['volume']} onCandleFeaturesChange={changed} />);
        expect(volume).toHaveAttribute('aria-pressed', 'true');
        rerender(<Chart type="line" series={[{ name: '果价', data: [10, 15] }]} candleFeatures="advanced" />);
        expect(screen.queryByRole('switch', { name: '高级模式' })).toBeNull();
        expect(container.querySelector('[data-candle-volume], [data-candle-ma]')).toBeNull();
    });

    it('成交量柱与蜡烛对齐，放大成交量不改变价格刻度，零值和缺测分别处理', async () => {
        const user = setup();
        const volumes = [4, 8, 0, undefined, -1, Infinity, NaN];
        const makeSeries = (factor: number): ChartSeries[] => [
            {
                name: '果价',
                data: volumes.map((v, i) => ({
                    ...candle(20 + i, v === undefined ? undefined : v * factor),
                    open: i === 1 ? 22 : 20,
                    high: 30 + i,
                    low: 10,
                })),
            },
        ];
        const { container, rerender } = render(
            <Chart type="candle" series={makeSeries(1)} defaultCandleFeatures={['volume']} />
        );
        const marks = container.querySelectorAll('[data-chart-mark]');
        expect(marks).toHaveLength(volumes.length);
        const bars = container.querySelectorAll('rect[data-candle-volume]');
        expect(bars).toHaveLength(2);
        expect(container.querySelectorAll('[data-candle-volume]')).toHaveLength(3);
        expect(marks[2].querySelector('[data-candle-volume]')).toBeInTheDocument();
        const wicks = Array.from(marks, (mark) => mark.querySelector('line:not([data-candle-volume])')!);
        const prices = wicks.map((wick) => wick.getAttribute('y1'));
        bars.forEach((bar, i) => {
            expect(Number(bar.getAttribute('x')) + Number(bar.getAttribute('width')) / 2).toBeCloseTo(
                Number(wicks[i].getAttribute('x1'))
            );
            expect(bar.getAttribute('fill')).toBe(wicks[i].getAttribute('stroke'));
            expect(Number(bar.getAttribute('y'))).toBeGreaterThan(Number(wicks[i].getAttribute('y2')));
        });
        expect(Number(bars[1].getAttribute('height')) / Number(bars[0].getAttribute('height'))).toBeCloseTo(2);
        await user.click(bars[1]);
        expect(screen.getByRole('tooltip')).toHaveTextContent(/成交量\s*8/);
        rerender(<Chart type="candle" series={makeSeries(1000000)} defaultCandleFeatures={['volume']} />);
        const updatedWicks = container.querySelectorAll('[data-chart-mark] line:not([data-candle-volume])');
        expect(Array.from(updatedWicks, (wick) => wick.getAttribute('y1'))).toEqual(prices);
        await user.click(screen.getByText(/查看数据/));
        const rows = within(screen.getByRole('table')).getAllByRole('row');
        expect(within(rows[2]).getAllByRole('cell').at(-1)).toHaveTextContent('8000000');
        expect(within(rows[3]).getAllByRole('cell').at(-1)).toHaveTextContent(/^0$/);
        expect(within(rows[4]).getAllByRole('cell').at(-1)).toHaveTextContent('—');
    });

    it('MA5 取当前系列连续五个收盘价的均值，缺测后重新累计', () => {
        const data = [10, 20, 30, 40, 50, null, 30, 40, 50, 60, 70].map((v) => (v === null ? null : candle(v)));
        const { container } = render(
            <Chart
                type="candle"
                series={[
                    { name: '果价', data },
                    { name: '茶价', data: [candle(12), candle(18)] },
                ]}
                defaultCandleFeatures={['movingAverage']}
            />
        );
        const wicks = container.querySelectorAll('[data-chart-mark] line');
        const averages = container.querySelectorAll('circle[data-candle-ma]');
        expect(averages).toHaveLength(2);
        expect(container.querySelector('path[data-candle-ma]')).toBeNull();
        averages.forEach((average, i) => {
            expect(Number(average.getAttribute('cx'))).toBeCloseTo(Number(wicks[i * 5 + 4].getAttribute('x1')));
            expect(Number(average.getAttribute('cy'))).toBeCloseTo(Number(wicks[i * 5 + 2].getAttribute('y1')));
        });
    });

    it('键盘可取消、完成、撤销划线，收起成交量后端点仍随价格轴定位', async () => {
        const user = setup();
        const onDataClick = vi.fn();
        render(<Chart type="candle" series={series} defaultCandleFeatures="advanced" onDataClick={onDataClick} />);
        const draw = screen.getByRole('button', { name: '绘制趋势线' });
        await user.click(draw);
        expect(screen.getByRole('button', { name: /^选择起点/ })).toHaveFocus();
        await user.keyboard('{Enter}{Escape}');
        expect(screen.queryByRole('img', { name: /^趋势线/ })).toBeNull();
        await user.click(draw);
        await user.keyboard('{Enter}{ArrowRight}{ArrowUp}{Enter}');
        const line = screen.getByRole('img', { name: /^趋势线/ });
        const x = line.getAttribute('x2');
        const y = line.getAttribute('y2');
        expect(Number(x)).toBeGreaterThan(Number(line.getAttribute('x1')));
        expect(Number(y)).toBeLessThan(Number(line.getAttribute('y1')));
        await user.click(screen.getByRole('button', { name: '成交量' }));
        expect(line).toHaveAttribute('x2', x);
        expect(line.getAttribute('y2')).not.toBe(y);
        await user.click(screen.getByRole('button', { name: '撤销趋势线' }));
        expect(screen.queryByRole('img', { name: /^趋势线/ })).toBeNull();
        expect(onDataClick).not.toHaveBeenCalled();
    });

    it('数据更新隐藏最后一条趋势线时，撤销仍移除该线', async () => {
        const user = setup();
        const categories = ['A', 'B', 'C'];
        const chart = (count: number) => (
            <Chart
                type="candle"
                series={[{ name: series[0].name, data: series[0].data.slice(0, count) }]}
                categories={categories.slice(0, count)}
                defaultCandleFeatures={['drawing']}
            />
        );
        const { rerender } = render(chart(3));
        const draw = screen.getByRole('button', { name: '绘制趋势线' });
        const visibleLine = /^趋势线，A .* 至 B /;
        const hiddenLine = /^趋势线，B .* 至 C /;
        await user.click(draw);
        await user.keyboard('{ArrowLeft}{Enter}{ArrowRight}{Enter}');
        await user.click(draw);
        await user.keyboard('{Enter}{ArrowRight}{Enter}');
        expect(screen.getByRole('img', { name: hiddenLine })).toBeInTheDocument();

        rerender(chart(2));
        expect(screen.queryByRole('img', { name: hiddenLine })).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: '撤销趋势线' }));

        rerender(chart(3));
        expect(screen.getByRole('img', { name: visibleLine })).toBeInTheDocument();
        expect(screen.queryByRole('img', { name: hiddenLine })).not.toBeInTheDocument();
    });

    it('按两次指针位置确定趋势线，完成后恢复蜡烛点击', async () => {
        const user = setup();
        const onDataClick = vi.fn();
        render(<Chart type="candle" series={series} defaultCandleFeatures={['drawing']} onDataClick={onDataClick} />);
        await user.click(screen.getByRole('button', { name: '绘制趋势线' }));
        const surface = screen.getByRole('button', { name: /^选择起点/ });
        vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 20, 400, 180));
        await user.pointer({ keys: '[MouseLeft]', target: surface, coords: { x: 60, y: 140 } });
        await user.pointer({ keys: '[MouseLeft]', target: surface, coords: { x: 330, y: 60 } });
        const line = screen.getByRole('img', { name: /^趋势线/ });
        expect(Number(line.getAttribute('x2'))).toBeGreaterThan(Number(line.getAttribute('x1')));
        expect(Number(line.getAttribute('y2'))).toBeLessThan(Number(line.getAttribute('y1')));
        expect(onDataClick).not.toHaveBeenCalled();
        await user.click(screen.getByRole('button', { name: /^果价，1，/ }));
        expect(onDataClick).toHaveBeenCalledWith(expect.objectContaining({ dataIndex: 0, value: 10 }));
    });
});
