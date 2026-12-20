import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { setup } from '@test/utils';
import { Button } from './Button';
import styles from './button.module.less';

describe('Button', () => {
    it('渲染 children 文案', () => {
        render(<Button>OK</Button>);
        expect(screen.getByRole('button', { name: 'OK' })).toBeInTheDocument();
    });

    it('应用 type / size / 状态相关类', () => {
        render(
            <Button type="primary" size="large" danger ghost block loading>
                OK
            </Button>
        );
        const btn = screen.getByRole('button');
        expect(btn).toHaveClass(styles['btn-primary']);
        expect(btn).toHaveClass(styles['btn-large']);
        expect(btn).toHaveClass(styles['btn-danger']);
        expect(btn).toHaveClass(styles['btn-ghost']);
        expect(btn).toHaveClass(styles['btn-block']);
        expect(btn).toHaveClass(styles['btn-loading']);
    });

    it('htmlType 默认 button，可改为 submit', () => {
        const { rerender } = render(<Button>x</Button>);
        expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
        rerender(<Button htmlType="submit">x</Button>);
        expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
    });

    it('disabled 禁用且阻止点击回调', async () => {
        const user = setup();
        const onClick = vi.fn();
        render(
            <Button disabled onClick={onClick}>
                x
            </Button>
        );
        const btn = screen.getByRole('button');
        expect(btn).toBeDisabled();
        await user.click(btn);
        expect(onClick).not.toHaveBeenCalled();
    });

    it('点击触发 onClick', async () => {
        const user = setup();
        const onClick = vi.fn();
        render(<Button onClick={onClick}>x</Button>);
        await user.click(screen.getByRole('button'));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('icon 在非 loading 时渲染，loading 时不渲染图标', () => {
        const { rerender } = render(<Button icon={<i data-testid="ic" />}>x</Button>);
        expect(screen.getByTestId('ic')).toBeInTheDocument();
        rerender(
            <Button icon={<i data-testid="ic" />} loading>
                x
            </Button>
        );
        expect(screen.queryByTestId('ic')).not.toBeInTheDocument();
    });

    it('loading 时渲染旋转的 Donut 图标', () => {
        const { container, rerender } = render(<Button>x</Button>);
        expect(container.querySelector(`.${styles['btn-loading-icon']}`)).toBeNull();
        rerender(<Button loading>x</Button>);
        expect(container.querySelector(`.${styles['btn-loading-icon']}`)).toBeInTheDocument();
    });

    // ---------- 补充测试 ----------

    it('无 icon 时不渲染 btn-icon span', () => {
        const { container } = render(<Button>x</Button>);
        expect(container.querySelector(`.${styles['btn-icon']}`)).toBeNull();
    });

    it('children 为空时只渲染 button 容器', () => {
        const { container } = render(<Button />);
        const btn = container.querySelector('button');
        expect(btn).toBeInTheDocument();
        expect(btn?.textContent).toBe('');
    });

    it('children 与 icon 同时渲染（顺序：icon 在前）', () => {
        const { container } = render(
            <Button icon={<i data-testid="ic" />}>
                <span data-testid="txt">label</span>
            </Button>
        );
        const btn = container.querySelector('button')!;
        expect(btn.children[0].contains(screen.getByTestId('ic'))).toBe(true);
        expect(btn.children[1].contains(screen.getByTestId('txt'))).toBe(true);
    });

    it('htmlType=reset 渲染原生 reset 类型', () => {
        render(<Button htmlType="reset">x</Button>);
        expect(screen.getByRole('button')).toHaveAttribute('type', 'reset');
    });

    it('type 全部枚举（primary / default / dashed / text / link）', () => {
        const types: Array<'primary' | 'default' | 'dashed' | 'text' | 'link'> = [
            'primary',
            'default',
            'dashed',
            'text',
            'link',
        ];
        for (const t of types) {
            const { unmount } = render(<Button type={t}>x</Button>);
            expect(screen.getByRole('button')).toHaveClass(styles[`btn-${t}`]);
            unmount();
        }
    });

    it('size 全部枚举（small / middle / large）', () => {
        const sizes: Array<'small' | 'middle' | 'large'> = ['small', 'middle', 'large'];
        for (const s of sizes) {
            const { unmount } = render(<Button size={s}>x</Button>);
            expect(screen.getByRole('button')).toHaveClass(styles[`btn-${s}`]);
            unmount();
        }
    });

    it('danger / ghost / block / loading 单独应用', () => {
        const { rerender } = render(<Button danger>x</Button>);
        expect(screen.getByRole('button')).toHaveClass(styles['btn-danger']);
        rerender(<Button ghost>x</Button>);
        expect(screen.getByRole('button')).toHaveClass(styles['btn-ghost']);
        rerender(<Button block>x</Button>);
        expect(screen.getByRole('button')).toHaveClass(styles['btn-block']);
        rerender(<Button loading>x</Button>);
        expect(screen.getByRole('button')).toHaveClass(styles['btn-loading']);
    });

    it('键盘 Enter 触发 onClick', async () => {
        const user = setup();
        const onClick = vi.fn();
        render(<Button onClick={onClick}>x</Button>);
        screen.getByRole('button').focus();
        await user.keyboard('{Enter}');
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('键盘 Space 触发 onClick', async () => {
        const user = setup();
        const onClick = vi.fn();
        render(<Button onClick={onClick}>x</Button>);
        screen.getByRole('button').focus();
        await user.keyboard(' ');
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('disabled 状态禁用键盘 Enter 触发', async () => {
        const user = setup();
        const onClick = vi.fn();
        render(
            <Button disabled onClick={onClick}>
                x
            </Button>
        );
        screen.getByRole('button').focus();
        await user.keyboard('{Enter}');
        expect(onClick).not.toHaveBeenCalled();
    });

    it('loading 期间阻止点击、键盘激活和提交，结束后可再次提交', async () => {
        const user = setup();
        const onClick = vi.fn();
        const onSubmit = vi.fn((e) => e.preventDefault());
        const view = (loading: boolean) => (
            <form onSubmit={onSubmit}>
                <Button loading={loading} htmlType="submit" onClick={onClick}>
                    提交
                </Button>
            </form>
        );
        const { rerender } = render(view(false));
        const button = screen.getByRole('button');
        button.focus();
        rerender(view(true));
        await user.keyboard('{Enter} ');
        button.click();
        expect(button).toBeDisabled();
        expect(onClick).not.toHaveBeenCalled();
        expect(onSubmit).not.toHaveBeenCalled();
        rerender(view(false));
        await user.click(button);
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('className / style / data-* 透传到原生 button', () => {
        render(
            <Button className="custom" style={{ padding: 10 }} data-testid="b" aria-label="go">
                x
            </Button>
        );
        const btn = screen.getByTestId('b');
        expect(btn).toHaveClass('custom');
        expect(btn).toHaveStyle({ padding: '10px' });
        expect(btn).toHaveAttribute('aria-label', 'go');
    });

    it('onClick 接收原生 MouseEvent 参数', async () => {
        const user = setup();
        const onClick = vi.fn();
        render(<Button onClick={onClick}>x</Button>);
        await user.click(screen.getByRole('button'));
        expect(onClick.mock.calls[0][0]).toBeInstanceOf(Object);
        expect(onClick.mock.calls[0][0].type).toBe('click');
    });

    // a11y 契约：按钮必须拥有可访问名（无参 = 仅断言存在可访问名，不校验具体文本）
    it('按钮文本作为可访问名（toHaveAccessibleName 不传参数）', () => {
        render(<Button>保存</Button>);
        const btn = screen.getByRole('button', { name: '保存' });
        // 不传参数表示只断言"有可访问名"，不查具体值
        expect(btn).toHaveAccessibleName();
    });
});
