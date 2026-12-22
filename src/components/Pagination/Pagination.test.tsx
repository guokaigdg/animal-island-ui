import { afterEach, describe, it, expect, vi } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { setup } from '@test/utils';
import { Pagination } from './Pagination';
import styles from './pagination.module.less';

describe('Pagination', () => {
    it('渲染页码序列与导航语义', () => {
        render(<Pagination total={50} pageSize={10} />);
        const nav = screen.getByRole('navigation', { name: '分页' });
        expect(nav).toBeInTheDocument();
        [1, 2, 3, 4, 5].forEach((p) => {
            expect(screen.getByRole('button', { name: String(p) })).toBeInTheDocument();
        });
    });

    it('当前页高亮并标记 aria-current', () => {
        render(<Pagination total={50} pageSize={10} defaultCurrent={2} />);
        const active = screen.getByRole('button', { name: '2' });
        expect(active).toHaveClass(styles.active);
        expect(active).toHaveAttribute('aria-current', 'page');
    });

    it('variant 默认 orange，teal 可切换配色类', () => {
        render(<Pagination total={50} pageSize={10} />);
        const nav = screen.getByRole('navigation', { name: '分页' });
        expect(nav).toHaveClass(styles.orange);
        expect(nav).not.toHaveClass(styles.teal);
    });

    it('variant="teal" 应用 teal 配色类', () => {
        render(<Pagination total={50} pageSize={10} variant="teal" />);
        expect(screen.getByRole('navigation', { name: '分页' })).toHaveClass(styles.teal);
    });

    it('页数超过 7 页时两端显示省略号', () => {
        render(<Pagination total={100} pageSize={10} defaultCurrent={5} />);
        // 第 5 / 10 页：左右各一个省略号
        expect(screen.getAllByText('···')).toHaveLength(2);
        // 首尾页始终可见
        expect(screen.getByRole('button', { name: '1' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: '10' })).toBeInTheDocument();
    });

    it('点击页码触发 onChange', () => {
        const onChange = vi.fn();
        render(<Pagination total={50} pageSize={10} defaultCurrent={1} onChange={onChange} />);
        fireEvent.click(screen.getByRole('button', { name: '3' }));
        expect(onChange).toHaveBeenCalledWith(3, 10);
    });

    it('首页禁用上一页，末页禁用下一页', () => {
        const first = render(<Pagination total={50} pageSize={10} defaultCurrent={1} />);
        expect(screen.getByRole('button', { name: '上一页' })).toBeDisabled();
        expect(screen.getByRole('button', { name: '下一页' })).toBeEnabled();
        first.unmount();

        render(<Pagination total={50} pageSize={10} defaultCurrent={5} />);
        expect(screen.getByRole('button', { name: '上一页' })).toBeEnabled();
        expect(screen.getByRole('button', { name: '下一页' })).toBeDisabled();
    });

    it('showTotal 显示总条数', () => {
        render(<Pagination total={123} pageSize={10} showTotal />);
        expect(screen.getByText('共 123 条')).toBeInTheDocument();
    });

    it('受控模式：外部 current 不变时点击不跳页', () => {
        const onChange = vi.fn();
        const { rerender } = render(<Pagination total={50} pageSize={10} current={1} onChange={onChange} />);
        fireEvent.click(screen.getByRole('button', { name: '2' }));
        expect(onChange).toHaveBeenCalledWith(2, 10);
        // 受控：未重渲染时高亮仍在第 1 页
        expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');
        rerender(<Pagination total={50} pageSize={10} current={2} onChange={onChange} />);
        expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
    });

    describe('每页条数菜单定位', () => {
        afterEach(() => {
            vi.restoreAllMocks();
            vi.unstubAllGlobals();
        });

        function renderPager(top: number, height: number) {
            vi.stubGlobal('innerHeight', 400);
            const listHeight = vi.spyOn(HTMLUListElement.prototype, 'scrollHeight', 'get').mockReturnValue(height);
            const onChange = vi.fn();
            const view = (options: number[]) => (
                <Pagination total={100} showSizeChanger pageSizeOptions={options} onShowSizeChange={onChange} />
            );
            const { rerender } = render(view([10, 20, 50, 100]));
            const trigger = screen.getByRole('button', { name: /条\/页/ });
            const rect = vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, top, 100, 34));
            return { trigger, rect, listHeight, onChange, rerender, view };
        }

        it('菜单脱离滚动容器的裁剪区域，滚动时跟随按钮且可选中', async () => {
            const user = setup();
            const onChange = vi.fn();
            const { container } = render(
                <div style={{ overflow: 'auto', height: 80 }}>
                    <Pagination total={100} showSizeChanger onShowSizeChange={onChange} />
                </div>
            );
            const trigger = screen.getByRole('button', { name: /条\/页/ });
            const rect = vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(120, 250, 100, 34));
            await user.click(trigger);
            const list = screen.getByRole('listbox');
            expect(container).not.toContainElement(list);
            expect(trigger).toHaveAttribute('aria-controls', list.id);
            expect(list).toHaveStyle({ position: 'fixed', left: '120px', top: '242px' });
            rect.mockReturnValue(new DOMRect(100, 230, 100, 34));
            act(() => {
                container.firstElementChild!.dispatchEvent(new Event('scroll'));
            });
            expect(list).toHaveStyle({ left: '100px', top: '222px' });
            await user.click(screen.getByRole('option', { name: '20 条/页' }));
            expect(onChange).toHaveBeenCalledWith(1, 20);
        });

        it('贴近视口顶部时向下展开，选中后关闭菜单', async () => {
            const user = setup();
            const { trigger, onChange } = renderPager(8, 152);
            await user.click(trigger);
            const list = screen.getByRole('listbox');
            expect(list.style.top).toBe('50px');
            expect(list.style.transform).toBe('');
            expect(list.style.maxHeight).toBe('');
            await user.click(screen.getByRole('option', { name: '20 条/页' }));
            expect(onChange).toHaveBeenCalledWith(1, 20);
            expect(list).not.toBeInTheDocument();
        });

        it('上方能放下完整列表时优先向上，滚动容器移动后重新定位', async () => {
            const user = setup();
            const { trigger, rect } = renderPager(160, 152);
            await user.click(trigger);
            const list = screen.getByRole('listbox');
            expect(list.style.top).toBe('152px');
            expect(list.style.transform).toBe('translateY(-100%)');
            rect.mockReturnValue(new DOMRect(0, 70, 100, 34));
            act(() => {
                screen.getByRole('navigation').dispatchEvent(new Event('scroll'));
            });
            expect(list.style.top).toBe('112px');
            expect(list.style.transform).toBe('');
        });

        it('两侧均不足时在空间较大的一侧滚动，视口增高后解除限制', async () => {
            const user = setup();
            const { trigger } = renderPager(210, 340);
            await user.click(trigger);
            const list = screen.getByRole('listbox');
            expect(list.style.transform).toBe('translateY(-100%)');
            expect(list.style.maxHeight).toBe('202px');
            expect(list.style.overflowY).toBe('auto');
            // Chromium 会把可滚动容器自动加入 Tab 顺序。
            expect(list).toHaveAttribute('tabindex', '-1');
            vi.stubGlobal('innerHeight', 700);
            act(() => {
                window.dispatchEvent(new Event('resize'));
            });
            expect(list.style.top).toBe('252px');
            expect(list.style.transform).toBe('');
            expect(list.style.maxHeight).toBe('');
            expect(list.style.overflowY).toBe('');
        });

        it('选项数量增加后按完整列表高度重新选择方向', async () => {
            const user = setup();
            const { trigger, listHeight, rerender, view } = renderPager(165, 152);
            await user.click(trigger);
            const list = screen.getByRole('listbox');
            expect(list.style.transform).toBe('translateY(-100%)');
            listHeight.mockReturnValue(260);
            rerender(view([10, 20, 30, 40, 50, 60, 70]));
            expect(list.style.top).toBe('207px');
            expect(list.style.transform).toBe('');
            expect(list.style.maxHeight).toBe('193px');
        });
    });

    it('每页条数菜单在 Tab 移出时关闭，后续 Escape 不会抢回焦点', async () => {
        const user = setup();
        render(
            <>
                <Pagination total={100} showSizeChanger />
                <button>下一项</button>
            </>
        );
        const trigger = screen.getByRole('button', { name: /条\/页/ });
        await user.click(trigger);
        expect(screen.getByRole('listbox')).toBeInTheDocument();
        await user.tab();
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        await user.keyboard('{Escape}');
        expect(screen.getByRole('button', { name: '下一项' })).toHaveFocus();
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('每页条数菜单可用鼠标选择选项，不会因触发按钮失焦丢失点击', async () => {
        const user = setup();
        const onChange = vi.fn();
        render(<Pagination total={100} showSizeChanger pageSizeOptions={[10, 20]} onShowSizeChange={onChange} />);
        await user.click(screen.getByRole('button', { name: /条\/页/ }));
        await user.click(screen.getByRole('option', { name: '20 条/页' }));
        expect(onChange).toHaveBeenCalledWith(1, 20);
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('showSizeChanger 切换每页条数并回调 onShowSizeChange', () => {
        const onShowSizeChange = vi.fn();
        const onChange = vi.fn();
        render(
            <Pagination
                total={100}
                pageSize={10}
                current={10}
                showSizeChanger
                pageSizeOptions={[10, 20, 50]}
                onShowSizeChange={onShowSizeChange}
                onChange={onChange}
            />
        );
        fireEvent.click(screen.getByRole('button', { name: '每页 10 条，10 条/页' }));
        fireEvent.click(screen.getByText('20 条/页'));
        // 100 条 / 20 条 = 5 页，原第 10 页收敛到第 5 页
        expect(onShowSizeChange).toHaveBeenCalledWith(5, 20);
        expect(onChange).toHaveBeenCalledWith(5, 20);
    });

    it('showQuickJumper 输入页码回车跳页，超界收敛', () => {
        const onChange = vi.fn();
        render(<Pagination total={100} pageSize={10} defaultCurrent={1} showQuickJumper onChange={onChange} />);
        const input = screen.getByRole('textbox', { name: '跳转到指定页' });
        fireEvent.change(input, { target: { value: '99' } });
        fireEvent.keyDown(input, { key: 'Enter' });
        expect(onChange).toHaveBeenCalledWith(10, 10);
        expect(input).toHaveValue('');
    });

    it('快速跳页时 Enter 不提交所在表单，失焦跳页和显式提交仍有效', async () => {
        const user = setup();
        const onChange = vi.fn();
        const onSubmit = vi.fn((event) => event.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <Pagination total={100} showQuickJumper onChange={onChange} />
                <button type="submit">保存</button>
            </form>
        );
        const input = screen.getByRole('textbox', { name: '跳转到指定页' });
        await user.type(input, '3{Enter}');
        expect(onChange).toHaveBeenCalledWith(3, 10);
        expect(input).toHaveValue('');
        expect(onSubmit).not.toHaveBeenCalled();
        await user.type(input, '5');
        await user.tab();
        expect(onChange).toHaveBeenLastCalledWith(5, 10);
        expect(onChange).toHaveBeenCalledTimes(2);
        await user.click(screen.getByRole('button', { name: '保存' }));
        expect(onSubmit).toHaveBeenCalledOnce();
    });

    it('disabled 禁用全部交互', () => {
        render(<Pagination total={50} pageSize={10} defaultCurrent={2} disabled />);
        expect(screen.getByRole('button', { name: '上一页' })).toBeDisabled();
        expect(screen.getByRole('button', { name: '下一页' })).toBeDisabled();
        expect(screen.getByRole('button', { name: '3' })).toBeDisabled();
    });
});
