import { ProgressAppearanceDemo } from './ProgressAppearanceDemo';
import React, { useEffect, useState } from 'react';
import { Button, Progress } from '../../../src';
import {
    CodeBlock,
    ApiTable,
    ApiRow,
    sectionStyle,
    sectionTitleStyle,
    DemoTag,
    demoBodyStyle,
    labelStyle,
} from '../../tools';

const S = {
    barRow: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: 14,
        maxWidth: 720,
        width: '100%',
    },
    controls: {
        display: 'flex',
        gap: 12,
        flexWrap: 'wrap' as const,
        alignItems: 'center',
    } as React.CSSProperties,
    trackRow: {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginBottom: 8,
    } as React.CSSProperties,
    trackLabel: {
        minWidth: 56,
        fontSize: 13,
        color: 'var(--animal-text-body)',
        fontWeight: 600,
    } as React.CSSProperties,
    input: {
        flex: 1,
        height: 28,
        padding: '0 12px',
        borderRadius: 14,
        border: '1.5px solid #c4b89e',
        background: 'var(--animal-bg-surface)',
        color: 'var(--animal-text-body)',
        accentColor: 'var(--animal-text-body)',
        fontFamily: 'inherit',
        fontSize: 13,
        fontWeight: 600,
        outline: 'none',
    } as React.CSSProperties,
};

const PROGRESS_API: ApiRow[] = [
    { prop: 'percent', desc: '当前百分比 (0-100,自动 clamp)', type: 'number', defaultVal: '-', required: true },
    { prop: 'size', desc: '尺寸', type: `'small' | 'middle' | 'large'`, defaultVal: "'middle'" },
    { prop: 'showInfo', desc: '是否显示百分比文字（显示在进度条右侧）', type: 'boolean', defaultVal: 'true' },
    {
        prop: 'tone',
        desc: '预设配色：mint / yellow / green / brown / pink；color、variant 优先',
        type: `'mint' | 'yellow' | 'green' | 'brown' | 'pink'`,
        defaultVal: "'mint'",
    },
    {
        prop: 'color',
        desc: '填充颜色（支持 CSS 变量），保留高光；variant 优先',
        type: 'string',
        defaultVal: '薄荷渐变',
    },
    { prop: 'wave', desc: '叠加双层海浪，可与颜色或场景图组合', type: 'boolean', defaultVal: 'false' },
    { prop: 'animated', desc: '海浪动画；0% / 100% 自动静止', type: 'boolean', defaultVal: 'true' },
    {
        prop: 'variant',
        desc: 'fill 背景场景图（优先于 color，从左揭开；不传时为薄荷渐变）',
        type: `'sweet-corner' | 'forest-grove' | 'starry-camp' | 'coffee-break'`,
        defaultVal: '-（不传为薄荷渐变）',
    },
    { prop: 'infoFormat', desc: '自定义文字格式化', type: '(percent: number) => ReactNode', defaultVal: '${percent}%' },
    { prop: 'duration', desc: 'fill 宽度动画时长(秒),0 = 不动画', type: 'number', defaultVal: '0.6' },
    { prop: 'className', desc: '自定义类名', type: 'string', defaultVal: '-' },
    { prop: 'style', desc: '自定义样式', type: 'CSSProperties', defaultVal: '-' },
];

const ProgressDemo: React.FC = () => {
    // 动态滑块控制 percent
    const [pct, setPct] = useState(45);
    // 模拟上传进度
    const [uploadPct, setUploadPct] = useState(0);
    const [uploading, setUploading] = useState(false);
    // 模拟采集经验
    const [expPct, setExpPct] = useState(72);
    // 自定义格式化: 6/10 任务
    const taskPct = 6;

    useEffect(() => {
        if (!uploading) return;
        const id = window.setInterval(() => {
            setUploadPct((p) => {
                if (p >= 100) {
                    window.setTimeout(() => {
                        setUploading(false);
                    }, 600);
                    return 100;
                }
                return p + 5;
            });
        }, 220);
        return () => window.clearInterval(id);
    }, [uploading]);

    return (
        <div style={sectionStyle}>
            <div style={sectionTitleStyle}>
                Progress <DemoTag>进度条</DemoTag> <DemoTag>场景图</DemoTag>
            </div>
            <div style={demoBodyStyle}>
                {/* ---- 0.0 所有配色一览：统一 70% ---- */}
                <div style={labelStyle}>所有配色 — mint / yellow / green / brown / pink（统一 70%）</div>
                <div style={S.barRow}>
                    {(['mint', 'yellow', 'green', 'brown', 'pink'] as const).map((tone) => (
                        <div key={tone} style={S.trackRow}>
                            <span style={S.trackLabel}>{tone}</span>
                            <Progress percent={70} tone={tone} />
                        </div>
                    ))}
                </div>

                {/* ---- 0. 经典场景: 上传/经验/任务 ---- */}
                <div style={labelStyle}>经典场景 — 上传 / 经验 / 任务</div>
                <div style={S.barRow}>
                    {/* 上传进度 */}
                    <div>
                        <div
                            style={{
                                fontSize: 12,
                                color: 'var(--animal-text-color-secondary)',
                                marginBottom: 4,
                                fontWeight: 600,
                            }}
                        >
                            岛屿截图上传
                        </div>
                        <Progress
                            percent={uploadPct}
                            infoFormat={(p: number) => (p >= 100 ? '上传完成 ✓' : `${Math.round(p)}%`)}
                        />
                        <div style={{ marginTop: 8 }}>
                            <Button
                                size="small"
                                type="primary"
                                disabled={uploading}
                                onClick={() => {
                                    setUploadPct(0);
                                    setUploading(true);
                                }}
                            >
                                {uploading ? '上传中…' : '开始上传'}
                            </Button>
                        </div>
                    </div>

                    {/* 岛屿经验 */}
                    <div>
                        <div
                            style={{
                                fontSize: 12,
                                color: 'var(--animal-text-color-secondary)',
                                marginBottom: 4,
                                fontWeight: 600,
                            }}
                        >
                            岛屿评价经验
                        </div>
                        <Progress
                            percent={expPct}
                            infoFormat={(p: number) => `${Math.round((p / 100) * 5000)} / 5000 星`}
                        />
                        <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                            <Button size="small" onClick={() => setExpPct((p) => Math.max(0, p - 10))}>
                                −10
                            </Button>
                            <Button size="small" onClick={() => setExpPct((p) => Math.min(100, p + 10))}>
                                +10
                            </Button>
                        </div>
                    </div>

                    {/* 任务进度 (自定义格式化) */}
                    <div>
                        <div
                            style={{
                                fontSize: 12,
                                color: 'var(--animal-text-color-secondary)',
                                marginBottom: 4,
                                fontWeight: 600,
                            }}
                        >
                            今日 DIY 任务
                        </div>
                        <Progress percent={taskPct} infoFormat={(p: number) => `${Math.round((p / 100) * 10)} / 10`} />
                    </div>
                </div>

                {/* ---- 1. 基础 ---- */}
                <div style={labelStyle}>基础用法</div>
                <div style={S.barRow}>
                    <Progress percent={25} />
                    <Progress percent={50} />
                    <Progress percent={100} />
                </div>

                {/* ---- 2. 尺寸 ---- */}
                <div style={labelStyle}>size — 三档尺寸</div>
                <div style={S.barRow}>
                    <Progress percent={50} size="small" />
                    <Progress percent={50} size="middle" />
                    <Progress percent={50} size="large" />
                </div>

                {/* ---- 2.5 背景场景图 ---- */}
                <div style={labelStyle}>variant — fill 背景场景图（当前进度区域显示场景，从左揭开）</div>
                <div style={S.barRow}>
                    <Progress percent={70} variant="sweet-corner" />
                    <Progress percent={70} variant="forest-grove" />
                    <Progress percent={70} variant="starry-camp" />
                    <Progress percent={70} variant="coffee-break" />
                </div>

                {/* ---- 3. 受控滑块 ---- */}
                <div style={labelStyle}>受控 — 滑块驱动 percent (0–100,自动 clamp)</div>
                <div style={S.trackRow}>
                    <span style={S.trackLabel}>percent:</span>
                    <input
                        type="range"
                        min={0}
                        max={100}
                        value={pct}
                        onChange={(e) => setPct(parseInt(e.target.value, 10))}
                        style={{ flex: 1, accentColor: 'var(--animal-text-body)' }}
                    />
                    <span
                        style={{
                            minWidth: 48,
                            textAlign: 'right',
                            fontWeight: 700,
                            color: 'var(--animal-primary-color)',
                        }}
                    >
                        {pct}%
                    </span>
                </div>
                <Progress percent={pct} />

                {/* ---- 6. 关闭 fill 宽度动画 ---- */}
                <div style={labelStyle}>duration=0 — 关闭 fill 宽度动画</div>
                <Progress percent={pct} duration={0} />

                {/* ---- 7. 无文字 ---- */}
                <div style={labelStyle}>showInfo=false — 只渲染条,不带文字</div>
                <div style={S.barRow}>
                    <Progress percent={66} showInfo={false} />
                </div>
            </div>

            <CodeBlock
                code={`import React, { useState } from 'react';
import { Progress, Button } from 'animal-island-ui';

const App = () => {
    const [pct, setPct] = useState(45);
    return (
        <>
            {/* 基础 - 场景图 fill */}
            <Progress percent={pct} />

            {/* 尺寸 */}
            <Progress percent={50} size="small" />
            <Progress percent={50} size="large" />

            {/* 预设配色：黄色 / 绿色 / 棕色 / 粉色 */}
            <Progress percent={50} tone="yellow" />
            <Progress percent={50} tone="green" />
            <Progress percent={50} tone="brown" />
            <Progress percent={50} tone="pink" />

            {/* fill 背景场景图（传 variant 时生效；不传为纯色） */}
            <Progress percent={50} variant="forest-grove" />

            {/* 自定义格式化 (例如: 5/10 任务) */}
            <Progress
                percent={50}
                infoFormat={p => \`\${Math.round(p/10)}/10\`}
            />

            {/* 关闭 fill 宽度动画 */}
            <Progress percent={pct} duration={0} />

            {/* 无文字 */}
            <Progress percent={75} showInfo={false} />
        </>
    );
};

export default App;`}
            />
            <ProgressAppearanceDemo />
            <ApiTable rows={PROGRESS_API} />
        </div>
    );
};

export default ProgressDemo;
