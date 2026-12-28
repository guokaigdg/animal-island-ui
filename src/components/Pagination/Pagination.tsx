import { usePortalTheme } from '../../theme/context';
import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';
import styles from './pagination.module.less';

export type PaginationVariant = 'orange' | 'teal';

export interface PaginationProps {
    /** 数据总数 */
    total: number;
    /** 当前页（受控） */
    current?: number;
    /** 默认当前页 */
    defaultCurrent?: number;
    /** 每页条数（受控） */
    pageSize?: number;
    /** 默认每页条数 */
    defaultPageSize?: number;
    /** 页码或每页条数变化时触发 */
    onChange?: (page: number, pageSize: number) => void;
    /** 每页条数变化时触发 */
    onShowSizeChange?: (current: number, size: number) => void;
    /** 是否显示每页条数切换器 */
    showSizeChanger?: boolean;
    /** 可选的每页条数列表 */
    pageSizeOptions?: number[];
    /** 是否显示快速跳转输入框 */
    showQuickJumper?: boolean;
    /** 是否显示总条数文本 */
    showTotal?: boolean;
    /** 是否禁用 */
    disabled?: boolean;
    /** 配色：orange 琥珀橘（DatePicker 范围选择同款，默认）/ teal 青 */
    variant?: PaginationVariant;
    className?: string;
    style?: React.CSSProperties;
}

type PageItem = number | 'ellipsis-left' | 'ellipsis-right';

/** 生成页码序列：首尾页 + 当前页邻域 + 省略号 */
const getPageItems = (current: number, pageCount: number): PageItem[] => {
    if (pageCount <= 7) {
        return Array.from({ length: pageCount }, (_, i) => i + 1);
    }
    const items: PageItem[] = [1];
    if (current > 3) items.push('ellipsis-left');
    const start = Math.max(2, current - 1);
    const end = Math.min(pageCount - 1, current + 1);
    for (let i = start; i <= end; i += 1) items.push(i);
    if (current < pageCount - 2) items.push('ellipsis-right');
    items.push(pageCount);
    return items;
};

const ChevronLeft = () => (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
        <path
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 5l-7 7 7 7"
        />
    </svg>
);

const ChevronRight = () => (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
        <path
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 5l7 7-7 7"
        />
    </svg>
);

const CaretDown = () => (
    <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M12 16.5L5.5 9h13z" />
    </svg>
);

const MENU_GAP = 8;

const SizeChanger: React.FC<{
    value: number;
    options: number[];
    disabled?: boolean;
    onChange: (size: number) => void;
}> = ({ value, options, disabled, onChange }) => {
    const [container, setContainer] = useState<HTMLElement | null>(null);
    const open = container !== null;
    const portalTheme = usePortalTheme();
    const listId = useId();
    const ref = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const [placement, setPlacement] = useState<React.CSSProperties>({});

    useIsomorphicLayoutEffect(() => {
        const trigger = triggerRef.current;
        const list = listRef.current;
        if (!open || !trigger || !list) return;

        const viewport = window.visualViewport;
        const update = () => {
            const rect = trigger.getBoundingClientRect();
            const top = viewport?.offsetTop ?? 0;
            const bottom = top + (viewport?.height ?? window.innerHeight);
            const aboveSpace = Math.floor(rect.top - top - MENU_GAP);
            const belowSpace = Math.floor(bottom - rect.bottom - MENU_GAP);
            // 限高后仍要按完整列表判断能否放下，否则滚动时会误用裁剪后的高度。
            const height = list.scrollHeight;
            const below = height > aboveSpace && belowSpace > aboveSpace;
            const available = below ? belowSpace : aboveSpace;
            const maxHeight = height > available ? Math.max(0, available) : undefined;
            const left = viewport?.offsetLeft ?? 0;
            const right = left + (viewport?.width ?? window.innerWidth);
            const x = Math.max(left, Math.min(rect.left, right - list.offsetWidth));
            const y = below ? rect.bottom + MENU_GAP : rect.top - MENU_GAP;
            const transform = below ? undefined : 'translateY(-100%)';
            setPlacement((prev) =>
                prev.left === x && prev.top === y && prev.transform === transform && prev.maxHeight === maxHeight
                    ? prev
                    : { left: x, top: y, transform, maxHeight, overflowY: maxHeight === undefined ? undefined : 'auto' }
            );
        };
        update();
        const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update);
        observer?.observe(list);
        observer?.observe(trigger);
        // Portal 不随触发器一起被滚动区裁掉，按钮完全移出可见区域后不能留下悬空菜单。
        const visibility =
            typeof IntersectionObserver === 'undefined'
                ? undefined
                : new IntersectionObserver(([entry]) => {
                      if (!entry.isIntersecting) setContainer(null);
                  });
        visibility?.observe(trigger);
        window.addEventListener('resize', update);
        window.addEventListener('scroll', update, true);
        viewport?.addEventListener('resize', update);
        viewport?.addEventListener('scroll', update);
        return () => {
            observer?.disconnect();
            visibility?.disconnect();
            window.removeEventListener('resize', update);
            window.removeEventListener('scroll', update, true);
            viewport?.removeEventListener('resize', update);
            viewport?.removeEventListener('scroll', update);
        };
    }, [open, options.length]);

    useEffect(() => {
        if (!open) return undefined;
        const handleMouseDown = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node) && !listRef.current?.contains(e.target as Node)) {
                setContainer(null);
            }
        };
        document.addEventListener('mousedown', handleMouseDown);
        return () => {
            document.removeEventListener('mousedown', handleMouseDown);
        };
    }, [open]);

    return (
        <div
            className={styles.sizeChanger}
            ref={ref}
            onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget) && !listRef.current?.contains(e.relatedTarget))
                    setContainer(null);
            }}
            onKeyDown={(e) => {
                if (open && e.key === 'Escape') {
                    e.preventDefault();
                    setContainer(null);
                    triggerRef.current?.focus();
                }
            }}
        >
            <button
                type="button"
                ref={triggerRef}
                className={[styles.sizeTrigger, open && styles.sizeTriggerOpen].filter(Boolean).join(' ')}
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                // 可访问名称必须包含可见文本「N 条/页」，否则读屏会听到与屏幕不一致的文案。
                // 用逗号分隔而不是括号：axe 的 label-content-name-mismatch 规则会把括号
                // 后的可见文本判为不匹配（误报），逗号形式可同时满足规则与 WCAG 2.5.3。
                aria-label={`每页 ${value} 条，${value} 条/页`}
                onClick={(e) => {
                    // 菜单要跳出滚动区和异形裁剪，同时留在所属遮罩的层级内。
                    const mask = e.currentTarget.closest<HTMLElement>(
                        '[data-animal-modal-mask], [data-animal-drawer-mask], dialog'
                    );
                    setContainer(open ? null : (mask ?? document.body));
                }}
            >
                <span>{value} 条/页</span>
                <span className={styles.caret}>
                    <CaretDown />
                </span>
            </button>
            {container &&
                createPortal(
                    // 选项不接收焦点，默认的 mousedown 会让触发器先失焦，在 click 前卸载菜单。
                    <ul
                        {...portalTheme}
                        id={listId}
                        ref={listRef}
                        className={styles.sizeList}
                        style={{ ...portalTheme.style, ...placement }}
                        role="listbox"
                        tabIndex={-1}
                        aria-label="选择每页条数"
                        onMouseDown={(e) => e.preventDefault()}
                    >
                        {options.map((opt) => (
                            <li
                                key={opt}
                                role="option"
                                aria-selected={opt === value}
                                className={[styles.sizeOption, opt === value && styles.sizeOptionActive]
                                    .filter(Boolean)
                                    .join(' ')}
                                onClick={() => {
                                    setContainer(null);
                                    if (opt !== value) onChange(opt);
                                }}
                            >
                                {opt} 条/页
                            </li>
                        ))}
                    </ul>,
                    container
                )}
        </div>
    );
};

/** 快速跳转输入框：Enter 或失焦跳页 */
const QuickJumper: React.FC<{ disabled?: boolean; onJump: (page: number) => void }> = ({ disabled, onJump }) => {
    const [text, setText] = useState('');

    const jump = () => {
        const page = parseInt(text, 10);
        setText('');
        if (!Number.isNaN(page)) onJump(page);
    };

    return (
        <span className={styles.jumper}>
            跳至
            <input
                className={styles.jumperInput}
                value={text}
                disabled={disabled}
                inputMode="numeric"
                aria-label="跳转到指定页"
                onChange={(e) => setText(e.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(e) => {
                    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    jump();
                }}
                onBlur={jump}
            />
            页
        </span>
    );
};

export const Pagination: React.FC<PaginationProps> = ({
    total,
    current,
    defaultCurrent = 1,
    pageSize: pageSizeProp,
    defaultPageSize = 10,
    onChange,
    onShowSizeChange,
    showSizeChanger = false,
    pageSizeOptions,
    showQuickJumper = false,
    showTotal = false,
    disabled = false,
    variant = 'orange',
    className,
    style,
}) => {
    const [innerPage, setInnerPage] = useState(defaultCurrent);
    const [innerPageSize, setInnerPageSize] = useState(defaultPageSize);

    const pageSize = pageSizeProp ?? innerPageSize;
    const pageCount = Math.max(1, Math.ceil(Math.max(0, total) / pageSize));
    const page = Math.min(current ?? innerPage, pageCount);
    const items = getPageItems(page, pageCount);

    const changePage = (next: number) => {
        const target = Math.min(Math.max(1, next), pageCount);
        if (target === page) return;
        if (current === undefined) setInnerPage(target);
        onChange?.(target, pageSize);
    };

    const changePageSize = (size: number) => {
        const nextPageCount = Math.max(1, Math.ceil(Math.max(0, total) / size));
        const targetPage = Math.min(page, nextPageCount);
        if (pageSizeProp === undefined) setInnerPageSize(size);
        if (current === undefined) setInnerPage(targetPage);
        onShowSizeChange?.(targetPage, size);
        if (targetPage !== page || size !== pageSize) onChange?.(targetPage, size);
    };

    const rootCls = [styles.pagination, styles[variant], disabled && styles.disabled, className]
        .filter(Boolean)
        .join(' ');

    return (
        <nav className={rootCls} style={style} aria-label="分页">
            {showTotal && <span className={styles.total}>共 {total} 条</span>}
            <button
                type="button"
                className={styles.item}
                disabled={disabled || page <= 1}
                aria-label="上一页"
                onClick={() => changePage(page - 1)}
            >
                <ChevronLeft />
            </button>
            {items.map((item) =>
                typeof item === 'number' ? (
                    <button
                        key={item}
                        type="button"
                        className={[styles.item, item === page && styles.active].filter(Boolean).join(' ')}
                        disabled={disabled}
                        aria-current={item === page ? 'page' : undefined}
                        onClick={() => changePage(item)}
                    >
                        {item}
                    </button>
                ) : (
                    <span key={item} className={styles.ellipsis} aria-hidden="true">
                        ···
                    </span>
                )
            )}
            <button
                type="button"
                className={styles.item}
                disabled={disabled || page >= pageCount}
                aria-label="下一页"
                onClick={() => changePage(page + 1)}
            >
                <ChevronRight />
            </button>
            {showSizeChanger && (
                <SizeChanger
                    value={pageSize}
                    options={pageSizeOptions ?? [10, 20, 50, 100]}
                    disabled={disabled}
                    onChange={changePageSize}
                />
            )}
            {showQuickJumper && <QuickJumper disabled={disabled} onJump={changePage} />}
        </nav>
    );
};

Pagination.displayName = 'Pagination';
