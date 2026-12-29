import { describe, it, expect, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { setup } from '@test/utils';
import { UptimeBar, type UptimeBarItem } from './UptimeBar';
import styles from './uptime-bar.module.less';

const SAMPLE_ITEMS: UptimeBarItem[] = [
    { key: 'd1', status: 'operational', label: '03-01', description: '延迟 32ms · 丢包 0%' },
    { key: 'd2', status: 'degraded', label: '03-02', description: '延迟 180ms · 丢包 1.2%' },
    { key: 'd3', status: 'outage', label: '03-03', description: '节点超时 · 丢包 100%' },
    { key: 'd4', status: 'maintenance', label: '03-04' },
    { key: 'd5', status: 'unknown', label: '03-05' },
];

describe('UptimeBar', () => {
    it('按顺序渲染所有状态条并映射状态类名', () => {
        render(<UptimeBar items={SAMPLE_ITEMS} />);
        const bars = screen.getAllByRole('button');
        expect(bars).toHaveLength(5);
        expect(bars[0]).toHaveClass(styles['status-operational']);
        expect(bars[1]).toHaveClass(styles['status-degraded']);
        expect(bars[2]).toHaveClass(styles['status-outage']);
        expect(bars[3]).toHaveClass(styles['status-maintenance']);
        expect(bars[4]).toHaveClass(styles['status-unknown']);
    });

    it('映射 size 类名且默认 middle', () => {
        const { container, rerender } = render(<UptimeBar items={SAMPLE_ITEMS} />);
        expect(container.querySelector(`.${styles.track}`)).toHaveClass(styles['size-middle']);

        rerender(<UptimeBar items={SAMPLE_ITEMS} size="small" />);
        expect(container.querySelector(`.${styles.track}`)).toHaveClass(styles['size-small']);

        rerender(<UptimeBar items={SAMPLE_ITEMS} size="large" />);
        expect(container.querySelector(`.${styles.track}`)).toHaveClass(styles['size-large']);
    });

    it('支持单点自定义颜色并跳过默认状态类名', () => {
        render(<UptimeBar items={[{ status: 'operational', label: '03-01', color: 'var(--animal-solid-purple)' }]} />);
        const bar = screen.getByRole('button');
        expect(bar).not.toHaveClass(styles['status-operational']);
        expect(bar.style.getPropertyValue('--animal-uptime-bar-color')).toBe('var(--animal-solid-purple)');
    });

    it('悬浮显示默认气泡并在移出时关闭', async () => {
        const user = setup();
        const onActiveChange = vi.fn();
        render(<UptimeBar items={SAMPLE_ITEMS} onActiveChange={onActiveChange} />);

        const bars = screen.getAllByRole('button');
        await user.hover(bars[1]);

        const tooltip = screen.getByRole('tooltip');
        expect(tooltip).toHaveTextContent('03-02');
        expect(tooltip).toHaveTextContent('降级');
        expect(tooltip).toHaveTextContent('延迟 180ms · 丢包 1.2%');
        expect(bars[1]).toHaveAttribute('aria-describedby', tooltip.id);
        expect(onActiveChange).toHaveBeenLastCalledWith(SAMPLE_ITEMS[1], 1);

        await user.unhover(bars[1]);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        expect(onActiveChange).toHaveBeenLastCalledWith(null, null);
    });

    it('纯悬浮时 Escape 关闭气泡，保留外部搜索框的焦点和默认行为', async () => {
        const user = setup();
        const onActiveChange = vi.fn();
        const onKeyDown = vi.fn();
        render(
            <>
                <input type="search" defaultValue="关键词" onKeyDown={onKeyDown} />
                <UptimeBar items={SAMPLE_ITEMS} onActiveChange={onActiveChange} />
            </>
        );
        await user.tab();
        const first = screen.getByRole('button', { name: /03-01/ });
        await user.hover(first);
        expect(screen.getByRole('tooltip')).toHaveTextContent('03-01');
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        expect(first).not.toHaveAttribute('aria-describedby');
        expect(onActiveChange).toHaveBeenLastCalledWith(null, null);
        expect(screen.getByRole('searchbox')).toHaveFocus();
        expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key: 'Escape', defaultPrevented: false }));
        await user.tab();
        expect(screen.getByRole('tooltip')).toHaveTextContent('03-01');
    });

    it('鼠标移出后恢复键盘焦点的气泡和无障碍关联，Escape 关闭后不再恢复', async () => {
        const user = setup();
        const onActiveChange = vi.fn();
        render(<UptimeBar items={SAMPLE_ITEMS} onActiveChange={onActiveChange} />);
        const [first, second] = screen.getAllByRole('button');
        await user.tab();
        await user.hover(second);
        expect(screen.getByRole('tooltip')).toHaveTextContent('03-02');
        await user.unhover(second);
        expect(first).toHaveFocus();
        const tip = screen.getByRole('tooltip');
        expect(tip).toHaveTextContent('03-01');
        expect(first).toHaveAttribute('aria-describedby', tip.id);
        expect(second).not.toHaveAttribute('aria-describedby');
        expect(onActiveChange).toHaveBeenLastCalledWith(SAMPLE_ITEMS[0], 0);
        expect(onActiveChange).not.toHaveBeenCalledWith(null, null);

        await user.hover(second);
        await user.keyboard('{Escape}');
        await user.unhover(second);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        expect(first).not.toHaveAttribute('aria-describedby');
        expect(onActiveChange).toHaveBeenLastCalledWith(null, null);
        await user.keyboard('{ArrowRight}');
        expect(screen.getByRole('tooltip')).toHaveTextContent('03-02');
        await user.tab();
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('隐藏单项和渲染器返回的空字符串气泡，保留数字零', async () => {
        const user = setup();
        const items: UptimeBarItem[] = [
            { status: 'unknown', tooltip: '' },
            { status: 'maintenance', description: '' },
            { status: 'operational', description: 0 },
        ];
        render(<UptimeBar items={items} tooltipRender={(item) => item.description ?? '默认'} />);
        const bars = screen.getAllByRole('button');
        for (const bar of bars.slice(0, 2)) {
            await user.hover(bar);
            expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
            expect(bar).not.toHaveAttribute('aria-describedby');
        }
        await user.hover(bars[2]);
        expect(screen.getByRole('tooltip')).toHaveTextContent('0');
    });

    it('气泡优先级：item.tooltip > tooltipRender > 默认展示，支持隐藏', async () => {
        const user = setup();
        const items: UptimeBarItem[] = [
            { status: 'operational', label: 'A', tooltip: <span>单点自定义提示</span> },
            { status: 'degraded', label: 'B' },
        ];
        const tooltipRender = vi.fn((item: UptimeBarItem, idx: number) => `渲染器:${idx}:${item.status}`);

        const { rerender } = render(<UptimeBar items={items} tooltipRender={tooltipRender} />);
        const bars = screen.getAllByRole('button');

        await user.hover(bars[0]);
        expect(screen.getByRole('tooltip')).toHaveTextContent('单点自定义提示');
        expect(tooltipRender).not.toHaveBeenCalled();

        await user.hover(bars[1]);
        expect(screen.getByRole('tooltip')).toHaveTextContent('渲染器:1:degraded');

        // tooltipRender 返回 null 时不渲染气泡
        rerender(<UptimeBar items={items} tooltipRender={() => null} />);
        await user.hover(screen.getAllByRole('button')[1]);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

        // tooltip={false} 完全禁用气泡
        rerender(<UptimeBar items={items} tooltip={false} />);
        await user.hover(screen.getAllByRole('button')[0]);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('支持 statusLabels 覆盖文案与点击回调', async () => {
        const user = setup();
        const onItemClick = vi.fn();
        render(
            <UptimeBar
                items={[{ status: 'operational', label: 'Day 1' }]}
                statusLabels={{ operational: 'Operational' }}
                onItemClick={onItemClick}
            />
        );

        const bar = screen.getByRole('button', { name: 'Day 1，Operational' });
        expect(bar).toHaveClass(styles.clickable);
        await user.click(bar);
        expect(onItemClick).toHaveBeenCalledWith({ status: 'operational', label: 'Day 1' }, 0);
    });

    it('支持 roving tabindex 与方向键、Home、End、Escape 键盘导航', async () => {
        const user = setup();
        render(
            <div>
                <UptimeBar items={SAMPLE_ITEMS} />
                <button type="button">外部按钮</button>
            </div>
        );

        const bars = screen.getAllByRole('button').slice(0, 5);
        expect(bars[0]).toHaveAttribute('tabindex', '0');
        expect(bars[1]).toHaveAttribute('tabindex', '-1');

        await user.tab();
        expect(bars[0]).toHaveFocus();
        expect(screen.getByRole('tooltip')).toHaveTextContent('03-01');

        await user.keyboard('{ArrowRight}');
        expect(bars[1]).toHaveFocus();
        expect(bars[1]).toHaveAttribute('tabindex', '0');
        expect(bars[0]).toHaveAttribute('tabindex', '-1');
        expect(screen.getByRole('tooltip')).toHaveTextContent('03-02');

        await user.keyboard('{End}');
        expect(bars[4]).toHaveFocus();
        expect(screen.getByRole('tooltip')).toHaveTextContent('03-05');

        await user.keyboard('{ArrowLeft}');
        expect(bars[3]).toHaveFocus();

        await user.keyboard('{Home}');
        expect(bars[0]).toHaveFocus();

        await user.keyboard('{Escape}');
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

        // Tab 离开整个状态条组后直接跳到外部按钮
        await user.tab();
        expect(screen.getByRole('button', { name: '外部按钮' })).toHaveFocus();
    });

    it('边界时间片测量坐标时将气泡约束在轨道容器内', async () => {
        const user = setup();
        const { container } = render(<UptimeBar items={SAMPLE_ITEMS} />);
        const wrap = container.querySelector(`.${styles.trackWrap}`) as HTMLElement;
        const bars = screen.getAllByRole('button');

        vi.spyOn(wrap, 'clientWidth', 'get').mockReturnValue(300);
        vi.spyOn(bars[0], 'offsetWidth', 'get').mockReturnValue(10);
        vi.spyOn(bars[4], 'offsetWidth', 'get').mockReturnValue(10);
        vi.spyOn(bars[4], 'offsetLeft', 'get').mockReturnValue(290);
        await user.tab();
        const tip = screen.getByRole('tooltip');
        vi.spyOn(tip, 'offsetWidth', 'get').mockReturnValue(140);

        await user.keyboard('{End}');
        expect(tip.style.left).toBe('160px');
        await user.keyboard('{Home}');
        expect(tip.style.left).toBe('0px');
    });

    it('上方内容收起只移动轨道时重新选择气泡方向，关闭后停止测量', async () => {
        const user = setup();
        const { container } = render(<UptimeBar items={SAMPLE_ITEMS} />);
        const wrap = container.querySelector(`.${styles.trackWrap}`) as HTMLElement;
        vi.spyOn(wrap, 'clientWidth', 'get').mockReturnValue(300);
        vi.spyOn(wrap, 'offsetHeight', 'get').mockReturnValue(28);
        const rect = vi.spyOn(wrap, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 150, 300, 28));
        await user.tab();
        const tip = screen.getByRole('tooltip');
        vi.spyOn(tip, 'offsetWidth', 'get').mockReturnValue(140);
        vi.spyOn(tip, 'offsetHeight', 'get').mockReturnValue(80);
        await user.keyboard('{End}');
        expect(tip).toHaveAttribute('data-placement', 'top');
        rect.mockReturnValue(new DOMRect(0, 32, 300, 28));
        await waitFor(() => expect(tip).toHaveAttribute('data-placement', 'bottom'));
        rect.mockReturnValue(new DOMRect(0, 150, 300, 28));
        await waitFor(() => expect(tip).toHaveAttribute('data-placement', 'top'));
        await user.keyboard('{Escape}');
        rect.mockClear();
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        expect(rect).not.toHaveBeenCalled();
    });

    it('轨道不动时按滚动容器的新高度计算百分比留白，关闭气泡后停止监听', async () => {
        const user = setup();
        const observe = vi.fn();
        const disconnect = vi.fn();
        let resize!: () => void;
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe = observe;
                disconnect = disconnect;
                constructor(callback: () => void) {
                    resize = callback;
                }
            }
        );
        try {
            const { container } = render(<UptimeBar items={SAMPLE_ITEMS} />);
            const wrap = container.querySelector(`.${styles.trackWrap}`) as HTMLElement;
            container.style.overflowY = 'auto';
            container.style.scrollPaddingTop = '10%';
            let height = 300;
            vi.spyOn(container, 'clientHeight', 'get').mockImplementation(() => height);
            vi.spyOn(container, 'offsetHeight', 'get').mockImplementation(() => height);
            vi.spyOn(container, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, 300, height));
            vi.spyOn(wrap, 'clientWidth', 'get').mockReturnValue(300);
            vi.spyOn(wrap, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 140, 300, 28));
            await user.tab();
            const tip = screen.getByRole('tooltip');
            vi.spyOn(tip, 'offsetWidth', 'get').mockReturnValue(140);
            vi.spyOn(tip, 'offsetHeight', 'get').mockReturnValue(80);
            act(() => resize());
            expect(observe).toHaveBeenCalledWith(container);
            expect(tip).toHaveAttribute('data-placement', 'top');

            height = 600;
            act(() => resize());
            expect(tip).toHaveAttribute('data-placement', 'bottom');
            await user.keyboard('{Escape}');
            expect(disconnect).toHaveBeenCalled();
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('渲染可选底部标签与汇总，并在未传时省略', () => {
        const { container, rerender } = render(<UptimeBar items={SAMPLE_ITEMS} />);
        expect(container.querySelector(`.${styles.footer}`)).not.toBeInTheDocument();

        rerender(<UptimeBar items={SAMPLE_ITEMS} startLabel="90 天前" summary="99.92% 可用" endLabel="今天" />);
        expect(screen.getByText('90 天前')).toBeInTheDocument();
        expect(screen.getByText('99.92% 可用')).toBeInTheDocument();
        expect(screen.getByText('今天')).toBeInTheDocument();
        expect(container.querySelectorAll(`.${styles.footerRule}`)).toHaveLength(2);
    });

    it('空数据时渲染 emptyText，并支持 animated={false} 与自定义 ariaLabel', () => {
        const { rerender } = render(<UptimeBar items={[]} emptyText="暂无探测记录" />);
        expect(screen.getByText('暂无探测记录')).toBeInTheDocument();

        rerender(
            <UptimeBar
                items={[{ status: 'operational', ariaLabel: '自定义无障碍文本' }]}
                animated={false}
                aria-label="香港节点"
            />
        );
        expect(screen.getByRole('group', { name: '香港节点' })).toBeInTheDocument();
        const bar = screen.getByRole('button', { name: '自定义无障碍文本' });
        expect(bar).not.toHaveClass(styles.animated);
    });

    it('滚动更新后焦点、气泡和激活回调跟随同一时间片', async () => {
        const user = setup();
        const onActiveChange = vi.fn();
        const onItemClick = vi.fn();
        const renderWindow = (start: number) => (
            <UptimeBar
                items={SAMPLE_ITEMS.slice(start, start + 3)}
                onActiveChange={onActiveChange}
                onItemClick={onItemClick}
            />
        );
        const { rerender } = render(renderWindow(0));
        await user.tab();
        await user.keyboard('{ArrowRight}');
        const focused = screen.getByRole('button', { name: /03-02/ });
        onActiveChange.mockClear();

        rerender(renderWindow(1));
        expect(focused).toHaveFocus();
        expect(focused).toHaveAttribute('tabindex', '0');
        expect(screen.getByRole('tooltip')).toHaveTextContent('03-02');
        expect(onActiveChange).toHaveBeenCalledWith(SAMPLE_ITEMS[1], 0);
        await user.keyboard('{Enter}');
        expect(onItemClick).toHaveBeenCalledWith(SAMPLE_ITEMS[1], 0);
        rerender(renderWindow(1));
        expect(onActiveChange).toHaveBeenCalledTimes(1);

        rerender(renderWindow(2));
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        expect(onActiveChange).toHaveBeenLastCalledWith(null, null);
        expect(screen.getAllByRole('button')[0]).toHaveAttribute('tabindex', '0');
    });

    it('清空后重新加载同一批数据不会恢复已移除的高亮和焦点入口', async () => {
        const user = setup();
        const onActiveChange = vi.fn();
        const bar = <UptimeBar items={SAMPLE_ITEMS} onActiveChange={onActiveChange} />;
        const { rerender } = render(bar);
        await user.tab();
        await user.keyboard('{End}');
        onActiveChange.mockClear();
        rerender(<UptimeBar items={[]} onActiveChange={onActiveChange} />);
        rerender(bar);
        expect(onActiveChange).toHaveBeenCalledExactlyOnceWith(null, null);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        expect(screen.getAllByRole('button')[0]).toHaveAttribute('tabindex', '0');
    });

    it('数字和字符串形式的同名 key 互不干扰', async () => {
        const user = setup();
        const onActiveChange = vi.fn();
        const onItemClick = vi.fn();
        const items = [
            { ...SAMPLE_ITEMS[0], key: 1 },
            { ...SAMPLE_ITEMS[1], key: '1' },
        ];
        render(<UptimeBar items={items} onActiveChange={onActiveChange} onItemClick={onItemClick} />);
        await user.tab();
        await user.keyboard('{ArrowRight}');
        const [first, second] = screen.getAllByRole('button');
        expect(first).toHaveAttribute('tabindex', '-1');
        expect(second).toHaveAttribute('tabindex', '0');
        expect(second).toHaveFocus();
        expect(screen.getByRole('tooltip')).toHaveTextContent('03-02');
        expect(onActiveChange).toHaveBeenLastCalledWith(items[1], 1);
        await user.keyboard('{Enter}');
        expect(onItemClick).toHaveBeenCalledWith(items[1], 1);
    });

    it('无 key 的时间片按下标更新，且不与显式数字 key 冲突', async () => {
        const user = setup();
        const { rerender } = render(<UptimeBar items={[{ status: 'operational' }]} />);
        await user.tab();
        rerender(<UptimeBar items={[{ status: 'degraded' }]} />);
        expect(screen.getByRole('tooltip')).toHaveTextContent('降级');
        rerender(<UptimeBar items={[{ key: 0, status: 'degraded' }]} />);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('数据条数缩减后安全收缩当前聚焦与高亮状态', async () => {
        const user = setup();
        const { rerender } = render(<UptimeBar items={SAMPLE_ITEMS} />);
        const bars = screen.getAllByRole('button');
        await user.hover(bars[4]);
        expect(screen.getByRole('tooltip')).toHaveTextContent('03-05');

        rerender(<UptimeBar items={SAMPLE_ITEMS.slice(0, 2)} />);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        expect(screen.getAllByRole('button')).toHaveLength(2);
    });
});
