import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { setup } from '@test/utils';
import { Image } from './Image';
import styles from './image.module.less';

describe('Image', () => {
    it('预览期间关闭 preview 立即释放滚动锁，重新启用时不会自动弹出', async () => {
        const user = setup();
        document.body.style.overflow = 'auto';
        const { rerender } = render(<Image src="photo.png" alt="相册" />);
        await user.click(screen.getByRole('button'));
        expect(document.body.style.overflow).toBe('hidden');
        rerender(<Image src="photo.png" alt="相册" preview={false} />);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(document.body.style.overflow).toBe('auto');
        rerender(<Image src="photo.png" alt="相册" />);
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    // 用 beforeEach 而不是 afterEach 清 body.overflow：RTL 的自动清理（卸载）会把
    // overflow 还原成加锁前保存的值，而它跑在 afterEach 之后 —— afterEach 里清空会被覆盖。
    beforeEach(() => {
        document.body.style.overflow = '';
    });

    it('渲染 img 并透传 src / alt', () => {
        render(<Image src="photo.png" alt="岛屿风景" />);
        const img = screen.getByRole('img', { name: '岛屿风景' });
        expect(img).toHaveAttribute('src', 'photo.png');
    });

    it('默认相框类名（圆角与边框来自样式表）', () => {
        const { container } = render(<Image src="photo.png" alt="x" />);
        const frame = container.firstChild as HTMLElement;
        expect(frame).toHaveClass(styles.image);
    });

    it('width / height 生效', () => {
        const { container } = render(<Image src="photo.png" alt="x" width={200} height={120} />);
        const frame = container.firstChild as HTMLElement;
        expect(frame).toHaveStyle({ width: '200px', height: '120px' });
    });

    it('color 应用对应调色板类名（非 white 时，仅 bordered 生效）', () => {
        const { container } = render(<Image src="photo.png" alt="x" color="app-pink" variant="bordered" />);
        expect(container.firstChild).toHaveClass(styles['image-app-pink']);
        // default 类型不应用色板背景
        const { container: def } = render(<Image src="photo.png" alt="x" color="app-pink" variant="default" />);
        expect(def.firstChild).not.toHaveClass(styles['image-app-pink']);
    });

    it('未传 color 或 color=white 时不添加调色板类（默认白色）', () => {
        const { container } = render(<Image src="photo.png" alt="x" />);
        expect(container.firstChild).not.toHaveClass(styles['image-app-pink']);
        expect(container.firstChild).not.toHaveClass(styles['image-default']);
        const { container: white } = render(<Image src="photo.png" alt="x" color="white" />);
        expect(white.firstChild).not.toHaveClass(styles['image-default']);
    });

    it('color=default 应用奶油色类（仅 bordered 生效）', () => {
        const { container } = render(<Image src="photo.png" alt="x" color="default" variant="bordered" />);
        expect(container.firstChild).toHaveClass(styles['image-default']);
        const { container: def } = render(<Image src="photo.png" alt="x" color="default" variant="default" />);
        expect(def.firstChild).not.toHaveClass(styles['image-default']);
    });

    it('stamp 变体应用邮票齿孔类，且不叠加色板背景', () => {
        const { container } = render(<Image src="photo.png" alt="x" variant="stamp" color="app-pink" />);
        expect(container.firstChild).toHaveClass(styles['variant-stamp']);
        expect(container.firstChild).not.toHaveClass(styles['image-app-pink']);
        expect(container.firstChild).not.toHaveClass(styles['variant-default']);
    });

    it('lazy 映射为原生 loading="lazy"', () => {
        render(<Image src="photo.png" alt="x" lazy />);
        expect(screen.getByRole('img')).toHaveAttribute('loading', 'lazy');
    });

    it('onLoad 触发后应用加载完成类', () => {
        const onLoad = vi.fn();
        const { container } = render(<Image src="photo.png" alt="x" onLoad={onLoad} />);
        fireEvent.load(screen.getByRole('img'));
        expect(onLoad).toHaveBeenCalledTimes(1);
        expect(container.firstChild).toHaveClass(styles.loaded);
    });

    it('onError：加载失败时显示错误占位', () => {
        const onError = vi.fn();
        const { container } = render(<Image src="broken.png" alt="坏图" onError={onError} />);
        fireEvent.error(screen.getByRole('img'));
        expect(onError).toHaveBeenCalledTimes(1);
        expect(container.firstChild).toHaveClass(styles.error);
        expect(screen.getByText('图片加载失败')).toBeInTheDocument();
        expect(container.firstChild).toHaveAttribute('aria-label', '坏图');
    });

    it('应用 className 与 style', () => {
        const { container } = render(<Image src="photo.png" alt="x" className="my-img" style={{ margin: 4 }} />);
        expect(container.firstChild).toHaveClass('my-img');
        expect(container.firstChild).toHaveStyle({ margin: '4px' });
    });

    it('preview 默认开启：未传 preview 也可点击预览', async () => {
        const user = setup();
        render(<Image src="photo.png" alt="默认预览" />);
        await user.click(screen.getByRole('button', { name: /默认预览/ }));
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('preview：点击图片打开大图预览', async () => {
        const user = setup();
        render(<Image src="photo.png" alt="预览图" preview />);
        await user.click(screen.getByRole('button', { name: /预览图/ }));
        expect(screen.getByRole('dialog', { name: /查看图片：预览图/ })).toBeInTheDocument();
    });

    it('preview：点击关闭按钮关闭预览', async () => {
        const user = setup();
        render(<Image src="photo.png" alt="预览图" preview />);
        await user.click(screen.getByRole('button', { name: /预览图/ }));
        await user.click(screen.getByRole('button', { name: '关闭预览' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('preview：按 ESC 关闭预览', async () => {
        const user = setup();
        render(<Image src="photo.png" alt="预览图" preview />);
        await user.click(screen.getByRole('button', { name: /预览图/ }));
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('preview：大图占满屏幕时关闭按钮贴到视口右上角，不再压在图上', async () => {
        const user = setup();
        // jsdom 没有布局，offsetWidth 恒为 0 —— 用原型 getter 模拟「大图几乎铺满视口」
        const originalWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
        Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
            configurable: true,
            get: () => 900,
        });
        const originalInner = window.innerWidth;
        Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1000 });
        try {
            render(<Image src="photo.png" alt="预览图" preview />);
            await user.click(screen.getByRole('button', { name: /预览图/ }));
            expect(screen.getByRole('button', { name: '关闭预览' })).toHaveClass(styles.closeBtnCorner);
        } finally {
            if (originalWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalWidth);
            else Reflect.deleteProperty(HTMLElement.prototype, 'offsetWidth');
            Object.defineProperty(window, 'innerWidth', {
                configurable: true,
                writable: true,
                value: originalInner,
            });
        }
    });

    it('preview：大图没占满屏幕时关闭按钮仍留在图片上', async () => {
        const user = setup();
        const originalWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
        Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
            configurable: true,
            get: () => 300,
        });
        const originalInner = window.innerWidth;
        Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1000 });
        try {
            render(<Image src="photo.png" alt="预览图" preview />);
            await user.click(screen.getByRole('button', { name: /预览图/ }));
            expect(screen.getByRole('button', { name: '关闭预览' })).not.toHaveClass(styles.closeBtnCorner);
        } finally {
            if (originalWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalWidth);
            else Reflect.deleteProperty(HTMLElement.prototype, 'offsetWidth');
            Object.defineProperty(window, 'innerWidth', {
                configurable: true,
                writable: true,
                value: originalInner,
            });
        }
    });

    it('preview：点击遮罩空白处关闭预览', async () => {
        const user = setup();
        render(<Image src="photo.png" alt="预览图" preview />);
        await user.click(screen.getByRole('button', { name: /预览图/ }));
        await user.click(screen.getByRole('dialog').parentElement as HTMLElement);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('preview：打开时锁住背景滚动，关闭后还原', async () => {
        const user = setup();
        document.body.style.overflow = 'scroll';
        render(<Image src="photo.png" alt="预览图" preview />);
        await user.click(screen.getByRole('button', { name: /预览图/ }));
        expect(document.body.style.overflow).toBe('hidden');
        await user.click(screen.getByRole('button', { name: '关闭预览' }));
        expect(document.body.style.overflow).toBe('scroll');
    });

    it('preview：加载失败时不渲染预览按钮', () => {
        render(<Image src="broken.png" alt="坏图" preview />);
        fireEvent.error(screen.getByRole('img'));
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
        expect(screen.getByText('图片加载失败')).toBeInTheDocument();
    });
});
