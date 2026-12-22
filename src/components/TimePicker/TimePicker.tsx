import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat.js';
import { usePickerPanel } from '../../internal/usePickerPanel';
import styles from './time-picker.module.less';

// 严格解析插件：拒绝 24:00:00 / 09:60:00 这类越界值，而不是让宽松解析进位到次日 / 下一小时
dayjs.extend(customParseFormat);

export type TimePickerSize = 'small' | 'middle' | 'large';

export type TimePickerStatus = 'error' | 'warning';

/** 时分秒对象 */
export type TimePart = { h: number; m: number; s: number };

export interface TimePickerProps {
    /** 当前选中时间（受控），格式 HH:mm:ss；清空态传 null */
    value?: string | null;
    /** 默认选中时间（非受控），格式 HH:mm:ss */
    defaultValue?: string;
    /** 值变化回调，清空时返回 null */
    onChange?: (value: string | null) => void;
    /** 占位文本 */
    placeholder?: string;
    /** 是否禁用 */
    disabled?: boolean;
    /** 是否允许一键清空 */
    allowClear?: boolean;
    /** 尺寸 */
    size?: TimePickerSize;
    /** 校验状态 */
    status?: TimePickerStatus;
    /** 展示格式，支持 dayjs 核心时间 token（HH / mm / ss / h / A 等），默认 HH:mm:ss；包含 ss 时面板显示秒列。
     *  时间值不带日期，请不要使用日期 token —— 它们会渲染内部锚点日期。 */
    format?: string;
    /** 小时步进（默认 1） */
    hourStep?: number;
    /** 分钟步进（默认 1） */
    minuteStep?: number;
    /** 秒步进（默认 1） */
    secondStep?: number;
    /** 受控展开状态 */
    open?: boolean;
    /** 展开状态变化回调 */
    onOpenChange?: (open: boolean) => void;
    /** 对外暴露的无障碍标签（无可见 label 时使用） */
    'aria-label'?: string;
    /** 关联外部可见 label 的 id */
    'aria-labelledby'?: string;
    /** 额外类名 */
    className?: string;
    /** 行内样式 */
    style?: React.CSSProperties;
}

const pad2 = (n: number) => `${n}`.padStart(2, '0');

// 时间值没有日期；固定锚点让解析/格式化不受宿主时区当天的夏令时空洞影响
const TIME_ANCHOR = '2000-01-01';

// 与旧版正则一致：字段允许 1–2 位，秒可省略。
// 锚点日期写成 token：strict 解析不接受格式串里的字面量日期。
const TIME_PARSE_FORMATS = ['H', 'HH'].flatMap((hour) =>
    ['m', 'mm'].flatMap((minute) => [
        `YYYY-MM-DD ${hour}:${minute}`,
        `YYYY-MM-DD ${hour}:${minute}:s`,
        `YYYY-MM-DD ${hour}:${minute}:ss`,
    ])
);

/** 将 HH:mm:ss 字符串解析为时分秒对象，非法输入返回 null */
const parseTime = (value: string | null | undefined): TimePart | null => {
    if (!value) return null;
    const parsed = dayjs(`${TIME_ANCHOR} ${value}`, TIME_PARSE_FORMATS, true);
    if (!parsed.isValid()) return null;
    return { h: parsed.hour(), m: parsed.minute(), s: parsed.second() };
};

/** 把时分秒挂到固定锚点上，仅用于格式化/序列化 */
const toDayjs = (part: TimePart) => dayjs(TIME_ANCHOR).hour(part.h).minute(part.m).second(part.s);

/** 将时分秒序列化为 HH:mm:ss */
const toValue = (part: TimePart) => toDayjs(part).format('HH:mm:ss');

/** 按 dayjs 模板格式化时间 */
const formatTime = (part: TimePart, format: string) => toDayjs(part).format(format);

/** 面板是否展示秒列：format 中未转义的 ss */
const hasSeconds = (format: string) => format.replace(/\[[^\]]*]/g, '').includes('ss');

export const TimePicker: React.FC<TimePickerProps> = ({
    value,
    defaultValue,
    onChange,
    placeholder = '请选择时间',
    disabled = false,
    allowClear = false,
    size = 'middle',
    status,
    format = 'HH:mm:ss',
    hourStep = 1,
    minuteStep = 1,
    secondStep = 1,
    open: openProp,
    onOpenChange,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    className,
    style,
}) => {
    const [innerValue, setInnerValue] = useState<string | null>(defaultValue ?? null);
    const [innerOpen, setInnerOpen] = useState(false);
    const [pending, setPending] = useState<TimePart | null>(() => parseTime(defaultValue));
    const hourListRef = useRef<HTMLDivElement>(null);
    const minuteListRef = useRef<HTMLDivElement>(null);
    const secondListRef = useRef<HTMLDivElement>(null);

    const isControlled = value !== undefined;
    const currentValue = isControlled ? (value ?? null) : innerValue;
    const parsed = parseTime(currentValue);
    const open = openProp !== undefined ? openProp : innerOpen;

    const idPrefix = `animal-time-picker-${useId().replace(/:/g, '')}`;
    const panelId = `${idPrefix}-panel`;

    // 打开面板时重置待选值所用到的当前值引用，避免值变化本身触发重置
    const valueRef = useRef(currentValue);
    useEffect(() => {
        valueRef.current = currentValue;
    }, [currentValue]);

    const setOpen = useCallback(
        (next: boolean) => {
            if (openProp === undefined) setInnerOpen(next);
            onOpenChange?.(next);
        },
        [openProp, onOpenChange]
    );

    const { triggerRef, renderPanel, visible, closing, closePanel, onBlur, onKeyDownCapture } = usePickerPanel(
        open,
        () => setOpen(false)
    );

    const hasPanel = Boolean(renderPanel);
    useEffect(() => {
        if (!hasPanel) return;
        const part = parseTime(valueRef.current) ?? { h: 0, m: 0, s: 0 };
        setPending(part);
        const center = (list: HTMLDivElement | null, unit: number, step: number) => {
            if (!list) return;
            const item = list.children[Math.floor(unit / Math.max(1, step))];
            if (!(item instanceof HTMLElement)) return;
            list.scrollTop = item.offsetTop - list.offsetTop + (item.offsetHeight - list.clientHeight) / 2;
        };
        center(hourListRef.current, part.h, hourStep);
        center(minuteListRef.current, part.m, minuteStep);
        if (hasSeconds(format)) center(secondListRef.current, part.s, secondStep);
    }, [hasPanel, format, hourStep, minuteStep, secondStep]);

    // 点击某列数值：更新待选时间（触发区实时显示）
    const pickUnit = (part: TimePart) => setPending(part);

    // 此刻：待选时间设为当前时间
    const setNow = () => {
        const now = dayjs();
        setPending({ h: now.hour(), m: now.minute(), s: now.second() });
    };

    // 确定：值有变化时提交，随后关闭面板
    const confirmTime = () => {
        if (!pending) return;
        const next = toValue(pending);
        if (next !== currentValue) {
            if (!isControlled) setInnerValue(next);
            onChange?.(next);
        }
        closePanel();
        triggerRef.current?.focus();
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!isControlled) setInnerValue(null);
        onChange?.(null);
        triggerRef.current?.focus();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (disabled || closing) return;
        const { key } = e;
        // 面板和清除按钮自行处理原生激活键，Escape 仍可从面板内关闭。
        if (e.target !== triggerRef.current && key !== 'Escape') return;
        if (!open) {
            if (key === 'Enter' || key === ' ' || key === 'ArrowDown' || key === 'ArrowUp') {
                e.preventDefault();
                setOpen(true);
            }
            return;
        }
        if (key === 'Escape') {
            e.preventDefault();
            closePanel();
            triggerRef.current?.focus();
        } else if (key === 'Enter') {
            e.preventDefault();
            confirmTime();
        }
    };

    const base = pending ?? { h: 0, m: 0, s: 0 };
    const hours = Array.from({ length: 24 }, (_, i) => i).filter((h) => h % Math.max(1, hourStep) === 0);
    const minutes = Array.from({ length: 60 }, (_, i) => i).filter((m) => m % Math.max(1, minuteStep) === 0);
    const seconds = hasSeconds(format)
        ? Array.from({ length: 60 }, (_, i) => i).filter((s) => s % Math.max(1, secondStep) === 0)
        : [];

    const triggerCls = [
        styles.trigger,
        styles[`trigger-${size}`],
        status && styles[`trigger-${status}`],
        open && styles['trigger-open'],
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div
            className={[styles.wrapper, disabled && styles['wrapper-disabled'], className].filter(Boolean).join(' ')}
            style={style}
            onKeyDown={handleKeyDown}
            onKeyDownCapture={onKeyDownCapture}
            onBlur={onBlur}
        >
            <div
                ref={triggerRef}
                role="combobox"
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-controls={open ? panelId : undefined}
                aria-disabled={disabled || undefined}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledBy}
                tabIndex={disabled ? -1 : 0}
                className={triggerCls}
                onClick={() => !disabled && !closing && setOpen(!open)}
            >
                <span className={currentValue ? styles.value : styles.placeholder}>
                    {open && pending ? formatTime(pending, format) : parsed ? formatTime(parsed, format) : placeholder}
                </span>
                {allowClear && currentValue && !disabled && (
                    <button
                        type="button"
                        className={styles.clear}
                        aria-label="清除时间"
                        onClick={handleClear}
                        onMouseDown={(e) => e.preventDefault()}
                    >
                        ×
                    </button>
                )}
                <span className={styles.clockIcon} aria-hidden>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.4" />
                        <path d="M7 4.2V7l2 1.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                </span>
            </div>
            {renderPanel?.(
                <div
                    id={panelId}
                    role="dialog"
                    onMouseDown={(event) => event.preventDefault()}
                    aria-label="选择时间"
                    className={`${styles.panel} ${!hasSeconds(format) ? styles.panelNoSeconds : ''} ${
                        closing ? styles.panelClosing : visible ? styles.panelVisible : ''
                    }`}
                >
                    <div className={styles.columns}>
                        <div className={styles.column}>
                            <div className={styles.columnTitle}>时</div>
                            <div ref={hourListRef} className={styles.columnList}>
                                {hours.map((h) => (
                                    <button
                                        key={h}
                                        type="button"
                                        className={`${styles.option} ${base.h === h ? styles.optionSelected : ''}`}
                                        aria-label={`${h} 时`}
                                        onClick={() => pickUnit({ ...base, h })}
                                    >
                                        {pad2(h)}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className={styles.column}>
                            <div className={styles.columnTitle}>分</div>
                            <div ref={minuteListRef} className={styles.columnList}>
                                {minutes.map((m) => (
                                    <button
                                        key={m}
                                        type="button"
                                        className={`${styles.option} ${base.m === m ? styles.optionSelected : ''}`}
                                        aria-label={`${m} 分`}
                                        onClick={() => pickUnit({ ...base, m })}
                                    >
                                        {pad2(m)}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {seconds.length > 0 && (
                            <div className={styles.column}>
                                <div className={styles.columnTitle}>秒</div>
                                <div ref={secondListRef} className={styles.columnList}>
                                    {seconds.map((s) => (
                                        <button
                                            key={s}
                                            type="button"
                                            className={`${styles.option} ${base.s === s ? styles.optionSelected : ''}`}
                                            aria-label={`${s} 秒`}
                                            onClick={() => pickUnit({ ...base, s })}
                                        >
                                            {pad2(s)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                    <div className={styles.footer}>
                        <button type="button" className={styles.footerBtn} onClick={setNow}>
                            此刻
                        </button>
                        <button type="button" className={styles.confirmBtn} onClick={confirmTime}>
                            确定
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

TimePicker.displayName = 'TimePicker';
