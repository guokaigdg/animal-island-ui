import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { setup } from '@test/utils';
import { Select, type SelectOption } from './Select';
import styles from './select.module.less';

const options: SelectOption[] = [
    { key: 'a', label: 'Apple' },
    { key: 'b', label: 'Banana' },
    { key: 'c', label: 'Cherry' },
];

const Host = ({
    onChange,
    initial = '',
    disabled,
}: {
    onChange?: (k: string) => void;
    initial?: string;
    disabled?: boolean;
}) => {
    const [v, setV] = useState(initial);
    return (
        <Select
            options={options}
            value={v}
            disabled={disabled}
            onChange={(k) => {
                setV(k);
                onChange?.(k);
            }}
        />
    );
};

describe('Select', () => {
    it('未选中时显示 placeholder', () => {
        render(<Select options={options} value="" onChange={() => {}} placeholder="请选择" />);
        expect(screen.getByText('请选择')).toBeInTheDocument();
    });

    it('已选中时显示对应 label', () => {
        render(<Select options={options} value="b" onChange={() => {}} />);
        expect(screen.getByText('Banana')).toBeInTheDocument();
    });

    it('非受控：defaultValue 生效，选择后自行更新并回调 onChange', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Select options={options} defaultValue="b" onChange={onChange} />);
        expect(screen.getByText('Banana')).toBeInTheDocument();

        const trigger = document.querySelector(`.${styles.trigger}`) as HTMLElement;
        await user.click(trigger);
        await user.click(screen.getByText('Cherry'));

        expect(onChange).toHaveBeenCalledWith('c');
        expect(screen.getByText('Cherry')).toBeInTheDocument();
    });

    it('className 与 style 透传到外层容器', () => {
        const { container } = render(
            <Select options={options} value="" onChange={() => {}} className="consumer-select" style={{ width: 240 }} />
        );
        const wrapper = container.querySelector('.consumer-select') as HTMLElement;
        expect(wrapper).toBeInTheDocument();
        expect(wrapper).toHaveStyle({ width: '240px' });
    });

    it('点击 trigger 展开下拉，再次点击折叠', async () => {
        const user = userEvent.setup();
        render(<Select options={options} value="" onChange={() => {}} />);
        expect(screen.queryByText('Apple')).not.toBeInTheDocument();
        const trigger = document.querySelector(`.${styles.trigger}`) as HTMLElement;
        await user.click(trigger);
        expect(screen.getByText('Apple')).toBeInTheDocument();
        expect(screen.getByText('Cherry')).toBeInTheDocument();
        await user.click(trigger);
        expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });

    it('选择某项 → 触发 onChange 并关闭下拉', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Host onChange={onChange} />);
        const trigger = document.querySelector(`.${styles.trigger}`) as HTMLElement;
        await user.click(trigger);
        await user.click(screen.getByText('Apple'));
        expect(onChange).toHaveBeenCalledWith('a');
    });

    it('disabled 时点击 trigger 不展开下拉', async () => {
        const user = userEvent.setup();
        render(<Host disabled />);
        const trigger = document.querySelector(`.${styles.trigger}`) as HTMLElement;
        await user.click(trigger);
        expect(screen.queryByText('Apple')).not.toBeInTheDocument();
        expect(trigger.parentElement).toHaveClass(styles.disabled);
    });

    it('点击外部区域关闭下拉', async () => {
        const user = userEvent.setup();
        render(
            <div>
                <Select options={options} value="" onChange={() => {}} />
                <button data-testid="outside">outside</button>
            </div>
        );
        const trigger = document.querySelector(`.${styles.trigger}`) as HTMLElement;
        await user.click(trigger);
        expect(screen.getByText('Apple')).toBeInTheDocument();
        await user.click(screen.getByTestId('outside'));
        expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });

    it('鼠标移入/移出选项 → 切换 hovered 样式', async () => {
        const user = userEvent.setup();
        render(<Host />);
        const trigger = document.querySelector(`.${styles.trigger}`) as HTMLElement;
        await user.click(trigger);
        const dropdownEl = document.querySelector(`.${styles.dropdown}`) as HTMLElement;
        const banana = Array.from(dropdownEl.querySelectorAll(`.${styles.option}`)).find((el) =>
            el.textContent?.includes('Banana')
        ) as HTMLElement;
        const weightBefore = getComputedStyle(banana).fontWeight;
        await user.hover(banana);
        const weightAfter = getComputedStyle(banana).fontWeight;
        expect(weightAfter).toBe('700');
        expect(weightBefore).not.toBe(weightAfter);
        await user.unhover(banana);
    });

    it('当前选中项带 active 类 + 渲染 pillBar', async () => {
        const user = userEvent.setup();
        render(<Host initial="b" />);
        const trigger = document.querySelector(`.${styles.trigger}`) as HTMLElement;
        await user.click(trigger);
        const dropdownEl = document.querySelector(`.${styles.dropdown}`) as HTMLElement;
        const banana = Array.from(dropdownEl.querySelectorAll(`.${styles.option}`)).find((el) =>
            el.textContent?.includes('Banana')
        ) as HTMLElement;
        expect(banana).toHaveClass(styles.active);
        expect(banana.querySelector(`.${styles.pillBar}`)).toBeInTheDocument();
    });

    describe('定位策略', () => {
        afterEach(() => {
            vi.restoreAllMocks();
            vi.unstubAllGlobals();
        });

        const openAt = async (x: number, y: number, variant: 'default' | 'game' = 'default') => {
            vi.stubGlobal('innerWidth', 600);
            vi.stubGlobal('innerHeight', 480);
            vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(160);
            vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(180);
            const { container } = render(<Select options={options} variant={variant} />);
            const trigger = screen.getByRole('combobox');
            const rect = vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(x, y, 100, 40));
            await setup().click(trigger);
            const dropdown = screen.getByRole('listbox');
            expect(container).not.toContainElement(dropdown);
            const layer = dropdown.parentElement!;
            expect(layer.style.position).toBe('fixed');
            return { layer, rect, container };
        };

        it('默认在触发区下方按实际宽度居中，滚动后翻到上方并避开右边缘', async () => {
            const { layer, rect, container } = await openAt(200, 100);
            expect(layer).toHaveStyle({ left: '170px', top: '146px' });

            rect.mockReturnValue(new DOMRect(500, 400, 100, 40));
            container.dispatchEvent(new Event('scroll'));
            expect(layer).toHaveStyle({ left: '440px', top: '214px' });
        });

        it('上下空间都不足时在较宽裕的一侧滚动，窗口变大后解除限高', async () => {
            const { layer } = await openAt(0, 155);
            vi.stubGlobal('innerHeight', 340);
            window.dispatchEvent(new Event('resize'));
            expect(layer).toHaveStyle({ left: '0px', top: '0px', maxHeight: '149px', overflow: 'auto' });
            vi.stubGlobal('innerWidth', 120);
            vi.stubGlobal('innerHeight', 300);
            window.dispatchEvent(new Event('resize'));
            expect(layer).toHaveStyle({ maxWidth: '120px', overflow: 'auto' });
            vi.stubGlobal('innerWidth', 600);
            vi.stubGlobal('innerHeight', 800);
            window.dispatchEvent(new Event('resize'));
            expect(layer).toHaveStyle({ top: '201px', overflow: 'visible' });
        });

        it.each([
            [200, 200, 306, 130],
            [450, 200, 284, 130],
            [200, 420, 306, 234],
            [200, 10, 306, 56],
        ])('game 在 (%i, %i) 选择可见的侧边和垂直位置', async (x, y, left, top) => {
            const { layer } = await openAt(x, y, 'game');
            expect(layer).toHaveStyle({ left: `${left}px`, top: `${top}px` });
        });

        it('game 两侧都放不下时回退到触发区正下方', async () => {
            const { layer } = await openAt(80, 100, 'game');
            vi.stubGlobal('innerWidth', 260);
            window.dispatchEvent(new Event('resize'));
            expect(layer).toHaveStyle({ top: '146px', left: '50px' });
        });
    });

    describe('a11y', () => {
        const getTrigger = () => document.querySelector(`.${styles.trigger}`) as HTMLElement;

        it('trigger 角色 = combobox + aria-haspopup/listbox + aria-expanded 同步', async () => {
            const user = userEvent.setup();
            render(<Host />);
            const trigger = screen.getByRole('combobox');
            expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
            await user.click(trigger);
            expect(trigger).toHaveAttribute('aria-expanded', 'true');
            expect(screen.getByRole('listbox')).toBeInTheDocument();
        });

        it('option 节点带 role=option + aria-selected', async () => {
            const user = userEvent.setup();
            render(<Host initial="b" />);
            await user.click(getTrigger());
            const opts = screen.getAllByRole('option');
            expect(opts).toHaveLength(3);
            expect(opts[1]).toHaveAttribute('aria-selected', 'true');
            expect(opts[0]).toHaveAttribute('aria-selected', 'false');
        });

        it('键盘：闭合时 Enter / Space / 方向键打开下拉', async () => {
            const user = userEvent.setup();
            render(<Host />);
            const trigger = screen.getByRole('combobox');
            trigger.focus();
            await user.keyboard('{Enter}');
            expect(trigger).toHaveAttribute('aria-expanded', 'true');
        });

        it('键盘：ArrowDown / Up 切换 activedescendant，Enter 选中并关闭', async () => {
            const user = userEvent.setup();
            const onChange = vi.fn();
            render(<Host onChange={onChange} />);
            const trigger = screen.getByRole('combobox');
            trigger.focus();
            await user.keyboard('{Enter}');
            // 首次打开 activedescendant 落到首项
            const optsOpen = screen.getAllByRole('option');
            expect(trigger.getAttribute('aria-activedescendant')).toBe(optsOpen[0].id);
            await user.keyboard('{ArrowDown}');
            expect(trigger.getAttribute('aria-activedescendant')).toBe(optsOpen[1].id);
            await user.keyboard('{ArrowUp}');
            expect(trigger.getAttribute('aria-activedescendant')).toBe(optsOpen[0].id);
            await user.keyboard('{Enter}');
            expect(onChange).toHaveBeenCalledWith('a');
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
        });

        it.each([false, true])('页面末项按 Tab 时收起下拉，showSearch=%s', async (showSearch) => {
            const user = setup();
            const onSearch = vi.fn();
            render(<Select showSearch={showSearch} options={options} onSearch={onSearch} />);
            const trigger = screen.getByRole('combobox');
            await user.click(trigger);
            if (showSearch) await user.keyboard('a');
            expect(screen.getByRole('listbox').parentElement).toHaveAttribute('tabindex', '-1');
            await user.tab();
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
            if (showSearch) expect(onSearch.mock.calls).toEqual([['a'], ['']]);
        });

        it('键盘：Escape 关闭下拉并把焦点交还 trigger', async () => {
            const user = userEvent.setup();
            render(<Host />);
            const trigger = screen.getByRole('combobox');
            await user.click(trigger);
            await user.keyboard('{Escape}');
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
            expect(trigger).toHaveFocus();
        });

        it('aria-label 透传到 trigger 与 listbox', async () => {
            const user = userEvent.setup();
            render(<Select options={options} value="" onChange={() => {}} aria-label="水果" />);
            const trigger = screen.getByRole('combobox');
            // a11y 契约：aria-label 透传到 trigger 后，可被 toHaveAccessibleName 识别
            expect(trigger).toHaveAccessibleName('水果');
            await user.click(trigger);
            // a11y 契约：aria-label 同时透传到 listbox，屏幕阅读器可读出名字
            expect(screen.getByRole('listbox')).toHaveAccessibleName('水果');
        });
    });

    describe('allowClear', () => {
        it('有值时渲染清除按钮，点击后触发 onChange("") 与 onClear', async () => {
            const user = userEvent.setup();
            const calls: string[] = [];
            render(
                <Select
                    options={options}
                    value="b"
                    onChange={() => calls.push('change')}
                    onClear={() => calls.push('clear')}
                    allowClear
                />
            );
            await user.hover(screen.getByRole('combobox'));
            // user.click 模拟的 mouseout 没有 relatedTarget，移入子按钮会被 React 误判为离开触发区。
            await user.pointer({ target: screen.getByRole('button', { name: '清除' }), keys: '[MouseLeft]' });
            expect(calls).toEqual(['change', 'clear']);
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        });

        it('allowClear 默认关闭', async () => {
            const user = setup();
            render(<Select options={options} value="b" onChange={() => {}} />);
            await user.hover(screen.getByRole('combobox'));
            expect(screen.queryByRole('button', { name: '清除' })).not.toBeInTheDocument();
        });

        it('值为空或 disabled 时不渲染清除按钮', async () => {
            const user = setup();
            const { rerender } = render(<Select options={options} value="" onChange={() => {}} allowClear />);
            await user.hover(screen.getByRole('combobox'));
            expect(screen.queryByRole('button', { name: '清除' })).not.toBeInTheDocument();
            rerender(<Select options={options} value="b" onChange={() => {}} allowClear disabled />);
            expect(screen.queryByRole('button', { name: '清除' })).not.toBeInTheDocument();
        });

        it('clearAriaLabel 可自定义', async () => {
            const user = setup();
            render(<Select options={options} value="b" onChange={() => {}} allowClear clearAriaLabel="Clear fruit" />);
            await user.hover(screen.getByRole('combobox'));
            expect(screen.getByRole('button', { name: 'Clear fruit' })).toBeInTheDocument();
        });

        it('清除按钮可用键盘 Enter 触发（不被外层按键处理抢走）', async () => {
            const user = userEvent.setup();
            const onChange = vi.fn();
            render(<Select options={options} value="b" onChange={onChange} allowClear />);
            await user.hover(screen.getByRole('combobox'));
            screen.getByRole('button', { name: '清除' }).focus();
            await user.keyboard('{Enter}');
            expect(onChange).toHaveBeenCalledWith('');
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        });

        it('清除后焦点落到 trigger：清除按钮随值清空而卸载，键盘用户不该掉焦点', async () => {
            const user = userEvent.setup();
            const ClearHost = () => {
                const [v, setV] = useState('b');
                return <Select options={options} value={v} onChange={setV} allowClear />;
            };
            render(<ClearHost />);
            await user.hover(screen.getByRole('combobox'));
            screen.getByRole('button', { name: '清除' }).focus();
            await user.keyboard('{Enter}');
            // 值已清空 → 按钮卸载
            expect(screen.queryByRole('button', { name: '清除' })).not.toBeInTheDocument();
            expect(document.querySelector(`.${styles.trigger}`)).toHaveFocus();
        });

        it('键盘选中时指针仍在触发区，移出后即使保留焦点也隐藏清除按钮', async () => {
            const user = setup();
            render(<Select options={options} allowClear />);
            const trigger = screen.getByRole('combobox');
            await user.click(trigger);
            await user.keyboard('{Enter}');
            expect(screen.getByRole('button', { name: '清除' })).toBeInTheDocument();
            await user.unhover(trigger);
            expect(trigger).toHaveFocus();
            expect(screen.queryByRole('button', { name: '清除' })).not.toBeInTheDocument();
        });

        it.each([false, true])('移入选项后隐藏清除按钮，重新悬停触发区才显示（showSearch=%s）', async (showSearch) => {
            const user = setup();
            render(<Select options={options} defaultValue="a" allowClear showSearch={showSearch} />);
            const trigger = screen.getByRole('combobox');
            const clear = () => screen.queryByRole('button', { name: '清除' });
            await user.click(trigger);
            expect(clear()).toBeInTheDocument();

            // 选项在 Portal 中，点击后会直接卸载，不能依赖选项再派发一次鼠标移出事件。
            const option = screen.getByRole('option', { name: 'Banana' });
            await user.hover(option);
            expect(clear()).not.toBeInTheDocument();
            await user.click(option);
            expect(trigger).toHaveFocus();
            expect(clear()).not.toBeInTheDocument();

            await user.hover(trigger);
            expect(clear()).toBeInTheDocument();
            await user.unhover(trigger);
            expect(clear()).not.toBeInTheDocument();
        });
    });

    describe('showSearch', () => {
        type SearchHostProps = {
            onChange?: (k: string) => void;
            onSearch?: (v: string) => void;
            initial?: string;
            disabled?: boolean;
            allowClear?: boolean;
            optionFilterProp?: 'key' | 'label';
            filterOption?: boolean | ((inputValue: string, option: SelectOption) => boolean);
            notFoundContent?: ReactNode;
            items?: SelectOption[];
            'aria-label'?: string;
        };

        const SearchHost = ({
            onChange,
            onSearch,
            initial = '',
            disabled,
            items = options,
            ...rest
        }: SearchHostProps) => {
            const [v, setV] = useState(initial);
            return (
                <Select
                    options={items}
                    value={v}
                    disabled={disabled}
                    showSearch
                    onSearch={onSearch}
                    onChange={(k) => {
                        setV(k);
                        onChange?.(k);
                    }}
                    {...rest}
                />
            );
        };

        const codedOptions: SelectOption[] = [
            { key: 'zh', label: '简体中文' },
            { key: 'en', label: 'English' },
            { key: 'ja', label: '日本語' },
        ];

        const getInput = () => screen.getByRole('combobox') as HTMLInputElement;

        // 用键盘展开，避免 userEvent.click 的开关语义干扰（点输入框不收起的用例单独覆盖）
        const openSearch = async () => {
            const user = userEvent.setup();
            getInput().focus();
            await user.keyboard('{ArrowDown}');
            return user;
        };

        // 跳过 click：真实流程是「先展开、再打字」，多出来的这次 click 会把展开时选中的文本塌缩成光标，
        // 从而让「直接输入即可替换 label」变成追加。点击输入框本身的行为由专门的用例覆盖。
        const typeSearch = (user: ReturnType<typeof userEvent.setup>, text: string) =>
            user.type(getInput(), text, { skipClick: true });

        const visibleOptions = () => screen.queryAllByRole('option').map((el) => el.textContent);

        it('role=combobox 落在 input 上，trigger 不再是 combobox', async () => {
            render(<SearchHost aria-label="水果" />);
            const input = getInput();
            expect(input.tagName).toBe('INPUT');
            expect(input).toHaveAttribute('aria-haspopup', 'listbox');
            expect(input).toHaveAttribute('aria-expanded', 'false');
            expect(input).toHaveAccessibleName('水果');
            expect(document.querySelector(`.${styles.trigger}`)).not.toHaveAttribute('role');
            await openSearch();
            expect(input).toHaveAttribute('aria-expanded', 'true');
            expect(input.getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
        });

        it('展开时输入框获得焦点', async () => {
            render(<SearchHost />);
            await openSearch();
            expect(getInput()).toHaveFocus();
        });

        it('默认按 label 做大小写不敏感的子串匹配', async () => {
            render(<SearchHost />);
            const user = await openSearch();
            await typeSearch(user, 'an');
            expect(visibleOptions()).toHaveLength(1);
            expect(screen.getByRole('option')).toHaveTextContent('Banana');
        });

        it('匹配大小写不敏感', async () => {
            render(<SearchHost />);
            const user = await openSearch();
            await typeSearch(user, 'CHERRY');
            expect(visibleOptions()).toHaveLength(1);
            expect(screen.getByRole('option')).toHaveTextContent('Cherry');
        });

        it('optionFilterProp="key" 时改为按 key 过滤', async () => {
            render(<SearchHost items={codedOptions} optionFilterProp="key" />);
            const user = await openSearch();
            await typeSearch(user, 'zh');
            expect(visibleOptions()).toHaveLength(1);
            expect(screen.getByRole('option')).toHaveTextContent('简体中文');
        });

        it('optionFilterProp 默认 label：key 命中而 label 不命中时应搜不到', async () => {
            render(<SearchHost items={codedOptions} />);
            const user = await openSearch();
            await typeSearch(user, 'zh');
            expect(screen.queryByRole('option', { name: '简体中文' })).not.toBeInTheDocument();
            // 空态渲染成 aria-disabled 的 option，listbox 才能满足 aria-required-children
            const empty = screen.getByRole('option');
            expect(empty).toHaveTextContent('暂无数据');
            expect(empty).toHaveAttribute('aria-disabled', 'true');
        });

        it('filterOption=false 时不过滤', async () => {
            render(<SearchHost filterOption={false} />);
            const user = await openSearch();
            await typeSearch(user, 'zzz');
            expect(visibleOptions()).toHaveLength(3);
        });

        it('filterOption 传函数时按自定义规则过滤', async () => {
            render(<SearchHost filterOption={(inputValue, option) => option.key === inputValue} />);
            const user = await openSearch();
            await typeSearch(user, 'b');
            expect(visibleOptions()).toHaveLength(1);
            expect(screen.getByRole('option')).toHaveTextContent('Banana');
        });

        it('无匹配时展示 notFoundContent，默认"暂无数据"', async () => {
            render(<SearchHost />);
            const user = await openSearch();
            await typeSearch(user, 'zzz');
            expect(screen.getByText('暂无数据')).toBeInTheDocument();
        });

        it('notFoundContent 可自定义', async () => {
            render(<SearchHost notFoundContent={<span>没有匹配项</span>} />);
            const user = await openSearch();
            await typeSearch(user, 'zzz');
            expect(screen.getByText('没有匹配项')).toBeInTheDocument();
        });

        it('onSearch 每次输入都会回调', async () => {
            const onSearch = vi.fn();
            render(<SearchHost onSearch={onSearch} />);
            const user = await openSearch();
            await typeSearch(user, 'ba');
            expect(onSearch).toHaveBeenLastCalledWith('ba');
        });

        it('键盘在过滤后的结果集内导航并选中', async () => {
            const onChange = vi.fn();
            render(<SearchHost onChange={onChange} />);
            const user = await openSearch();
            const input = getInput();
            await typeSearch(user, 'a');
            // 'a' 命中 Apple 与 Banana，Cherry 被过滤掉
            const opts = screen.getAllByRole('option');
            expect(opts).toHaveLength(2);
            expect(input.getAttribute('aria-activedescendant')).toBe(opts[0].id);
            await user.keyboard('{ArrowDown}');
            expect(input.getAttribute('aria-activedescendant')).toBe(opts[1].id);
            await user.keyboard('{Enter}');
            expect(onChange).toHaveBeenCalledWith('b');
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        });

        it('空格在搜索模式下是普通输入，不会确认选中', async () => {
            const onChange = vi.fn();
            const onSearch = vi.fn();
            render(<SearchHost onChange={onChange} onSearch={onSearch} />);
            const user = await openSearch();
            const input = getInput();
            await typeSearch(user, 'a b');
            expect(input).toHaveValue('a b');
            expect(onSearch).toHaveBeenLastCalledWith('a b');
            expect(onChange).not.toHaveBeenCalled();
        });

        it('Esc 先清空搜索词，再按一次才关闭', async () => {
            render(<SearchHost />);
            const user = await openSearch();
            await typeSearch(user, 'ban');
            await user.keyboard('{Escape}');
            expect(screen.getByRole('listbox')).toBeInTheDocument();
            expect(visibleOptions()).toHaveLength(3);
            await user.keyboard('{Escape}');
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        });

        it('选中后关闭并重置搜索词', async () => {
            render(<SearchHost />);
            const user = await openSearch();
            await typeSearch(user, 'ban');
            await user.click(screen.getByRole('option'));
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
            // 收起后输入框回显选中项的 label，而不是残留搜索词
            expect(getInput()).toHaveValue('Banana');
        });

        it('展开时会选中已有文本，直接输入即可替换', async () => {
            render(<SearchHost initial="a" />);
            const user = await openSearch();
            const input = getInput();
            expect(input).toHaveValue('Apple');
            await typeSearch(user, 'c');
            expect(input).toHaveValue('c');
            expect(screen.getByRole('option')).toHaveTextContent('Cherry');
        });

        it('disabled 时不渲染清除按钮、输入框禁用且点击不展开', async () => {
            const user = userEvent.setup();
            render(<SearchHost initial="b" disabled allowClear />);
            expect(screen.queryByRole('button', { name: '清除' })).not.toBeInTheDocument();
            expect(getInput()).toBeDisabled();
            await user.click(getInput());
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        });

        it('下拉已展开时点击输入框内部不会收起（移动光标不该丢搜索词）', async () => {
            render(<SearchHost />);
            const user = await openSearch();
            await typeSearch(user, 'ban');
            await user.click(getInput());
            expect(screen.getByRole('listbox')).toBeInTheDocument();
            expect(getInput()).toHaveValue('ban');
        });

        it('把查询删空后输入框保持为空、不回显 label，并重新展示全部选项', async () => {
            render(<SearchHost initial="a" />);
            const user = await openSearch();
            const input = getInput();
            await typeSearch(user, 'ban');
            expect(visibleOptions()).toHaveLength(1);
            await user.clear(input);
            expect(input).toHaveValue('');
            expect(visibleOptions()).toHaveLength(3);
        });

        it('收起状态下直接输入即可打开并开始搜索', async () => {
            render(<SearchHost />);
            const user = userEvent.setup();
            const input = getInput();
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
            input.focus();
            await user.type(input, 'ban', { skipClick: true });
            expect(input).toHaveValue('ban');
            expect(screen.getByRole('option')).toHaveTextContent('Banana');
        });

        it('收起时把被重置掉的非空搜索词回调为 onSearch("")', async () => {
            const onSearch = vi.fn();
            render(<SearchHost onSearch={onSearch} />);
            const user = await openSearch();
            await typeSearch(user, 'ban');
            await user.click(screen.getByRole('option'));
            expect(onSearch).toHaveBeenLastCalledWith('');
        });

        it('查询本来就是空时收起不会多调一次 onSearch', async () => {
            const onSearch = vi.fn();
            const user = userEvent.setup();
            render(
                <div>
                    <SearchHost onSearch={onSearch} />
                    <button data-testid="outside">outside</button>
                </div>
            );
            getInput().focus();
            await user.keyboard('{ArrowDown}');
            await user.click(screen.getByTestId('outside'));
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
            expect(onSearch).not.toHaveBeenCalled();
        });

        it('搜索选中后继续输入是新的查询，不会把 label 编辑进去', async () => {
            render(<SearchHost />);
            const user = await openSearch();
            const input = getInput();
            await typeSearch(user, 'ban');
            await user.keyboard('{Enter}');
            expect(input).toHaveValue('Banana');
            // 此时输入框仍然聚焦，直接继续输入应当开始新查询
            await typeSearch(user, 'c');
            expect(input).toHaveValue('c');
            expect(screen.getByRole('option')).toHaveTextContent('Cherry');
        });

        it('清除后焦点落到搜索框', async () => {
            const user = userEvent.setup();
            const ClearSearchHost = () => {
                const [v, setV] = useState('b');
                return <Select options={options} value={v} onChange={setV} showSearch allowClear />;
            };
            render(<ClearSearchHost />);
            await user.hover(screen.getByRole('combobox'));
            screen.getByRole('button', { name: '清除' }).focus();
            await user.keyboard('{Enter}');
            expect(getInput()).toHaveFocus();
        });
    });
});
