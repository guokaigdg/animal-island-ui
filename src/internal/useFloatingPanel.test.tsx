import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { setup } from '@test/utils';
import { DatePicker } from '../components/DatePicker';
import { Drawer } from '../components/Drawer';
import { Modal } from '../components/Modal';
import { Select } from '../components/Select';
import { TimePicker } from '../components/TimePicker';

describe('浮动面板', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('日期面板绕开 Modal 的裁剪，Tab 可双向进入，Escape 只关闭面板', async () => {
        const user = setup();
        const onClose = vi.fn();
        render(
            <Modal open typewriter={false} onClose={onClose}>
                <div data-testid="clip" style={{ overflow: 'hidden' }}>
                    <DatePicker />
                </div>
                <button>下一项</button>
            </Modal>
        );
        const modal = screen.getByRole('dialog');
        const trigger = screen.getByRole('combobox');
        await user.click(trigger);
        const panel = within(modal).getByRole('dialog', { name: '选择日期' });
        expect(screen.getByTestId('clip')).not.toContainElement(panel);
        expect(trigger).toHaveAttribute('aria-controls', panel.id);
        await user.click(panel);
        expect(trigger).toHaveFocus();
        await user.tab();
        expect(within(panel).getByRole('button', { name: '上一年' })).toHaveFocus();
        await user.tab({ shift: true });
        expect(trigger).toHaveFocus();
        await user.tab();
        await user.keyboard('{Escape}');
        expect(trigger).toHaveFocus();
        await waitFor(() => expect(panel).not.toBeInTheDocument());
        expect(onClose).not.toHaveBeenCalled();
    });

    it('在 Drawer 内选择时间不会误触遮罩或丢失待选值', async () => {
        const user = setup();
        const onClose = vi.fn();
        const onChange = vi.fn();
        render(
            <Drawer open onClose={onClose}>
                <div data-testid="clip" style={{ overflow: 'auto' }}>
                    <TimePicker defaultValue="10:00:00" onChange={onChange} minuteStep={15} format="HH:mm" />
                </div>
            </Drawer>
        );
        const drawer = screen.getByRole('dialog');
        const trigger = screen.getByRole('combobox');
        await user.click(trigger);
        const panel = within(drawer).getByRole('dialog', { name: '选择时间' });
        expect(screen.getByTestId('clip')).not.toContainElement(panel);
        await user.click(within(panel).getByRole('button', { name: '45 分' }));
        await user.click(within(panel).getByRole('button', { name: '确定' }));
        expect(onChange).toHaveBeenCalledWith('10:45:00');
        expect(trigger).toHaveFocus();
        await waitFor(() => expect(panel).not.toBeInTheDocument());
        expect(onClose).not.toHaveBeenCalled();
    });

    it('面板最后一个按钮按 Tab 时跳到原表单下一项，退场按钮不再参与 Tab 顺序', async () => {
        const user = setup();
        render(
            <>
                <TimePicker />
                <button>下一项</button>
            </>
        );
        await user.click(screen.getByRole('combobox'));
        const panel = screen.getByRole('dialog');
        within(panel).getByRole('button', { name: '确定' }).focus();
        await user.tab();
        expect(screen.getByRole('button', { name: '下一项' })).toHaveFocus();
        expect(panel.parentElement).toHaveAttribute('inert');
        await waitFor(() => expect(panel).not.toBeInTheDocument());
    });

    it('受控面板响应可视视口变化，卸载后移除监听', () => {
        const viewport = Object.assign(new EventTarget(), { offsetLeft: 10, offsetTop: 30, width: 320, height: 600 });
        vi.stubGlobal('visualViewport', viewport);
        const { rerender } = render(<DatePicker open={false} range />);
        const trigger = screen.getByRole('combobox');
        const rect = vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(30, 280, 100, 40));
        vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(600);
        vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(280);
        rerender(<DatePicker open range />);
        const layer = screen.getByRole('dialog').parentElement!;
        expect(layer).toHaveStyle({ top: '326px', left: '10px', maxWidth: '320px', overflow: 'auto' });
        viewport.height = 360;
        viewport.dispatchEvent(new Event('resize'));
        expect(layer).toHaveStyle({ top: '30px', maxHeight: '244px' });
        rerender(<DatePicker open={false} range />);
        rect.mockClear();
        viewport.dispatchEvent(new Event('scroll'));
        window.dispatchEvent(new Event('resize'));
        expect(rect).not.toHaveBeenCalled();
        expect(layer).not.toBeInTheDocument();
    });

    it('Select 触发区滚出容器后关闭菜单并断开观察', async () => {
        let hide!: () => void;
        const disconnect = vi.fn();
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
                    hide = () => callback([{ isIntersecting: false }]);
                }
                observe() {}
                disconnect = disconnect;
            }
        );
        render(<Select options={[{ key: 'a', label: 'A' }]} />);
        await setup().click(screen.getByRole('combobox'));
        expect(screen.getByRole('listbox')).toBeInTheDocument();
        act(hide);
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        expect(disconnect).toHaveBeenCalled();
    });
});
