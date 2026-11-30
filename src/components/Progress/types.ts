import React from 'react';

/**
 * 进度条组件支持的尺寸
 *  - small:  14px 高度
 *  - middle: 24px 高度（默认）
 *  - large:  32px 高度
 */
export type ProgressSize = 'small' | 'middle' | 'large';

/**
 * 进度条 fill 背景场景图
 *  - sweet-corner: 甜点店角（默认）
 *  - forest-grove: 森林树丛
 *  - starry-camp:  星空露营
 *  - coffee-break: 咖啡时光
 */
export type ProgressVariant = 'sweet-corner' | 'forest-grove' | 'starry-camp' | 'coffee-break';

/**
 * 进度条预设配色
 *  - mint:   默认薄荷渐变
 *  - yellow: 精确黄色 #fdca49
 *  - green:  精确绿色 #87bf43
 *  - brown:  精确棕色 #9a835a
 *  - pink:   精确粉色 #f8a6b2
 */
export type ProgressTone = 'mint' | 'yellow' | 'green' | 'brown' | 'pink';

export interface ProgressProps {
    /** 当前百分比，0–100 */
    percent: number;
    /** 尺寸 */
    size?: ProgressSize;
    /** 是否显示百分比文字（显示在进度条右侧） */
    showInfo?: boolean;
    /** fill 背景场景图，优先于 color / tone；不传时回落到 color、tone 或薄荷渐变 */
    variant?: ProgressVariant;
    /** 预设配色；默认 mint。显式 color / variant 优先于 tone */
    tone?: ProgressTone;
    /** 自定义填充色，支持 CSS 颜色与变量；保留高光且完成时不变回薄荷色 */
    color?: string;
    /** 是否叠加双层海浪，默认 false，可与 tone / color / variant 组合 */
    wave?: boolean;
    /** 是否播放海浪动画，默认 true；0% / 100% 时自动静止 */
    animated?: boolean;
    /** 自定义文字格式化（默认 `${percent}%`） */
    infoFormat?: (percent: number) => React.ReactNode;
    /** 进度条 fill 宽度动画时长（秒），0 = 不动画；海浪播放由 animated 控制 */
    duration?: number;
    /** 自定义类名 */
    className?: string;
    /** 自定义样式 */
    style?: React.CSSProperties;
    /** 无可见标题时给 progressbar 一个无障碍标签（WCAG aria-progressbar-name 必需） */
    'aria-label'?: string;
    /** 关联外部可见标题的 id */
    'aria-labelledby'?: string;
}
