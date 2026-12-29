import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import classNames from 'classnames';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';
import styles from './uptime-bar.module.less';

/** 单个时间片状态 */
export type UptimeBarStatus = 'operational' | 'degraded' | 'outage' | 'maintenance' | 'unknown';

/** 状态条高度尺寸 */
export type UptimeBarSize = 'small' | 'middle' | 'large';

/** 单个历史状态点 */
export interface UptimeBarItem {
    /** 稳定键值，滚动更新时用于跟踪高亮和键盘焦点；缺省时回退下标 */
    key?: string | number;
    /** 当前时间片状态 */
    status: UptimeBarStatus;
    /** 时间或分类标签（如 "2026-03-01"、"14:20"） */
    label?: React.ReactNode;
    /** 补充说明（如 "延迟 38ms · 丢包 0%"） */
    description?: React.ReactNode;
    /** 单点自定义颜色，覆盖状态默认色 */
    color?: string;
    /** 自定义该时间片的气泡内容，优先于 tooltipRender 与默认展示 */
    tooltip?: React.ReactNode;
    /** 屏幕阅读器可读标签，缺省时按 label、状态与说明自动拼接 */
    ariaLabel?: string;
}

export interface UptimeBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
    /** 历史状态点列表（按时间顺序从左到右排列） */
    items: readonly UptimeBarItem[];
    /** 柱高尺寸，默认 middle */
    size?: UptimeBarSize;
    /** 是否显示悬浮/聚焦气泡，默认 true */
    tooltip?: boolean;
    /** 自定义气泡内容渲染；返回 null/undefined/false 或空字符串时隐藏气泡 */
    tooltipRender?: (item: UptimeBarItem, index: number) => React.ReactNode;
    /** 底部左侧起始标签（如 "90 天前"） */
    startLabel?: React.ReactNode;
    /** 底部中间汇总文案（如 "99.92% 可用"） */
    summary?: React.ReactNode;
    /** 底部右侧结束标签（如 "今天"） */
    endLabel?: React.ReactNode;
    /** 各状态默认文案覆盖，作用于默认气泡和无障碍标签 */
    statusLabels?: Partial<Record<UptimeBarStatus, string>>;
    /** 点击或键盘激活（Enter / Space）单个状态条时回调 */
    onItemClick?: (item: UptimeBarItem, index: number) => void;
    /** 高亮时间片或其下标变化时回调，无高亮项时传 (null, null) */
    onActiveChange?: (item: UptimeBarItem | null, index: number | null) => void;
    /** 数据为空时的提示内容 */
    emptyText?: React.ReactNode;
    /** 是否启用入场微动效，默认 true；系统开启减少动效时自动关闭 */
    animated?: boolean;
}

const DEFAULT_STATUS_LABELS: Record<UptimeBarStatus, string> = {
    operational: '正常',
    degraded: '降级',
    outage: '故障',
    maintenance: '维护中',
    unknown: '无数据',
};

const SIZE_CLASS: Record<UptimeBarSize, string> = {
    small: styles['size-small'],
    middle: styles['size-middle'],
    large: styles['size-large'],
};

const STATUS_CLASS: Record<UptimeBarStatus, string> = {
    operational: styles['status-operational'],
    degraded: styles['status-degraded'],
    outage: styles['status-outage'],
    maintenance: styles['status-maintenance'],
    unknown: styles['status-unknown'],
};

const MAX_STAGGER_MS = 240;
const ARROW_EDGE_INSET = 14;
const TOOLTIP_GAP = 12;

function itemKey(item: UptimeBarItem, index: number): string {
    return item.key === undefined ? `index:${index}` : `${typeof item.key}:${item.key}`;
}

function readableText(node: React.ReactNode): string | null {
    if (typeof node === 'string') {
        const trimmed = node.trim();
        return trimmed.length > 0 ? trimmed : null;
    }
    if (typeof node === 'number') return String(node);
    return null;
}

function buildAriaLabel(item: UptimeBarItem, index: number, statusText: string): string {
    if (item.ariaLabel) return item.ariaLabel;
    const parts = [readableText(item.label) ?? `第 ${index + 1} 项`, statusText, readableText(item.description)];
    return parts.filter(Boolean).join('，');
}

interface TipCoords {
    left: number;
    arrowLeft: number;
    below: boolean;
}

function createScrollInsetResolver(view: Window) {
    const cache = new Map<string, number>();
    return (value: string, height: number): number => {
        if (!value || value === 'auto') return 0;
        if (value.endsWith('px')) return parseFloat(value);
        if (value.endsWith('%')) return (parseFloat(value) * height) / 100;

        // 混合单位的 calc() 会保留在计算样式中。让浏览器按滚动区域的高度求值，滚动时复用结果。
        const key = `${height}:${value}`;
        const cached = cache.get(key);
        if (cached !== undefined) return cached;
        const box = view.document.createElement('div');
        box.style.cssText = `all:initial;position:fixed;top:0;left:0;visibility:hidden;contain:strict;width:0;height:${height}px`;
        const probe = view.document.createElement('div');
        probe.style.cssText = 'all:initial;display:block';
        probe.style.height = value;
        box.appendChild(probe);
        view.document.body.appendChild(box);
        try {
            const inset = parseFloat(view.getComputedStyle(probe).height) || 0;
            cache.set(key, inset);
            return inset;
        } finally {
            box.remove();
        }
    };
}

function createPlacement(wrap: HTMLElement, tip: HTMLElement, view: Window, observer?: ResizeObserver) {
    const { documentElement: root, body } = wrap.ownerDocument;
    const scrollInset = createScrollInsetResolver(view);
    const observed = new Set<HTMLElement>();
    return (rect: DOMRect): boolean => {
        const rootStyle = view.getComputedStyle(root);
        const height = root.clientHeight || view.innerHeight;
        const viewport = view.visualViewport;
        const viewportTop = viewport?.offsetTop ?? 0;
        // 根元素的 scroll-padding 作用于视口，即使 overflow 为 visible 也不能跳过。
        let top = Math.max(viewportTop, scrollInset(rootStyle.scrollPaddingTop, height));
        let bottom = Math.min(
            viewportTop + (viewport?.height ?? height),
            height - scrollInset(rootStyle.scrollPaddingBottom, height)
        );
        for (let parent = wrap.parentElement; parent && parent !== root; parent = parent.parentElement) {
            // 此时 body 的 overflow 由视口接管，body 自身可能只有一条轨道高。
            if (parent === body && rootStyle.overflowY === 'visible') continue;
            const style = view.getComputedStyle(parent);
            if (!style.overflowY || style.overflowY === 'visible') continue;
            if (observer && !observed.has(parent)) {
                observer.observe(parent);
                observed.add(parent);
            }
            if (!parent.offsetHeight) continue;
            const bounds = parent.getBoundingClientRect();
            const scale = bounds.height / parent.offsetHeight;
            const start = bounds.top + parent.clientTop * scale;
            const size = parent.clientHeight;
            top = Math.max(top, start + scrollInset(style.scrollPaddingTop, size) * scale);
            bottom = Math.min(bottom, start + (size - scrollInset(style.scrollPaddingBottom, size)) * scale);
        }
        const scale = wrap.offsetHeight ? rect.height / wrap.offsetHeight : 1;
        const above = rect.top - top;
        return above < (tip.offsetHeight + TOOLTIP_GAP) * scale && bottom - rect.bottom > above;
    };
}

export const UptimeBar: React.FC<UptimeBarProps> = ({
    items,
    size = 'middle',
    tooltip = true,
    tooltipRender,
    startLabel,
    summary,
    endLabel,
    statusLabels,
    onItemClick,
    onActiveChange,
    emptyText = '暂无状态记录',
    animated = true,
    className,
    style,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    ...rest
}) => {
    const [activeKey, setActiveKey] = useState<string | null>(null);
    const [rovingKey, setRovingKey] = useState<string | null>(null);
    const focusDismissed = useRef(false);
    const lastActive = useRef<{ key: string; index: number } | null>(null);
    const [tipCoords, setTipCoords] = useState<TipCoords | null>(null);

    const wrapRef = useRef<HTMLDivElement>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);
    const barRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const tooltipId = `animal-uptime-tip-${useId().replace(/:/g, '')}`;

    const keys = items.map(itemKey);
    const activeIndex = activeKey === null ? -1 : keys.indexOf(activeKey);
    const rovingIndex = rovingKey === null ? 0 : keys.indexOf(rovingKey);

    useIsomorphicLayoutEffect(() => {
        barRefs.current.length = items.length;
        if (rovingIndex < 0) setRovingKey(null);
        if (activeKey === null || activeIndex < 0) {
            if (activeKey !== null) setActiveKey(null);
            if (lastActive.current) {
                lastActive.current = null;
                onActiveChange?.(null, null);
            }
            return;
        }

        // 滚动窗口会改变同一时间片的下标，单纯重建数组则不应重复通知。
        if (lastActive.current?.key === activeKey && lastActive.current.index === activeIndex) return;
        lastActive.current = { key: activeKey, index: activeIndex };
        onActiveChange?.(items[activeIndex], activeIndex);
    }, [activeKey, activeIndex, rovingIndex, items, onActiveChange]);

    const resolveStatusText = useCallback(
        (status: UptimeBarStatus) => statusLabels?.[status] ?? DEFAULT_STATUS_LABELS[status],
        [statusLabels]
    );

    const activeItem = items[activeIndex];
    let tooltipContent: React.ReactNode = null;
    if (tooltip && activeItem) {
        if (activeItem.tooltip !== undefined) {
            tooltipContent = activeItem.tooltip;
        } else if (tooltipRender) {
            tooltipContent = tooltipRender(activeItem, activeIndex);
        } else {
            const statusText = resolveStatusText(activeItem.status);
            const dotStyle = activeItem.color
                ? ({ '--animal-uptime-bar-color': activeItem.color } as React.CSSProperties)
                : undefined;
            tooltipContent = (
                <div className={styles.tooltipDefault}>
                    {activeItem.label !== undefined && activeItem.label !== null && (
                        <div className={styles.tooltipLabel}>{activeItem.label}</div>
                    )}
                    <div className={styles.tooltipStatusRow}>
                        <span
                            className={classNames(
                                styles.tooltipDot,
                                !activeItem.color && STATUS_CLASS[activeItem.status]
                            )}
                            style={dotStyle}
                            aria-hidden
                        />
                        <span>{statusText}</span>
                    </div>
                    {activeItem.description !== undefined && activeItem.description !== null && (
                        <div className={styles.tooltipDesc}>{activeItem.description}</div>
                    )}
                </div>
            );
        }
    }

    const showTooltip =
        tooltip &&
        activeIndex >= 0 &&
        tooltipContent !== null &&
        tooltipContent !== undefined &&
        tooltipContent !== false &&
        tooltipContent !== '';

    useEffect(() => {
        const wrap = wrapRef.current;
        if (!showTooltip || !wrap) return;
        const doc = wrap.ownerDocument;
        const onEscape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return;
            if (wrap.contains(doc.activeElement)) return;
            setActiveKey(null);
        };
        doc.addEventListener('keydown', onEscape);
        return () => doc.removeEventListener('keydown', onEscape);
    }, [showTooltip]);

    useIsomorphicLayoutEffect(() => {
        if (!showTooltip) {
            setTipCoords((prev) => (prev === null ? prev : null));
            return;
        }
        const wrap = wrapRef.current;
        const bar = barRefs.current[activeIndex];
        const tip = tooltipRef.current;
        const view = wrap?.ownerDocument.defaultView;
        if (!wrap || !bar || !tip || !view) return;

        let previous: DOMRect;
        const measure = (rect: DOMRect) => {
            previous = rect;
            // 绝对定位使用轨道局部坐标，不能混用经过祖先 transform 缩放的视口宽度。
            const width = wrap.clientWidth;
            const tipWidth = tip.offsetWidth;
            if (width <= 0 || tipWidth <= 0) return;

            const center = bar.offsetLeft + bar.offsetWidth / 2;
            const maxLeft = Math.max(0, width - tipWidth);
            const left = Math.min(Math.max(center - tipWidth / 2, 0), maxLeft);
            const arrowMin = Math.min(ARROW_EDGE_INSET, tipWidth / 2);
            const arrowMax = Math.max(arrowMin, tipWidth - ARROW_EDGE_INSET);
            const arrowLeft = Math.min(Math.max(center - left, arrowMin), arrowMax);
            const below = placeBelow(rect);

            setTipCoords((prev) =>
                prev && prev.left === left && prev.arrowLeft === arrowLeft && prev.below === below
                    ? prev
                    : { left, arrowLeft, below }
            );
        };
        const update = () => measure(wrap.getBoundingClientRect());
        const observer = view.ResizeObserver ? new view.ResizeObserver(update) : undefined;
        const placeBelow = createPlacement(wrap, tip, view, observer);
        // 上方内容折叠只会移动轨道，ResizeObserver 不会触发。
        const track = () => {
            const rect = wrap.getBoundingClientRect();
            if (rect.top !== previous.top || rect.bottom !== previous.bottom) measure(rect);
            frame = view.requestAnimationFrame(track);
        };
        update();
        let frame = view.requestAnimationFrame(track);
        observer?.observe(wrap);
        observer?.observe(tip);
        view.addEventListener('scroll', update, true);
        view.addEventListener('resize', update);
        view.visualViewport?.addEventListener('resize', update);
        view.visualViewport?.addEventListener('scroll', update);
        return () => {
            view.cancelAnimationFrame(frame);
            observer?.disconnect();
            view.removeEventListener('scroll', update, true);
            view.removeEventListener('resize', update);
            view.visualViewport?.removeEventListener('resize', update);
            view.visualViewport?.removeEventListener('scroll', update);
        };
    }, [showTooltip, activeIndex, items.length, activeItem, size]);

    const moveFocus = (targetIndex: number) => {
        const clamped = Math.min(Math.max(targetIndex, 0), items.length - 1);
        focusDismissed.current = false;
        barRefs.current[clamped]?.focus();
        setActiveKey(keys[clamped]);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
        switch (event.key) {
            case 'ArrowRight':
                event.preventDefault();
                moveFocus(index + 1);
                break;
            case 'ArrowLeft':
                event.preventDefault();
                moveFocus(index - 1);
                break;
            case 'Home':
                event.preventDefault();
                moveFocus(0);
                break;
            case 'End':
                event.preventDefault();
                moveFocus(items.length - 1);
                break;
            case 'Escape':
                if (activeIndex >= 0) {
                    event.preventDefault();
                    focusDismissed.current = true;
                    setActiveKey(null);
                }
                break;
            default:
                break;
        }
    };

    const handleWrapBlur = (event: React.FocusEvent<HTMLDivElement>) => {
        if (!wrapRef.current?.contains(event.relatedTarget as Node | null)) {
            setActiveKey(null);
        }
    };

    const hasStart = startLabel !== undefined && startLabel !== null;
    const hasSummary = summary !== undefined && summary !== null;
    const hasEnd = endLabel !== undefined && endLabel !== null;
    const hasFooter = hasStart || hasSummary || hasEnd;

    const tipStyle = {
        [tipCoords?.below ? 'top' : 'bottom']: `calc(100% + ${TOOLTIP_GAP}px)`,
        left: tipCoords ? tipCoords.left : '50%',
        transform: tipCoords ? undefined : 'translateX(-50%)',
        '--animal-uptime-arrow-left': tipCoords ? `${tipCoords.arrowLeft}px` : undefined,
    } as React.CSSProperties;

    return (
        <div
            className={classNames(styles.uptimeBar, className)}
            style={style}
            role="group"
            aria-label={ariaLabelledby ? ariaLabel : (ariaLabel ?? '运行状态记录')}
            aria-labelledby={ariaLabelledby}
            {...rest}
        >
            {items.length === 0 ? (
                <div className={styles.empty}>{emptyText}</div>
            ) : (
                <div
                    ref={wrapRef}
                    className={styles.trackWrap}
                    onMouseLeave={({ currentTarget }) => {
                        const hasFocus = currentTarget.contains(currentTarget.ownerDocument.activeElement);
                        setActiveKey(hasFocus && !focusDismissed.current ? rovingKey : null);
                    }}
                    onBlur={handleWrapBlur}
                >
                    {showTooltip && (
                        <div
                            ref={tooltipRef}
                            id={tooltipId}
                            role="tooltip"
                            className={styles.tooltip}
                            data-placement={tipCoords?.below ? 'bottom' : 'top'}
                            style={tipStyle}
                        >
                            {tooltipContent}
                        </div>
                    )}
                    <div
                        className={classNames(styles.track, SIZE_CLASS[size])}
                        style={{ '--animal-uptime-count': items.length } as React.CSSProperties}
                    >
                        {items.map((item, index) => {
                            const statusText = resolveStatusText(item.status);
                            const isActive = activeIndex === index;
                            const key = keys[index];
                            const delayMs =
                                animated && items.length > 1
                                    ? Math.round((MAX_STAGGER_MS * index) / (items.length - 1))
                                    : 0;
                            const barStyle: React.CSSProperties = {
                                ...(item.color ? { '--animal-uptime-bar-color': item.color } : undefined),
                                ...(animated ? { '--animal-uptime-delay': `${delayMs}ms` } : undefined),
                            } as React.CSSProperties;

                            return (
                                <button
                                    key={key}
                                    ref={(node) => {
                                        barRefs.current[index] = node;
                                    }}
                                    type="button"
                                    tabIndex={index === Math.max(0, rovingIndex) ? 0 : -1}
                                    className={classNames(
                                        styles.bar,
                                        !item.color && STATUS_CLASS[item.status],
                                        isActive && styles.barActive,
                                        onItemClick && styles.clickable,
                                        animated && styles.animated
                                    )}
                                    style={barStyle}
                                    aria-label={buildAriaLabel(item, index, statusText)}
                                    aria-describedby={isActive && showTooltip ? tooltipId : undefined}
                                    onMouseEnter={() => setActiveKey(key)}
                                    onFocus={() => {
                                        focusDismissed.current = false;
                                        setRovingKey(key);
                                        setActiveKey(key);
                                    }}
                                    onKeyDown={(event) => handleKeyDown(event, index)}
                                    onClick={() => onItemClick?.(item, index)}
                                />
                            );
                        })}
                    </div>
                </div>
            )}

            {hasFooter && (
                <div className={styles.footer}>
                    {hasStart && <span className={styles.footerLabel}>{startLabel}</span>}
                    {hasStart && (hasSummary || hasEnd) && <span className={styles.footerRule} aria-hidden />}
                    {hasSummary && <span className={styles.footerSummary}>{summary}</span>}
                    {hasSummary && hasEnd && <span className={styles.footerRule} aria-hidden />}
                    {hasEnd && <span className={styles.footerLabel}>{endLabel}</span>}
                </div>
            )}
        </div>
    );
};

UptimeBar.displayName = 'UptimeBar';
