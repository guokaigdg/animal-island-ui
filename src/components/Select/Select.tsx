import React, { useState, useRef, useEffect, useId, useCallback, useMemo } from 'react';
import { CloseIcon } from 'naive-icons';
import { useFloatingPanel } from '../../internal/useFloatingPanel';
import styles from './select.module.less';

export type SelectOption = {
    key: string;
    label: string;
};

export type SelectVariant = 'default' | 'game';

export interface SelectProps {
    options: SelectOption[];
    /** 受控值；不传时使用 defaultValue / 内部状态 */
    value?: string;
    /** 值变化回调（选择、清空） */
    onChange?: (key: string) => void;
    /** 非受控初始值 */
    defaultValue?: string;
    placeholder?: string;
    disabled?: boolean;
    /** 下拉弹出方式：default 常规正下方展开（空间不足翻到正上方）；game 贴触发区侧边弹出 */
    variant?: SelectVariant;
    /** 允许一键清空当前选中值 */
    allowClear?: boolean;
    /** 清空后的回调 */
    onClear?: () => void;
    /** 清除按钮的无障碍标签，默认"清除" */
    clearAriaLabel?: string;
    /** 允许在触发区内输入关键字过滤选项 */
    showSearch?: boolean;
    /** 过滤规则：true 按 optionFilterProp 匹配、false 不过滤、传函数则自行判定 */
    filterOption?: boolean | ((inputValue: string, option: SelectOption) => boolean);
    /** filterOption 为 true 时参与匹配的字段，默认 'label' */
    optionFilterProp?: 'key' | 'label';
    /** 搜索词变化回调 */
    onSearch?: (value: string) => void;
    /** 无匹配选项时展示的内容，默认"暂无数据" */
    notFoundContent?: React.ReactNode;
    /** 对外暴露的无障碍标签（无可见 label 时使用） */
    'aria-label'?: string;
    /** 关联外部可见 label 的 id */
    'aria-labelledby'?: string;
    /** 额外类名，作用于根节点 */
    className?: string;
    /** 根节点行内样式 */
    style?: React.CSSProperties;
}

export const Select: React.FC<SelectProps> = ({
    options,
    value,
    onChange,
    defaultValue = '',
    placeholder = '请选择',
    disabled = false,
    variant = 'default',
    allowClear = false,
    onClear,
    clearAriaLabel = '清除',
    showSearch = false,
    filterOption = true,
    optionFilterProp = 'label',
    onSearch,
    notFoundContent = '暂无数据',
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    className,
    style,
}) => {
    const [innerValue, setInnerValue] = useState(defaultValue);
    const isControlled = value !== undefined;
    const currentValue = isControlled ? value : innerValue;
    const [open, setOpen] = useState(false);
    const [activeKey, setActiveKey] = useState<string | null>(null);
    // null = 没有在搜索（输入框回显选中项），string = 用户正在搜索（空串就是要显示空查询）
    const [searchValue, setSearchValue] = useState<string | null>(null);
    // Portal 中的选项仍是外层 wrapper 的 React 子节点，悬停事件只能绑定在触发区。
    const [triggerHovered, setTriggerHovered] = useState(false);
    const searchRef = useRef<HTMLInputElement>(null);
    const currentLabel = options.find((o) => o.key === currentValue)?.label || placeholder;
    // 输入框在非搜索状态下的回显：有选中值显示 label，否则留空让 placeholder 生效
    const labelForInput = currentValue ? currentLabel : '';

    const idPrefix = `animal-select-${useId().replace(/:/g, '')}`;
    const listboxId = `${idPrefix}-listbox`;
    const optionId = (k: string) => `${idPrefix}-option-${k}`;
    const activeId = open && activeKey !== null ? optionId(activeKey) : undefined;

    // 关键字过滤；未搜索或搜索词为空时展示全部选项
    const filteredOptions = useMemo(() => {
        if (!showSearch || !filterOption || !searchValue) return options;
        const matcher =
            typeof filterOption === 'function'
                ? filterOption
                : (inputValue: string, option: SelectOption) =>
                      option[optionFilterProp].toLowerCase().includes(inputValue.toLowerCase());
        return options.filter((option) => matcher(searchValue, option));
    }, [options, showSearch, filterOption, optionFilterProp, searchValue]);

    const closeDropdown = useCallback(() => {
        setOpen(false);
        // 收起时把被重置掉的查询告知消费者，避免外部按 onSearch 维护的结果集留在旧值上
        if (searchValue) onSearch?.('');
        setSearchValue(null);
    }, [searchValue, onSearch]);

    const { triggerRef, layerRef, renderPanel, onBlur } = useFloatingPanel(
        open,
        closeDropdown,
        variant === 'game' ? 'side' : 'center'
    );

    const focusTrigger = useCallback(() => {
        if (showSearch) searchRef.current?.focus();
        else triggerRef.current?.focus();
    }, [showSearch, triggerRef]);

    // 输入框里显示 label 时（刚展开，或选中后 label 回填到已聚焦的输入框）只聚焦，不做全选，
    // 让回显文字保持未选中状态（不做高亮）
    useEffect(() => {
        if (!showSearch) return;
        const input = searchRef.current;
        if (!input) return;
        if (searchValue !== null) {
            if (open) input.focus();
            return;
        }
        if (open) {
            input.focus();
        }
    }, [open, showSearch, searchValue, currentValue]);

    // 收起时清空高亮；展开或过滤结果变化时，把高亮落到当前选中项或第一个可见项
    useEffect(() => {
        if (!open) {
            setActiveKey(null);
            return;
        }
        setActiveKey((prev) => {
            if (filteredOptions.some((o) => o.key === prev)) return prev;
            return filteredOptions.find((o) => o.key === currentValue)?.key ?? filteredOptions[0]?.key ?? null;
        });
    }, [open, currentValue, filteredOptions]);

    useEffect(() => {
        const layer = layerRef.current;
        if (!layer || !activeId || layer.scrollHeight <= layer.clientHeight) return;
        const option = document.getElementById(activeId);
        option?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }, [activeId, layerRef, filteredOptions]);

    const handleSelect = useCallback(
        (key: string) => {
            if (!isControlled) setInnerValue(key);
            onChange?.(key);
            closeDropdown();
            focusTrigger();
        },
        [isControlled, onChange, closeDropdown, focusTrigger]
    );

    const moveActive = (delta: 1 | -1) => {
        if (!filteredOptions.length) return;
        const idx = filteredOptions.findIndex((o) => o.key === activeKey);
        const nextIdx =
            idx < 0
                ? delta === 1
                    ? 0
                    : filteredOptions.length - 1
                : (idx + delta + filteredOptions.length) % filteredOptions.length;
        setActiveKey(filteredOptions[nextIdx].key);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return;
        // 页面末项 Tab 到浏览器工具栏时，blur 的 relatedTarget 可能为空。
        if (open && e.key === 'Tab') {
            closeDropdown();
            return;
        }
        // 子按钮保留原生 Enter/Space 行为，展开时 Escape 仍由下拉框处理
        const fromControl = e.target === triggerRef.current || e.target === searchRef.current;
        if (!fromControl && !(open && e.key === 'Escape')) return;
        const { key } = e;
        if (!open) {
            if (key === 'Enter' || key === ' ' || key === 'ArrowDown' || key === 'ArrowUp') {
                e.preventDefault();
                setOpen(true);
            }
            return;
        }
        if (key === 'Escape') {
            e.preventDefault();
            // 有搜索词时先清空搜索词，再按一次才关闭
            if (showSearch && searchValue) {
                setSearchValue(null);
                onSearch?.('');
                return;
            }
            closeDropdown();
            focusTrigger();
        } else if (key === 'ArrowDown') {
            e.preventDefault();
            moveActive(1);
        } else if (key === 'ArrowUp') {
            e.preventDefault();
            moveActive(-1);
        } else if (key === 'Home') {
            e.preventDefault();
            if (filteredOptions[0]) setActiveKey(filteredOptions[0].key);
        } else if (key === 'End') {
            e.preventDefault();
            if (filteredOptions.length) setActiveKey(filteredOptions[filteredOptions.length - 1].key);
        } else if (key === 'Enter' || (key === ' ' && !showSearch)) {
            // 空格在搜索模式下属于正常输入，只有非搜索模式才当作确认
            e.preventDefault();
            if (activeKey && filteredOptions.some((o) => o.key === activeKey)) handleSelect(activeKey);
        }
    };

    const showClear = allowClear && Boolean(currentValue) && !disabled && triggerHovered;

    const comboboxA11y: React.AriaAttributes = {
        'aria-haspopup': 'listbox',
        'aria-expanded': open,
        'aria-controls': open ? listboxId : undefined,
        'aria-activedescendant': activeId,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledBy,
    };

    return (
        <div
            className={[styles.wrapper, disabled && styles.disabled, className].filter(Boolean).join(' ')}
            style={style}
            onKeyDown={handleKeyDown}
            onBlur={onBlur}
        >
            <div
                ref={triggerRef}
                className={`${styles.trigger} ${open ? styles.open : ''}`}
                onMouseEnter={() => setTriggerHovered(true)}
                onMouseLeave={() => setTriggerHovered(false)}
                onClick={(e) => {
                    if (disabled) return;
                    // 点搜索框内部只是为了移动光标，不应该把已展开的下拉收起来
                    if (e.target === searchRef.current && open) return;
                    if (open) closeDropdown();
                    else setOpen(true);
                }}
                role={showSearch ? undefined : 'combobox'}
                tabIndex={showSearch || disabled ? undefined : 0}
                aria-disabled={showSearch ? undefined : disabled || undefined}
                {...(showSearch ? {} : comboboxA11y)}
            >
                {showSearch ? (
                    <input
                        ref={searchRef}
                        className={styles.searchInput}
                        role="combobox"
                        aria-autocomplete="list"
                        aria-disabled={disabled || undefined}
                        {...comboboxA11y}
                        value={open ? (searchValue ?? labelForInput) : labelForInput}
                        placeholder={placeholder}
                        disabled={disabled}
                        autoComplete="off"
                        onChange={(e) => {
                            const next = e.target.value;
                            // 输入框此刻显示的是选中的 label（尚无搜索词）时，输入应作为新的查询词，
                            // 去掉 label 前缀而非在 label 后面追加
                            const editingLabel =
                                searchValue === null &&
                                Boolean(currentValue) &&
                                labelForInput !== '' &&
                                next.startsWith(labelForInput);
                            const query = editingLabel ? next.slice(labelForInput.length) : next;
                            setSearchValue(query);
                            onSearch?.(query);
                            // 闭合时直接输入的第一个字符即开始搜索
                            if (!open) setOpen(true);
                        }}
                    />
                ) : (
                    <span className={currentValue ? styles.value : styles.placeholder}>{currentLabel}</span>
                )}
                {showClear && (
                    <button
                        type="button"
                        className={styles.clear}
                        aria-label={clearAriaLabel}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (!isControlled) setInnerValue('');
                            onChange?.('');
                            onClear?.();
                            // 值清空后按钮自身会卸载，把焦点交给 trigger 免得键盘用户掉焦点
                            focusTrigger();
                        }}
                        onMouseDown={(e) => e.preventDefault()}
                    >
                        <CloseIcon color="var(--animal-icon-color)" size={14} />
                    </button>
                )}
                <span className={styles.arrow} aria-hidden>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path
                            d="M3 4.5L6 7.5L9 4.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </span>
            </div>
            {renderPanel?.(
                <div
                    className={styles.dropdown}
                    onMouseDown={(e) => e.preventDefault()}
                    role="listbox"
                    id={listboxId}
                    aria-label={ariaLabel}
                    aria-labelledby={ariaLabelledBy}
                >
                    {/* listbox 必须包含 option（aria-required-children），所以空态渲染成禁用的 option */}
                    {filteredOptions.length === 0 ? (
                        <div className={styles.notFound} role="option" aria-disabled="true" aria-selected="false">
                            {notFoundContent}
                        </div>
                    ) : (
                        filteredOptions.map((option) => {
                            const selected = currentValue === option.key;
                            return (
                                <div
                                    key={option.key}
                                    id={optionId(option.key)}
                                    role="option"
                                    aria-selected={selected}
                                    className={`${styles.option} ${selected ? styles.active : ''}`}
                                    onClick={() => handleSelect(option.key)}
                                    onMouseMove={() => setActiveKey(option.key)}
                                >
                                    <span className={styles.optionDot} aria-hidden />
                                    {option.label}
                                    {selected && <div className={styles.pillBar} />}
                                </div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};

Select.displayName = 'Select';
