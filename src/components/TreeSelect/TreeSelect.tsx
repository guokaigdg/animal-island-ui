import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon } from 'naive-icons';
import { useFloatingPanel } from '../../internal/useFloatingPanel';
import styles from './tree-select.module.less';

export interface TreeSelectNode {
    /** 节点唯一标识 */
    key: string;
    /** 节点文案 */
    label: string;
    /** 子节点 */
    children?: TreeSelectNode[];
    /** 禁用该节点，禁用节点不可选中或勾选 */
    disabled?: boolean;
    /** 是否可选中，false 时只能展开或收起，默认 true */
    selectable?: boolean;
}

export type TreeSelectValue = string | string[];

export type TreeSelectVariant = 'default' | 'game';

export interface TreeSelectProps {
    /** 树形数据 */
    treeData: TreeSelectNode[];
    /** 受控值，单选为 string，多选或勾选为 string[] */
    value?: TreeSelectValue;
    /** 非受控初始值 */
    defaultValue?: TreeSelectValue;
    /** 值变化回调，第二参数为当前展示的选中文案 */
    onChange?: (value: TreeSelectValue, selectedLabels: string[]) => void;
    /** 占位文本 */
    placeholder?: string;
    /** 禁用全部 */
    disabled?: boolean;
    /** 多选模式，点击节点切换选中且不收起面板 */
    multiple?: boolean;
    /** 勾选模式，显示复选框并级联父子节点，自动按多选处理 */
    treeCheckable?: boolean;
    /** 允许一键清空当前选中值 */
    allowClear?: boolean;
    /** 清空后的回调 */
    onClear?: () => void;
    /** 清除按钮的无障碍标签，默认清除 */
    clearAriaLabel?: string;
    /** 允许在触发区内输入关键字过滤节点，命中节点的祖先会保留 */
    showSearch?: boolean;
    /** 过滤规则，true 按 label 匹配，false 不过滤，传函数则自行判定 */
    filterTreeNode?: boolean | ((inputValue: string, node: TreeSelectNode) => boolean);
    /** 搜索词变化回调 */
    onSearch?: (value: string) => void;
    /** 无匹配节点时展示的内容 */
    notFoundContent?: React.ReactNode;
    /** 默认展开全部节点 */
    treeDefaultExpandAll?: boolean;
    /** 受控展开的节点 key 列表 */
    expandedKeys?: string[];
    /** 非受控初始展开的节点 key 列表 */
    defaultExpandedKeys?: string[];
    /** 展开状态变化回调 */
    onExpand?: (expandedKeys: string[]) => void;
    /** 受控面板展开状态 */
    open?: boolean;
    /** 非受控初始面板展开状态 */
    defaultOpen?: boolean;
    /** 面板展开状态变化回调 */
    onOpenChange?: (open: boolean) => void;
    /** 下拉弹出方式，default 常规展开，game 贴触发区侧边弹出 */
    variant?: TreeSelectVariant;
    /** 对外暴露的无障碍标签，无可见 label 时使用 */
    'aria-label'?: string;
    /** 关联外部可见 label 的 id */
    'aria-labelledby'?: string;
    /** 额外类名，作用于根节点 */
    className?: string;
    /** 根节点行内样式 */
    style?: React.CSSProperties;
}

interface FlatNode {
    node: TreeSelectNode;
    level: number;
    parentKey: string | null;
    siblingCount: number;
    siblingIndex: number;
}

const isEligible = (node: TreeSelectNode) => !node.disabled && node.selectable !== false;

function flattenVisible(
    nodes: TreeSelectNode[],
    expanded: Set<string>,
    level = 0,
    parentKey: string | null = null,
    out: FlatNode[] = []
): FlatNode[] {
    nodes.forEach((node, index) => {
        out.push({ node, level, parentKey, siblingCount: nodes.length, siblingIndex: index + 1 });
        if (node.children?.length && expanded.has(node.key)) {
            flattenVisible(node.children, expanded, level + 1, node.key, out);
        }
    });
    return out;
}

function collectAll(nodes: TreeSelectNode[], map = new Map<string, TreeSelectNode>()): Map<string, TreeSelectNode> {
    nodes.forEach((node) => {
        map.set(node.key, node);
        if (node.children?.length) collectAll(node.children, map);
    });
    return map;
}

function collectParentKeys(nodes: TreeSelectNode[], out: string[] = []): string[] {
    nodes.forEach((node) => {
        if (node.children?.length) {
            out.push(node.key);
            collectParentKeys(node.children, out);
        }
    });
    return out;
}

function collectDescendants(node: TreeSelectNode, out: TreeSelectNode[] = []): TreeSelectNode[] {
    node.children?.forEach((child) => {
        out.push(child);
        collectDescendants(child, out);
    });
    return out;
}

function filterTree(
    nodes: TreeSelectNode[],
    query: string,
    matcher: (inputValue: string, node: TreeSelectNode) => boolean
): TreeSelectNode[] {
    const out: TreeSelectNode[] = [];
    nodes.forEach((node) => {
        const children = node.children?.length ? filterTree(node.children, query, matcher) : [];
        if (matcher(query, node) || children.length > 0) {
            out.push(children.length > 0 ? { ...node, children } : { ...node, children: undefined });
        }
    });
    return out;
}

export const TreeSelect: React.FC<TreeSelectProps> = ({
    treeData,
    value,
    defaultValue,
    onChange,
    placeholder = '请选择',
    disabled = false,
    multiple = false,
    treeCheckable = false,
    allowClear = false,
    onClear,
    clearAriaLabel = '清除',
    showSearch = false,
    filterTreeNode = true,
    onSearch,
    notFoundContent = '暂无数据',
    treeDefaultExpandAll = false,
    expandedKeys,
    defaultExpandedKeys = [],
    onExpand,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    variant = 'default',
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    className,
    style,
}) => {
    const isMultiple = multiple || treeCheckable;
    const emptyValue: TreeSelectValue = isMultiple ? [] : '';
    const [innerValue, setInnerValue] = useState<TreeSelectValue>(defaultValue ?? emptyValue);
    const currentValue = value !== undefined ? value : innerValue;
    const selectedKeys = useMemo<string[]>(
        () => (Array.isArray(currentValue) ? currentValue : currentValue ? [currentValue] : []),
        [currentValue]
    );
    const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);

    const [innerOpen, setInnerOpen] = useState(defaultOpen);
    const open = (openProp !== undefined ? openProp : innerOpen) && !disabled;
    const setOpen = useCallback(
        (next: boolean) => {
            if (next && disabled) return;
            if (openProp === undefined) setInnerOpen(next);
            onOpenChange?.(next);
        },
        [disabled, openProp, onOpenChange]
    );

    const [innerExpanded, setInnerExpanded] = useState<string[]>(() =>
        treeDefaultExpandAll ? collectParentKeys(treeData) : defaultExpandedKeys
    );
    const currentExpanded = expandedKeys !== undefined ? expandedKeys : innerExpanded;
    const setExpanded = useCallback(
        (next: string[]) => {
            if (expandedKeys === undefined) setInnerExpanded(next);
            onExpand?.(next);
        },
        [expandedKeys, onExpand]
    );

    const [activeKey, setActiveKey] = useState<string | null>(null);
    const [searchValue, setSearchValue] = useState<string | null>(null);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const searchRef = useRef<HTMLInputElement>(null);

    const nodeMap = useMemo(() => collectAll(treeData), [treeData]);
    const parentMap = useMemo(() => {
        const map = new Map<string, string | null>();
        const walk = (nodes: TreeSelectNode[], parentKey: string | null) => {
            nodes.forEach((node) => {
                map.set(node.key, parentKey);
                if (node.children?.length) walk(node.children, node.key);
            });
        };
        walk(treeData, null);
        return map;
    }, [treeData]);

    const searching = Boolean(showSearch && searchValue);
    const displayData = useMemo(() => {
        if (!searching || !filterTreeNode) return treeData;
        const matcher =
            typeof filterTreeNode === 'function'
                ? filterTreeNode
                : (inputValue: string, node: TreeSelectNode) =>
                      node.label.toLowerCase().includes(inputValue.toLowerCase());
        return filterTree(treeData, searchValue as string, matcher);
    }, [treeData, searching, filterTreeNode, searchValue]);

    // 搜索时强制展开命中路径，否则命中节点会藏在收起的父节点下面
    const effectiveExpanded = useMemo(
        () => new Set(searching ? collectParentKeys(displayData) : currentExpanded),
        [searching, displayData, currentExpanded]
    );
    const visible = useMemo(() => flattenVisible(displayData, effectiveExpanded), [displayData, effectiveExpanded]);
    const visibleByKey = useMemo(() => new Map(visible.map((item) => [item.node.key, item])), [visible]);

    const checkedState = useCallback(
        (node: TreeSelectNode): boolean | 'mixed' => {
            const eligibleDescendants = collectDescendants(node).filter(isEligible);
            if (eligibleDescendants.length === 0) return selectedSet.has(node.key);
            const checkedCount = eligibleDescendants.filter((item) => selectedSet.has(item.key)).length;
            if (checkedCount === 0) return selectedSet.has(node.key) && isEligible(node) ? 'mixed' : false;
            if (checkedCount === eligibleDescendants.length) return true;
            return 'mixed';
        },
        [selectedSet]
    );

    const selectedLabels = useMemo(() => {
        if (!treeCheckable) {
            return selectedKeys
                .map((key) => nodeMap.get(key)?.label)
                .filter((label): label is string => Boolean(label));
        }
        const labels: string[] = [];
        const walk = (nodes: TreeSelectNode[]) => {
            nodes.forEach((node) => {
                const state = checkedState(node);
                if (state === true) {
                    labels.push(node.label);
                } else if (state === 'mixed' && node.children?.length) {
                    walk(node.children);
                }
            });
        };
        walk(treeData);
        return labels;
    }, [treeCheckable, selectedKeys, nodeMap, checkedState, treeData]);

    const displayText = selectedLabels.join('、');
    const labelForInput = displayText;

    const idPrefix = `animal-tree-select-${useId().replace(/:/g, '')}`;
    const treeId = `${idPrefix}-tree`;
    const nodeId = (key: string) => `${idPrefix}-node-${key}`;
    const activeId = open && activeKey !== null && visibleByKey.has(activeKey) ? nodeId(activeKey) : undefined;

    const closePanel = useCallback(() => {
        setOpen(false);
        if (searchValue) onSearch?.('');
        setSearchValue(null);
    }, [setOpen, searchValue, onSearch]);

    const { triggerRef, layerRef, renderPanel, onBlur } = useFloatingPanel(
        open,
        closePanel,
        variant === 'game' ? 'side' : 'center'
    );

    const focusTrigger = useCallback(() => {
        if (showSearch) searchRef.current?.focus();
        else triggerRef.current?.focus();
    }, [showSearch, triggerRef]);

    useEffect(() => {
        if (!open) {
            setActiveKey(null);
            return;
        }
        setActiveKey((prev) => {
            if (prev && visibleByKey.has(prev) && !visibleByKey.get(prev)?.node.disabled) return prev;
            const selectedVisible = visible.find((item) => selectedSet.has(item.node.key) && !item.node.disabled);
            return selectedVisible?.node.key ?? visible.find((item) => !item.node.disabled)?.node.key ?? null;
        });
    }, [open, visible, visibleByKey, selectedSet]);

    useEffect(() => {
        const layer = layerRef.current;
        if (!layer || !activeId || layer.scrollHeight <= layer.clientHeight) return;
        document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }, [activeId, layerRef, visible]);

    const emitChange = useCallback(
        (nextKeys: string[], labels: string[]) => {
            const nextValue: TreeSelectValue = isMultiple ? nextKeys : (nextKeys[0] ?? '');
            if (value === undefined) setInnerValue(nextValue);
            onChange?.(nextValue, labels);
        },
        [isMultiple, value, onChange]
    );

    const labelsForKeys = useCallback(
        (keys: string[], checkable: boolean) => {
            if (!checkable) {
                return keys.map((key) => nodeMap.get(key)?.label).filter((label): label is string => Boolean(label));
            }
            const keySet = new Set(keys);
            const labels: string[] = [];
            const stateOf = (node: TreeSelectNode): boolean | 'mixed' => {
                const eligible = collectDescendants(node).filter(isEligible);
                if (eligible.length === 0) return keySet.has(node.key);
                const count = eligible.filter((item) => keySet.has(item.key)).length;
                if (count === eligible.length) return true;
                return count > 0 || keySet.has(node.key) ? 'mixed' : false;
            };
            const walk = (nodes: TreeSelectNode[]) => {
                nodes.forEach((node) => {
                    const state = stateOf(node);
                    if (state === true) labels.push(node.label);
                    else if (state === 'mixed' && node.children?.length) walk(node.children);
                });
            };
            walk(treeData);
            return labels;
        },
        [nodeMap, treeData]
    );

    const toggleExpand = useCallback(
        (node: TreeSelectNode) => {
            if (!node.children?.length || searching) return;
            const next = currentExpanded.includes(node.key)
                ? currentExpanded.filter((key) => key !== node.key)
                : [...currentExpanded, node.key];
            setExpanded(next);
        },
        [currentExpanded, searching, setExpanded]
    );

    const handleNodeActivate = useCallback(
        (node: TreeSelectNode) => {
            if (disabled || node.disabled) return;
            setActiveKey(node.key);
            if (!isEligible(node)) {
                toggleExpand(node);
                return;
            }
            if (treeCheckable) {
                const shouldCheck = checkedState(node) !== true;
                const affected = [node, ...collectDescendants(node)].filter(isEligible).map((item) => item.key);
                const nextSet = new Set(selectedKeys);
                affected.forEach((key) => (shouldCheck ? nextSet.add(key) : nextSet.delete(key)));
                // 祖先只在全部可勾选后代都选中时才进入 value，半选状态由后代推导
                let ancestorKey = parentMap.get(node.key) ?? null;
                while (ancestorKey) {
                    const ancestor = nodeMap.get(ancestorKey);
                    if (ancestor && isEligible(ancestor)) {
                        const eligible = collectDescendants(ancestor).filter(isEligible);
                        if (eligible.length > 0 && eligible.every((item) => nextSet.has(item.key))) {
                            nextSet.add(ancestor.key);
                        } else {
                            nextSet.delete(ancestor.key);
                        }
                    }
                    ancestorKey = parentMap.get(ancestorKey) ?? null;
                }
                const nextKeys = [...nextSet];
                emitChange(nextKeys, labelsForKeys(nextKeys, true));
                return;
            }
            if (isMultiple) {
                const nextKeys = selectedSet.has(node.key)
                    ? selectedKeys.filter((key) => key !== node.key)
                    : [...selectedKeys, node.key];
                emitChange(nextKeys, labelsForKeys(nextKeys, false));
                return;
            }
            emitChange([node.key], [node.label]);
            closePanel();
            focusTrigger();
        },
        [
            disabled,
            toggleExpand,
            treeCheckable,
            checkedState,
            selectedKeys,
            parentMap,
            nodeMap,
            emitChange,
            labelsForKeys,
            isMultiple,
            selectedSet,
            closePanel,
            focusTrigger,
        ]
    );

    const moveActive = (delta: 1 | -1) => {
        const enabled = visible.filter((item) => !item.node.disabled);
        if (!enabled.length) return;
        const idx = enabled.findIndex((item) => item.node.key === activeKey);
        const nextIdx =
            idx < 0 ? (delta === 1 ? 0 : enabled.length - 1) : (idx + delta + enabled.length) % enabled.length;
        setActiveKey(enabled[nextIdx].node.key);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return;
        if (open && e.key === 'Tab') {
            closePanel();
            return;
        }
        const fromControl = e.target === triggerRef.current || e.target === searchRef.current;
        if (!fromControl && !(open && e.key === 'Escape')) return;
        const { key } = e;
        if (!open) {
            if (key === 'Enter' || key === ' ' || key === 'ArrowDown' || key === 'ArrowUp') {
                if (showSearch && key === ' ') return;
                e.preventDefault();
                setOpen(true);
            }
            return;
        }
        const active = activeKey ? visibleByKey.get(activeKey) : undefined;
        if (key === 'Escape') {
            e.preventDefault();
            if (showSearch && searchValue) {
                setSearchValue(null);
                onSearch?.('');
                return;
            }
            closePanel();
            focusTrigger();
        } else if (key === 'ArrowDown') {
            e.preventDefault();
            moveActive(1);
        } else if (key === 'ArrowUp') {
            e.preventDefault();
            moveActive(-1);
        } else if (key === 'ArrowRight') {
            if (!active?.node.children?.length) return;
            e.preventDefault();
            if (!effectiveExpanded.has(active.node.key)) toggleExpand(active.node);
            else {
                const firstChild = visible.find((item) => item.parentKey === active.node.key && !item.node.disabled);
                if (firstChild) setActiveKey(firstChild.node.key);
            }
        } else if (key === 'ArrowLeft') {
            if (!active) return;
            e.preventDefault();
            if (active.node.children?.length && effectiveExpanded.has(active.node.key) && !searching) {
                toggleExpand(active.node);
            } else if (active.parentKey && !visibleByKey.get(active.parentKey)?.node.disabled) {
                setActiveKey(active.parentKey);
            }
        } else if (key === 'Home') {
            e.preventDefault();
            const first = visible.find((item) => !item.node.disabled);
            if (first) setActiveKey(first.node.key);
        } else if (key === 'End') {
            e.preventDefault();
            const enabled = visible.filter((item) => !item.node.disabled);
            if (enabled.length) setActiveKey(enabled[enabled.length - 1].node.key);
        } else if (key === 'Enter' || (key === ' ' && !showSearch)) {
            e.preventDefault();
            if (active) handleNodeActivate(active.node);
        }
    };

    const showClear = allowClear && selectedKeys.length > 0 && !disabled && (hovered || focused);

    const comboboxA11y: React.AriaAttributes = {
        'aria-haspopup': 'tree',
        'aria-expanded': open,
        'aria-controls': open ? treeId : undefined,
        'aria-activedescendant': activeId,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledBy,
    };

    const renderNode = (item: FlatNode) => {
        const { node, level } = item;
        const hasChildren = Boolean(node.children?.length);
        const expanded = hasChildren && effectiveExpanded.has(node.key);
        const state = treeCheckable ? checkedState(node) : selectedSet.has(node.key);
        const selected = treeCheckable ? state === true : selectedSet.has(node.key);
        const isActive = activeKey === node.key;
        return (
            <div
                key={node.key}
                id={nodeId(node.key)}
                role="treeitem"
                aria-level={level + 1}
                aria-setsize={item.siblingCount}
                aria-posinset={item.siblingIndex}
                aria-expanded={hasChildren ? expanded : undefined}
                aria-selected={selected}
                aria-checked={treeCheckable ? state : undefined}
                aria-disabled={node.disabled || undefined}
                className={[
                    styles.node,
                    isActive && styles.active,
                    selected && styles.selected,
                    node.disabled && styles.nodeDisabled,
                ]
                    .filter(Boolean)
                    .join(' ')}
                style={{ paddingLeft: 14 + level * 18 }}
                onClick={() => handleNodeActivate(node)}
                onMouseMove={() => {
                    if (!node.disabled) setActiveKey(node.key);
                }}
            >
                {hasChildren ? (
                    <span
                        className={styles.switcher}
                        aria-hidden
                        onClick={(e) => {
                            e.stopPropagation();
                            if (!node.disabled) {
                                setActiveKey(node.key);
                                toggleExpand(node);
                            }
                        }}
                    >
                        {expanded ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
                    </span>
                ) : (
                    <span className={styles.switcherPlaceholder} aria-hidden />
                )}
                {treeCheckable && (
                    <span
                        className={[
                            styles.checkbox,
                            state === true && styles.checkboxChecked,
                            state === 'mixed' && styles.checkboxMixed,
                        ]
                            .filter(Boolean)
                            .join(' ')}
                        aria-hidden
                    >
                        {state === true && <CheckIcon size={12} />}
                        {state === 'mixed' && <span className={styles.checkboxDash} />}
                    </span>
                )}
                <span className={styles.nodeLabel}>{node.label}</span>
                {selected && !treeCheckable && <span className={styles.pillBar} aria-hidden />}
            </div>
        );
    };

    return (
        <div
            className={[styles.wrapper, disabled && styles.disabled, className].filter(Boolean).join(' ')}
            style={style}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={(e) => {
                if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) {
                    setFocused(false);
                }
                onBlur(e);
            }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            <div
                ref={triggerRef}
                className={`${styles.trigger} ${open ? styles.open : ''}`}
                onClick={(e) => {
                    if (disabled) return;
                    if (e.target === searchRef.current && open) return;
                    if (open) closePanel();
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
                            const editingLabel =
                                searchValue === null &&
                                Boolean(displayText) &&
                                labelForInput !== '' &&
                                next.startsWith(labelForInput);
                            const query = editingLabel ? next.slice(labelForInput.length) : next;
                            setSearchValue(query);
                            onSearch?.(query);
                            if (!open) setOpen(true);
                        }}
                    />
                ) : (
                    <span className={displayText ? styles.value : styles.placeholder} title={displayText || undefined}>
                        {displayText || placeholder}
                    </span>
                )}
                {showClear && (
                    <button
                        type="button"
                        className={styles.clear}
                        aria-label={clearAriaLabel}
                        onClick={(e) => {
                            e.stopPropagation();
                            emitChange([], []);
                            onClear?.();
                            focusTrigger();
                        }}
                        onMouseDown={(e) => e.preventDefault()}
                    >
                        <CloseIcon size={12} />
                    </button>
                )}
                <span className={styles.arrow} aria-hidden>
                    <ChevronDownIcon size={14} />
                </span>
            </div>
            {renderPanel?.(
                <div
                    className={styles.dropdown}
                    onMouseDown={(e) => e.preventDefault()}
                    role="tree"
                    id={treeId}
                    aria-label={ariaLabel}
                    aria-labelledby={ariaLabelledBy}
                    aria-multiselectable={isMultiple || undefined}
                >
                    {visible.length === 0 ? (
                        <div className={styles.notFound} role="treeitem" aria-disabled="true" aria-selected="false">
                            {notFoundContent}
                        </div>
                    ) : (
                        visible.map(renderNode)
                    )}
                </div>
            )}
        </div>
    );
};

TreeSelect.displayName = 'TreeSelect';
