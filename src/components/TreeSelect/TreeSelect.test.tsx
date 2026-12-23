import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { setup } from '@test/utils';
import { TreeSelect, type TreeSelectNode, type TreeSelectValue } from './TreeSelect';
import styles from './tree-select.module.less';

const treeData: TreeSelectNode[] = [
    {
        key: 'fruit',
        label: '水果',
        children: [
            { key: 'apple', label: '苹果' },
            { key: 'banana', label: '香蕉' },
            { key: 'pear', label: '梨', disabled: true },
        ],
    },
    {
        key: 'flower',
        label: '花朵',
        selectable: false,
        children: [
            { key: 'rose', label: '玫瑰' },
            { key: 'tulip', label: '郁金香' },
        ],
    },
    { key: 'leaf', label: '叶子' },
];

const getTrigger = () => document.querySelector(`.${styles.trigger}`) as HTMLElement;
const getWrapper = () => document.querySelector(`.${styles.wrapper}`) as HTMLElement;

describe('TreeSelect', () => {
    it('未选中时显示 placeholder，已选中时显示节点文案', () => {
        const { rerender } = render(<TreeSelect treeData={treeData} value="" placeholder="请选择植物" />);
        expect(screen.getByText('请选择植物')).toBeInTheDocument();
        rerender(<TreeSelect treeData={treeData} value="apple" />);
        expect(screen.getByText('苹果')).toBeInTheDocument();
    });

    it('点击展开后只显示顶层节点，展开父节点后显示子节点', async () => {
        const user = setup();
        const onExpand = vi.fn();
        render(<TreeSelect treeData={treeData} onExpand={onExpand} aria-label="植物" />);
        await user.click(getTrigger());
        expect(screen.getByRole('tree', { name: '植物' })).toBeInTheDocument();
        expect(screen.getByRole('treeitem', { name: '水果' })).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('treeitem', { name: '苹果' })).not.toBeInTheDocument();

        const switcher = screen
            .getByRole('treeitem', { name: '水果' })
            .querySelector(`.${styles.switcher}`) as HTMLElement;
        await user.click(switcher);
        expect(onExpand).toHaveBeenCalledWith(['fruit']);
        expect(screen.getByRole('treeitem', { name: '水果' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('treeitem', { name: '苹果' })).toHaveAttribute('aria-level', '2');
    });

    it('treeDefaultExpandAll 默认展开全部，defaultExpandedKeys 只展开指定节点', async () => {
        const user = setup();
        const { rerender } = render(<TreeSelect treeData={treeData} treeDefaultExpandAll />);
        await user.click(getTrigger());
        expect(screen.getByRole('treeitem', { name: '玫瑰' })).toBeInTheDocument();
        await user.click(getTrigger());

        rerender(<TreeSelect key="expanded" treeData={treeData} defaultExpandedKeys={['fruit']} />);
        await user.click(getTrigger());
        expect(screen.getByRole('treeitem', { name: '苹果' })).toBeInTheDocument();
        expect(screen.queryByRole('treeitem', { name: '玫瑰' })).not.toBeInTheDocument();
    });

    it('受控 expandedKeys 不自行改变展开状态，只回调 onExpand', async () => {
        const user = setup();
        const onExpand = vi.fn();
        render(<TreeSelect treeData={treeData} expandedKeys={[]} onExpand={onExpand} />);
        await user.click(getTrigger());
        const switcher = screen
            .getByRole('treeitem', { name: '水果' })
            .querySelector(`.${styles.switcher}`) as HTMLElement;
        await user.click(switcher);
        expect(onExpand).toHaveBeenCalledWith(['fruit']);
        expect(screen.queryByRole('treeitem', { name: '苹果' })).not.toBeInTheDocument();
    });

    it('单选点击子节点回调 key 与文案并收起面板', async () => {
        const user = setup();
        const onChange = vi.fn();
        render(<TreeSelect treeData={treeData} defaultExpandedKeys={['fruit']} onChange={onChange} />);
        await user.click(getTrigger());
        await user.click(screen.getByRole('treeitem', { name: '香蕉' }));
        expect(onChange).toHaveBeenCalledWith('banana', ['香蕉']);
        expect(screen.queryByRole('tree')).not.toBeInTheDocument();
        expect(screen.getByText('香蕉')).toBeInTheDocument();
    });

    it('selectable 为 false 的节点点击只展开，不触发 onChange', async () => {
        const user = setup();
        const onChange = vi.fn();
        render(<TreeSelect treeData={treeData} onChange={onChange} />);
        await user.click(getTrigger());
        await user.click(screen.getByRole('treeitem', { name: '花朵' }));
        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByRole('treeitem', { name: '玫瑰' })).toBeInTheDocument();
    });

    it('禁用节点不可选，整体 disabled 时不能展开', async () => {
        const user = setup();
        const onChange = vi.fn();
        const { rerender } = render(
            <TreeSelect treeData={treeData} defaultExpandedKeys={['fruit']} onChange={onChange} />
        );
        await user.click(getTrigger());
        expect(screen.getByRole('treeitem', { name: '梨' })).toHaveAttribute('aria-disabled', 'true');
        await user.click(screen.getByRole('treeitem', { name: '梨' }));
        expect(onChange).not.toHaveBeenCalled();

        rerender(<TreeSelect key="disabled" treeData={treeData} disabled value="apple" />);
        await user.click(getTrigger());
        expect(screen.queryByRole('tree')).not.toBeInTheDocument();
        expect(getTrigger()).toHaveAttribute('aria-disabled', 'true');
    });

    it('multiple 点击切换选中且保持面板展开', async () => {
        const user = setup();
        const onChange = vi.fn();
        render(<TreeSelect treeData={treeData} multiple defaultExpandedKeys={['fruit']} onChange={onChange} />);
        await user.click(getTrigger());
        await user.click(screen.getByRole('treeitem', { name: '苹果' }));
        expect(onChange).toHaveBeenLastCalledWith(['apple'], ['苹果']);
        expect(screen.getByRole('tree')).toHaveAttribute('aria-multiselectable', 'true');
        await user.click(screen.getByRole('treeitem', { name: '香蕉' }));
        expect(onChange).toHaveBeenLastCalledWith(['apple', 'banana'], ['苹果', '香蕉']);
        await user.click(screen.getByRole('treeitem', { name: '苹果' }));
        expect(onChange).toHaveBeenLastCalledWith(['banana'], ['香蕉']);
        expect(screen.getByRole('tree')).toBeInTheDocument();
    });

    it('treeCheckable 勾选父节点级联子节点，禁用子节点不进入 value', async () => {
        const user = setup();
        const onChange = vi.fn();
        render(<TreeSelect treeData={treeData} treeCheckable defaultExpandedKeys={['fruit']} onChange={onChange} />);
        await user.click(getTrigger());
        await user.click(screen.getByRole('treeitem', { name: '水果' }));
        expect(onChange).toHaveBeenCalledWith(expect.arrayContaining(['fruit', 'apple', 'banana']), ['水果']);
        expect(onChange.mock.calls[0][0]).not.toContain('pear');
        expect(screen.getByRole('treeitem', { name: '水果' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByText('水果', { selector: `.${styles.value}` })).toBeInTheDocument();
    });

    it('treeCheckable 部分勾选时父节点为半选，补齐后父节点进入 value', async () => {
        const user = setup();
        const onChange = vi.fn();
        render(
            <TreeSelect
                treeData={treeData}
                treeCheckable
                defaultValue={['apple']}
                defaultExpandedKeys={['fruit']}
                onChange={onChange}
            />
        );
        expect(screen.getByText('苹果')).toBeInTheDocument();
        await user.click(getTrigger());
        expect(screen.getByRole('treeitem', { name: '水果' })).toHaveAttribute('aria-checked', 'mixed');
        await user.click(screen.getByRole('treeitem', { name: '香蕉' }));
        expect(onChange).toHaveBeenCalledWith(expect.arrayContaining(['apple', 'banana', 'fruit']), ['水果']);
        expect(screen.getByRole('treeitem', { name: '水果' })).toHaveAttribute('aria-checked', 'true');
        await user.click(screen.getByRole('treeitem', { name: '苹果' }));
        expect(onChange).toHaveBeenLastCalledWith(['banana'], ['香蕉']);
        expect(screen.getByRole('treeitem', { name: '水果' })).toHaveAttribute('aria-checked', 'mixed');
    });

    it('showSearch 过滤保留祖先并自动展开命中路径，无结果显示空态', async () => {
        const user = setup();
        const onSearch = vi.fn();
        render(<TreeSelect treeData={treeData} showSearch onSearch={onSearch} placeholder="搜索植物" />);
        const input = screen.getByRole('combobox');
        await user.click(input);
        await user.type(input, '玫');
        expect(onSearch).toHaveBeenLastCalledWith('玫');
        expect(screen.getByRole('treeitem', { name: '花朵' })).toBeInTheDocument();
        expect(screen.getByRole('treeitem', { name: '玫瑰' })).toBeInTheDocument();
        expect(screen.queryByRole('treeitem', { name: '苹果' })).not.toBeInTheDocument();

        await user.clear(input);
        await user.type(input, '不存在');
        expect(screen.getByRole('treeitem', { name: '暂无数据' })).toHaveAttribute('aria-disabled', 'true');
    });

    it('filterTreeNode 传 false 时不按搜索词过滤', async () => {
        const user = setup();
        render(<TreeSelect treeData={treeData} showSearch filterTreeNode={false} treeDefaultExpandAll />);
        const input = screen.getByRole('combobox');
        await user.type(input, '玫');
        expect(screen.getByRole('treeitem', { name: '苹果' })).toBeInTheDocument();
        expect(screen.getByRole('treeitem', { name: '玫瑰' })).toBeInTheDocument();
    });

    it('allowClear 悬停显示清除按钮，清空后回调 onChange 与 onClear', async () => {
        const user = setup();
        const onChange = vi.fn();
        const onClear = vi.fn();
        render(
            <TreeSelect
                treeData={treeData}
                multiple
                defaultValue={['apple', 'banana']}
                allowClear
                onChange={onChange}
                onClear={onClear}
            />
        );
        expect(screen.queryByRole('button', { name: '清除' })).not.toBeInTheDocument();
        act(() => fireEvent.mouseEnter(getWrapper()));
        await user.click(screen.getByRole('button', { name: '清除' }));
        expect(onChange).toHaveBeenCalledWith([], []);
        expect(onClear).toHaveBeenCalledTimes(1);
        expect(screen.getByText('请选择')).toBeInTheDocument();
    });

    it('键盘方向键移动与展开收起，Enter 选中，Esc 收起', async () => {
        const user = setup();
        const onChange = vi.fn();
        render(<TreeSelect treeData={treeData} onChange={onChange} aria-label="植物" />);
        const trigger = screen.getByRole('combobox', { name: '植物' });
        act(() => trigger.focus());
        await user.keyboard('{ArrowDown}');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(trigger.getAttribute('aria-activedescendant')).toBe(screen.getByRole('treeitem', { name: '水果' }).id);
        await user.keyboard('{ArrowRight}');
        expect(screen.getByRole('treeitem', { name: '苹果' })).toBeInTheDocument();
        await user.keyboard('{ArrowRight}');
        expect(trigger.getAttribute('aria-activedescendant')).toBe(screen.getByRole('treeitem', { name: '苹果' }).id);
        await user.keyboard('{ArrowDown}');
        expect(trigger.getAttribute('aria-activedescendant')).toBe(screen.getByRole('treeitem', { name: '香蕉' }).id);
        await user.keyboard('{ArrowLeft}');
        expect(trigger.getAttribute('aria-activedescendant')).toBe(screen.getByRole('treeitem', { name: '水果' }).id);
        await user.keyboard('{ArrowLeft}');
        expect(screen.queryByRole('treeitem', { name: '苹果' })).not.toBeInTheDocument();
        await user.keyboard('{End}');
        expect(trigger.getAttribute('aria-activedescendant')).toBe(screen.getByRole('treeitem', { name: '叶子' }).id);
        await user.keyboard('{Home}{ArrowDown}{ArrowDown}{Enter}');
        expect(onChange).toHaveBeenCalledWith('leaf', ['叶子']);
        expect(trigger).toHaveAttribute('aria-expanded', 'false');

        await user.keyboard('{ArrowDown}{Escape}');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('tree')).not.toBeInTheDocument();
    });

    it('受控 open 与 onOpenChange 同步，defaultOpen 初始展开', async () => {
        const user = setup();
        const Host = () => {
            const [open, setOpen] = useState(false);
            const [value, setValue] = useState<TreeSelectValue>('');
            return (
                <TreeSelect treeData={treeData} open={open} onOpenChange={setOpen} value={value} onChange={setValue} />
            );
        };
        const { rerender } = render(<Host />);
        await user.click(getTrigger());
        expect(screen.getByRole('tree')).toBeInTheDocument();

        rerender(<TreeSelect key="default-open" treeData={treeData} defaultOpen />);
        expect(screen.getByRole('tree')).toBeInTheDocument();
    });

    it('空 treeData 展开后显示空态，className 与 style 透传到根节点', async () => {
        const user = setup();
        const { container } = render(
            <TreeSelect
                treeData={[]}
                className="consumer-tree-select"
                style={{ width: 260 }}
                notFoundContent="没有节点"
            />
        );
        expect(container.querySelector('.consumer-tree-select')).toHaveStyle({ width: '260px' });
        await user.click(getTrigger());
        expect(screen.getByRole('treeitem', { name: '没有节点' })).toBeInTheDocument();
    });

    it('variant game 仍可展开和选中', async () => {
        const user = setup();
        const onChange = vi.fn();
        render(<TreeSelect treeData={treeData} variant="game" onChange={onChange} />);
        await user.click(getTrigger());
        await user.click(screen.getByRole('treeitem', { name: '叶子' }));
        expect(onChange).toHaveBeenCalledWith('leaf', ['叶子']);
    });
});
