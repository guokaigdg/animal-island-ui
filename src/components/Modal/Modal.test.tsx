import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { deferred, setup } from '@test/utils';
import { Suspense, useState } from 'react';
import { Modal } from './Modal';
import { Drawer } from '../Drawer/Drawer';
import { Select } from '../Select';
import { Image } from '../Image';
import { Upload } from '../Upload';
import { Pagination } from '../Pagination';
import styles from './modal.module.less';

describe('Modal', () => {
    // 用 beforeEach 而不是 afterEach 清 body.overflow：RTL 的自动清理（卸载）会把
    // overflow 还原成加锁前保存的值，而它跑在 afterEach 之后 —— afterEach 里清空会被覆盖。
    beforeEach(() => {
        document.body.style.overflow = '';
    });

    it('open=false 不渲染', () => {
        render(<Modal open={false}>content</Modal>);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('默认（不传 variant）应用异形外框类', () => {
        render(
            <Modal open typewriter={false}>
                content
            </Modal>
        );
        const dialog = screen.getByRole('dialog');
        expect(dialog.className).toContain('modalGame');
        expect(dialog.querySelector('[class*="gameClipped"]')).not.toBeNull();
    });

    it('variant="default" 使用常规圆角矩形，无 game 变体类', () => {
        render(
            <Modal open variant="default" typewriter={false}>
                content
            </Modal>
        );
        const dialog = screen.getByRole('dialog');
        expect(dialog.className).not.toContain('modalGame');
        const clipped = dialog.querySelector('[class*="gameClipped"]');
        expect(clipped).toBeNull();
    });

    it('variant="game" 应用异形外框类', () => {
        render(
            <Modal open variant="game" typewriter={false}>
                content
            </Modal>
        );
        const dialog = screen.getByRole('dialog');
        expect(dialog.className).toContain('modalGame');
        expect(dialog.querySelector('[class*="gameClipped"]')).not.toBeNull();
    });

    it('open=true 通过 portal 渲染到 body 且包含 role="dialog"', () => {
        render(
            <Modal open title="标题" typewriter={false}>
                <p data-testid="body">body content</p>
            </Modal>
        );
        const dialog = screen.getByRole('dialog');
        expect(dialog).toBeInTheDocument();
        expect(dialog).toHaveAttribute('aria-modal', 'true');
        // jest-dom v6: 显式 role 与可访问名校验
        expect(dialog).toHaveRole('dialog');
        expect(dialog).toHaveAccessibleName('标题');
        expect(screen.getByText('标题')).toBeInTheDocument();
        expect(screen.getByTestId('body')).toBeInTheDocument();
    });

    it('点击遮罩触发 onClose（默认 maskClosable）', async () => {
        const user = setup();
        const onClose = vi.fn();
        const { container: _container } = render(
            <Modal open onClose={onClose} typewriter={false}>
                content
            </Modal>
        );
        // mask 在 portal 里，不在 container；通过 dialog 父级找
        const dialog = screen.getByRole('dialog');
        const mask = dialog.parentElement!;
        await user.click(mask);
        expect(onClose).toHaveBeenCalled();
    });

    it('maskClosable=false 时点击遮罩不触发 onClose', async () => {
        const user = setup();
        const onClose = vi.fn();
        render(
            <Modal open maskClosable={false} onClose={onClose} typewriter={false}>
                content
            </Modal>
        );
        const mask = screen.getByRole('dialog').parentElement!;
        await user.click(mask);
        expect(onClose).not.toHaveBeenCalled();
    });

    it('点击对话框内容不冒泡触发 onClose', async () => {
        const user = setup();
        const onClose = vi.fn();
        render(
            <Modal open onClose={onClose} typewriter={false}>
                <p>inside</p>
            </Modal>
        );
        await user.click(screen.getByText('inside'));
        expect(onClose).not.toHaveBeenCalled();
    });

    it('Esc 触发 onClose', async () => {
        const user = setup();
        const onClose = vi.fn();
        render(
            <Modal open onClose={onClose} typewriter={false}>
                content
            </Modal>
        );
        await user.keyboard('{Escape}');
        expect(onClose).toHaveBeenCalled();
    });

    it('默认 footer 渲染取消/确定，回调正确', async () => {
        const user = setup();
        const onClose = vi.fn();
        const onOk = vi.fn();
        render(
            <Modal open onClose={onClose} onOk={onOk} typewriter={false}>
                body
            </Modal>
        );
        await user.click(screen.getByText('取消'));
        expect(onClose).toHaveBeenCalled();
        await user.click(screen.getByText('确定'));
        expect(onOk).toHaveBeenCalled();
    });

    it('footer={null} 不渲染默认按钮', () => {
        render(
            <Modal open footer={null} typewriter={false}>
                body
            </Modal>
        );
        expect(screen.queryByText('取消')).not.toBeInTheDocument();
        expect(screen.queryByText('确定')).not.toBeInTheDocument();
    });

    it('width 应用到 dialog 节点', () => {
        render(
            <Modal open width={400} typewriter={false}>
                body
            </Modal>
        );
        expect(screen.getByRole('dialog')).toHaveStyle({ width: '400px' });
    });

    describe('a11y', () => {
        it('aria-labelledby / aria-describedby 关联 title 与 body', () => {
            render(
                <Modal open title="嗨标题" typewriter={false}>
                    <p>嗨内容</p>
                </Modal>
            );
            const dialog = screen.getByRole('dialog');
            const labelledBy = dialog.getAttribute('aria-labelledby');
            const describedBy = dialog.getAttribute('aria-describedby');
            expect(labelledBy).toBeTruthy();
            expect(describedBy).toBeTruthy();
            expect(document.getElementById(labelledBy!)).toHaveTextContent('嗨标题');
            expect(document.getElementById(describedBy!)).toHaveTextContent('嗨内容');
            // jest-dom v6: 从 aria-labelledby / aria-describedby 推出可访问名/描述
            expect(dialog).toHaveAccessibleName('嗨标题');
            expect(dialog).toHaveAccessibleDescription('嗨内容');
        });

        it('无 title 时 aria-labelledby 缺省', () => {
            render(
                <Modal open typewriter={false}>
                    body
                </Modal>
            );
            expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-labelledby');
        });

        it('打开时焦点送进对话框（落到第一个可聚焦元素）', async () => {
            const Host = () => {
                const [open, setOpen] = useState(false);
                return (
                    <>
                        <button data-testid="trigger" onClick={() => setOpen(true)}>
                            open
                        </button>
                        <Modal open={open} onClose={() => setOpen(false)} typewriter={false}>
                            <button data-testid="inside">inside</button>
                        </Modal>
                    </>
                );
            };
            const user = setup();
            render(<Host />);
            await user.click(screen.getByTestId('trigger'));
            await waitFor(() => {
                expect(screen.getByTestId('inside')).toHaveFocus();
            });
        });

        it('关闭时焦点归还触发元素', async () => {
            const Host = () => {
                const [open, setOpen] = useState(false);
                return (
                    <>
                        <button data-testid="trigger" onClick={() => setOpen(true)}>
                            open
                        </button>
                        <Modal open={open} onClose={() => setOpen(false)} typewriter={false}>
                            <button data-testid="inside">inside</button>
                        </Modal>
                    </>
                );
            };
            const user = setup();
            render(<Host />);
            const trigger = screen.getByTestId('trigger');
            await user.click(trigger);
            await waitFor(() => {
                expect(screen.getByTestId('inside')).toHaveFocus();
            });
            await user.keyboard('{Escape}');
            await waitFor(() => {
                expect(trigger).toHaveFocus();
            });
        });

        it('Tab 焦点陷阱：末尾元素 Tab 回到第一个', async () => {
            const user = setup();
            render(
                <Modal open typewriter={false} footer={null}>
                    <button data-testid="b1">b1</button>
                    <button data-testid="b2">b2</button>
                </Modal>
            );
            await waitFor(() => {
                expect(screen.getByTestId('b1')).toHaveFocus();
            });
            await user.tab();
            expect(screen.getByTestId('b2')).toHaveFocus();
            await user.tab();
            // 末尾再 Tab 应陷阱回首项
            expect(screen.getByTestId('b1')).toHaveFocus();
        });

        it('Shift+Tab 焦点陷阱：首项 Shift+Tab 回到末尾', async () => {
            const user = setup();
            render(
                <Modal open typewriter={false} footer={null}>
                    <button data-testid="b1">b1</button>
                    <button data-testid="b2">b2</button>
                </Modal>
            );
            await waitFor(() => {
                expect(screen.getByTestId('b1')).toHaveFocus();
            });
            await user.tab({ shift: true });
            expect(screen.getByTestId('b2')).toHaveFocus();
        });
    });

    describe('文本选区', () => {
        it('弹窗 chrome 不可选中（遮罩 / 标题 / 底部按钮区）', () => {
            render(
                <Modal open title="岛屿设置" typewriter={false}>
                    <p>正文内容</p>
                </Modal>
            );
            const dialog = screen.getByRole('dialog');
            const mask = dialog.parentElement!;
            const title = screen.getByText('岛屿设置');
            const footer = dialog.querySelector(`.${styles.footer}`)!;

            expect(getComputedStyle(mask).userSelect).toBe('none');
            expect(getComputedStyle(title).userSelect).toBe('none');
            expect(getComputedStyle(footer).userSelect).toBe('none');
        });

        it('内容区仍可选中（用户要能复制弹窗里的文字）', () => {
            render(
                <Modal open title="t" typewriter={false}>
                    <p>正文内容</p>
                </Modal>
            );
            const body = screen.getByRole('dialog').querySelector(`.${styles.body}`)!;
            expect(getComputedStyle(body).userSelect).toBe('text');
        });
    });

    it('同时挂载的嵌套弹层只有内层接管 Tab 和 Escape', async () => {
        const user = setup();
        const onClose = vi.fn();
        const Host = () => {
            const [open, setOpen] = useState(true);
            return (
                <Modal open typewriter={false} onClose={onClose}>
                    <button>外层按钮</button>
                    <Drawer open={open} onClose={() => setOpen(false)}>
                        <button>首项</button>
                        <button>末项</button>
                    </Drawer>
                </Modal>
            );
        };
        render(<Host />);
        const first = screen.getByRole('button', { name: '首项' });
        await waitFor(() => expect(first).toHaveFocus());
        await user.tab({ shift: true });
        expect(screen.getByRole('button', { name: '末项' })).toHaveFocus();
        await user.tab();
        expect(first).toHaveFocus();
        await user.keyboard('{Escape}');
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: '外层按钮' })).toHaveFocus();
        expect(document.body.style.overflow).toBe('hidden');
        await user.keyboard('{Escape}');
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('Suspense 隐藏内层弹窗期间，Tab 和 Escape 交给外层，恢复后由内层接管', async () => {
        const user = setup();
        const loading = deferred<void>();
        const outer = vi.fn();
        const inner = vi.fn();
        function Pause(): never {
            throw loading.promise;
        }
        const view = (suspended: boolean) => (
            <Modal open typewriter={false} onClose={outer} footer={null}>
                <button>外层首项</button>
                <button>外层末项</button>
                <Suspense fallback="加载中">
                    <Modal open typewriter={false} onClose={inner}>
                        <button>内层按钮</button>
                    </Modal>
                    {suspended && <Pause />}
                </Suspense>
            </Modal>
        );
        const { rerender } = render(view(false));
        rerender(view(true));
        expect(screen.getAllByRole('dialog')).toHaveLength(1);
        await user.click(screen.getByRole('button', { name: '外层末项' }));
        await user.tab();
        expect(screen.getByRole('button', { name: '外层首项' })).toHaveFocus();
        await user.keyboard('{Escape}');
        expect(outer).toHaveBeenCalledTimes(1);
        expect(inner).not.toHaveBeenCalled();
        rerender(view(false));
        await user.keyboard('{Escape}');
        expect(inner).toHaveBeenCalledTimes(1);
        expect(outer).toHaveBeenCalledTimes(1);
    });

    it('Suspense 隐藏唯一弹窗时释放滚动锁和键盘，恢复时重新加锁', async () => {
        const user = setup();
        const loading = deferred<void>();
        const onClose = vi.fn();
        function Pause(): never {
            throw loading.promise;
        }
        const fallback = (
            <>
                <button>重试</button>
                <button>返回</button>
            </>
        );
        const view = (suspended: boolean) => (
            <Suspense fallback={fallback}>
                <Modal open typewriter={false} onClose={onClose} />
                {suspended && <Pause />}
            </Suspense>
        );
        document.body.style.overflow = 'auto';
        const { rerender, unmount } = render(view(false));
        rerender(view(true));
        expect(document.body.style.overflow).toBe('auto');
        await user.click(screen.getByRole('button', { name: '重试' }));
        await user.tab();
        expect(screen.getByRole('button', { name: '返回' })).toHaveFocus();
        await user.keyboard('{Escape}');
        expect(onClose).not.toHaveBeenCalled();
        rerender(view(false));
        expect(document.body.style.overflow).toBe('hidden');
        unmount();
        expect(document.body.style.overflow).toBe('auto');
    });

    it('内层弹窗关闭后焦点回到抽屉内的触发器，重渲染不会改变层级', async () => {
        const user = setup();
        const closeDrawer = vi.fn();
        const Host = () => {
            const [open, setOpen] = useState(false);
            return (
                <Drawer open onClose={() => closeDrawer()}>
                    <button onClick={() => setOpen(true)}>打开弹窗</button>
                    <Modal open={open} typewriter={false} onClose={() => setOpen(false)}>
                        <button>弹窗内容</button>
                    </Modal>
                </Drawer>
            );
        };
        const { rerender } = render(<Host />);
        const opener = screen.getByRole('button', { name: '打开弹窗' });
        await user.click(opener);
        rerender(<Host />);
        await user.keyboard('{Escape}');
        expect(closeDrawer).not.toHaveBeenCalled();
        expect(opener).toHaveFocus();
        expect(screen.getAllByRole('dialog')).toHaveLength(1);
    });

    it('分页菜单避开弹窗内容裁剪，点击选项不会关闭弹窗', async () => {
        const user = setup();
        const onClose = vi.fn();
        render(
            <Modal open typewriter={false} onClose={onClose}>
                <Pagination total={100} showSizeChanger />
            </Modal>
        );
        await user.click(screen.getByRole('button', { name: /条\/页/ }));
        const dialog = screen.getByRole('dialog');
        expect(screen.getByRole('listbox').parentElement).toBe(dialog.parentElement);
        await user.click(screen.getByRole('option', { name: '20 条/页' }));
        expect(screen.getByRole('button', { name: /每页 20 条/ })).toBeInTheDocument();
        expect(onClose).not.toHaveBeenCalled();
    });

    it('Select 和分页下拉框消费的 Escape 不关闭 Modal', async () => {
        const user = setup();
        const onClose = vi.fn();
        render(
            <Modal open typewriter={false} onClose={onClose}>
                <Select options={[{ key: 'a', label: 'A' }]} />
                <Pagination total={100} showSizeChanger />
            </Modal>
        );
        for (const trigger of [screen.getByRole('combobox'), screen.getByRole('button', { name: /条\/页/ })]) {
            await user.click(trigger);
            expect(trigger).toHaveAttribute('aria-expanded', 'true');
            await user.keyboard('{Escape}');
            expect(onClose).not.toHaveBeenCalled();
            await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
        }
        await user.keyboard('{Escape}');
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('首个控件为 Upload 时跳过隐藏输入框，Tab 双向循环只包含可见控件', async () => {
        const user = setup();
        render(
            <Modal open typewriter={false} footer={null}>
                <Upload aria-label="上传" />
                <button>末项</button>
                <div style={{ display: 'none' }}>
                    <button>隐藏按钮</button>
                </div>
                <button style={{ visibility: 'hidden' }}>不可见按钮</button>
            </Modal>
        );
        const first = screen.getByRole('button', { name: '上传' });
        const last = screen.getByRole('button', { name: '末项' });
        expect(first).toHaveFocus();
        await user.tab({ shift: true });
        expect(last).toHaveFocus();
        await user.tab();
        expect(first).toHaveFocus();
    });

    it('图片预览独占键盘，关闭后恢复弹窗内焦点和外层滚动锁', async () => {
        const user = setup();
        const onClose = vi.fn();
        render(
            <Modal open typewriter={false} onClose={onClose}>
                <Image src="photo.png" alt="相册" />
            </Modal>
        );
        const opener = screen.getByRole('button', { name: '相册' });
        await user.click(opener);
        await user.tab();
        expect(screen.getByRole('button', { name: '关闭预览' })).toHaveFocus();
        await user.keyboard('{Escape}');
        expect(onClose).not.toHaveBeenCalled();
        expect(opener).toHaveFocus();
        expect(document.body.style.overflow).toBe('hidden');
    });

    it('关闭后恢复 body 原有的 overflow，而不是清空', () => {
        // 消费方常给 body 设置 overflow，统一写入 '' 会把页面样式抹掉
        document.body.style.overflow = 'auto';
        const { rerender } = render(
            <Modal open typewriter={false}>
                content
            </Modal>
        );
        expect(document.body.style.overflow).toBe('hidden');
        rerender(
            <Modal open={false} typewriter={false}>
                content
            </Modal>
        );
        expect(document.body.style.overflow).toBe('auto');
    });

    it('嵌套浮层：抽屉里的弹窗关掉后，抽屉仍锁着背景滚动', () => {
        // 旧实现里 Modal 的 cleanup 会把 body.overflow 抹成 ''，
        // 于是外层抽屉还开着，页面却已经能滚了
        const { rerender } = render(
            <Drawer open placement="right">
                <Modal open typewriter={false}>
                    content
                </Modal>
            </Drawer>
        );
        expect(document.body.style.overflow).toBe('hidden');

        rerender(
            <Drawer open placement="right">
                <Modal open={false} typewriter={false}>
                    content
                </Modal>
            </Drawer>
        );
        expect(document.body.style.overflow).toBe('hidden');

        rerender(
            <Drawer open={false} placement="right">
                <Modal open={false} typewriter={false}>
                    content
                </Modal>
            </Drawer>
        );
        expect(document.body.style.overflow).not.toBe('hidden');
    });
});
