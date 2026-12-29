import React, { useState } from 'react';
import dayjs from 'dayjs';
import { Card, Tag, UptimeBar, type UptimeBarItem, type UptimeBarStatus } from '../../../src';
import {
    ApiTable,
    type ApiRow,
    CodeBlock,
    DemoTag,
    demoBodyStyle,
    labelStyle,
    sectionStyle,
    sectionTitleStyle,
} from '../../tools';

interface ProbeSample extends UptimeBarItem {
    latencyMs: number;
    lossPct: number;
}

function probeDetails(sample: ProbeSample): string[] {
    if (sample.status === 'unknown') return ['探针离线 · 暂无数据'];
    if (sample.status === 'maintenance') return ['节点计划维护中'];
    return [`延迟 ${sample.latencyMs}ms`, `丢包 ${sample.lossPct}%`];
}

/** 生成确定性的 90 天服务可用率演示数据 */
function buildServiceHistory(
    degradedDays: number[],
    outageDays: number[],
    maintenanceDays: number[] = []
): UptimeBarItem[] {
    const degradedSet = new Set(degradedDays);
    const outageSet = new Set(outageDays);
    const maintenanceSet = new Set(maintenanceDays);
    const today = dayjs();
    return Array.from({ length: 90 }, (_, index) => {
        const label = today.subtract(89 - index, 'day').format('YYYY-MM-DD');
        if (outageSet.has(index)) {
            return { key: index, status: 'outage', label, description: '核心接口短暂不可用（约 6 分钟）' };
        }
        if (degradedSet.has(index)) {
            return { key: index, status: 'degraded', label, description: '部分请求响应偏慢' };
        }
        if (maintenanceSet.has(index)) {
            return { key: index, status: 'maintenance', label, description: '计划内版本维护' };
        }
        return { key: index, status: 'operational', label, description: '全天运行平稳' };
    });
}

/** 生成确定性的探针 48 次探测样本（含延迟与丢包率） */
function buildProbeSamples(
    baseLatency: number,
    spikes: Record<number, { latencyMs: number; lossPct: number; status: UptimeBarStatus }>
): ProbeSample[] {
    return Array.from({ length: 48 }, (_, index) => {
        const hour = String(Math.floor(index / 2)).padStart(2, '0');
        const minute = index % 2 === 0 ? '00' : '30';
        const label = `${hour}:${minute}`;
        const hit = spikes[index];
        if (hit) {
            return {
                key: index,
                status: hit.status,
                label,
                latencyMs: hit.latencyMs,
                lossPct: hit.lossPct,
            };
        }
        const jitter = ((index * 7) % 9) - 4;
        return {
            key: index,
            status: 'operational',
            label,
            latencyMs: baseLatency + jitter,
            lossPct: 0,
        };
    });
}

const API_HISTORY = buildServiceHistory([0, 1, 6, 7, 14, 19, 21, 22, 30, 31, 41, 43, 66, 74, 75], [50, 65, 80], [28]);

const PROBE_NODES: Array<{
    name: string;
    region: string;
    uptime: string;
    samples: ProbeSample[];
}> = [
    {
        name: '香港 BGP-01',
        region: 'HKG',
        uptime: '99.92%',
        samples: buildProbeSamples(26, {
            11: { latencyMs: 142, lossPct: 1.5, status: 'degraded' },
            29: { latencyMs: 168, lossPct: 2.0, status: 'degraded' },
        }),
    },
    {
        name: '东京 CN2-02',
        region: 'NRT',
        uptime: '99.35%',
        samples: buildProbeSamples(48, {
            6: { latencyMs: 215, lossPct: 4.5, status: 'degraded' },
            19: { latencyMs: 0, lossPct: 100, status: 'outage' },
            20: { latencyMs: 188, lossPct: 3.0, status: 'degraded' },
            37: { latencyMs: 0, lossPct: 0, status: 'maintenance' },
        }),
    },
    {
        name: '法兰克福 GIA-03',
        region: 'FRA',
        uptime: '100%',
        samples: buildProbeSamples(156, {
            42: { latencyMs: 0, lossPct: 0, status: 'unknown' },
        }),
    },
];

const FIVE_STATUS_ITEMS: UptimeBarItem[] = [
    { status: 'operational', label: '09:00', description: '延迟 28ms · 丢包 0%' },
    { status: 'operational', label: '09:30', description: '延迟 31ms · 丢包 0%' },
    { status: 'degraded', label: '10:00', description: '延迟 195ms · 丢包 2.5%' },
    { status: 'outage', label: '10:30', description: '连接超时 · 丢包 100%' },
    { status: 'maintenance', label: '11:00', description: '计划维护窗口' },
    { status: 'unknown', label: '11:30', description: '探针离线，无采样' },
    { status: 'operational', label: '12:00', description: '恢复正常 · 延迟 29ms' },
    { status: 'operational', label: '12:30', description: '延迟 27ms · 丢包 0%' },
];

const UPTIME_API: ApiRow[] = [
    {
        prop: 'items',
        desc: '历史状态点数组（按时间从左到右）',
        type: 'readonly UptimeBarItem[]',
        defaultVal: '-',
        required: true,
    },
    {
        prop: 'size',
        desc: '状态条柱高尺寸（20 / 28 / 36px）',
        type: `'small' | 'middle' | 'large'`,
        defaultVal: "'middle'",
    },
    { prop: 'tooltip', desc: '是否启用悬浮/聚焦气泡提示', type: 'boolean', defaultVal: 'true' },
    {
        prop: 'tooltipRender',
        desc: '自定义气泡内容；返回 null、undefined、false 或空字符串时隐藏',
        type: '(item: UptimeBarItem, index: number) => ReactNode',
        defaultVal: '-',
    },
    { prop: 'startLabel', desc: '底部左侧起始标签', type: 'ReactNode', defaultVal: '-' },
    { prop: 'summary', desc: '底部中间汇总文案（如可用率）', type: 'ReactNode', defaultVal: '-' },
    { prop: 'endLabel', desc: '底部右侧结束标签', type: 'ReactNode', defaultVal: '-' },
    {
        prop: 'statusLabels',
        desc: '覆盖五种状态的默认文案',
        type: 'Partial<Record<UptimeBarStatus, string>>',
        defaultVal: '正常/降级/故障/维护中/无数据',
    },
    {
        prop: 'onItemClick',
        desc: '点击或 Enter/Space 激活单个时间片时回调',
        type: '(item: UptimeBarItem, index: number) => void',
        defaultVal: '-',
    },
    {
        prop: 'onActiveChange',
        desc: '悬停或键盘聚焦切换高亮时间片时回调',
        type: '(item: UptimeBarItem | null, index: number | null) => void',
        defaultVal: '-',
    },
    { prop: 'emptyText', desc: '空数组时的提示内容', type: 'ReactNode', defaultVal: "'暂无状态记录'" },
    { prop: 'animated', desc: '入场交错动画（自动遵循减少动效）', type: 'boolean', defaultVal: 'true' },
];

const ITEM_API: ApiRow[] = [
    {
        prop: 'status',
        desc: '状态语义',
        type: `'operational' | 'degraded' | 'outage' | 'maintenance' | 'unknown'`,
        defaultVal: '-',
        required: true,
    },
    { prop: 'key', desc: '稳定键值', type: 'string | number', defaultVal: '数组下标' },
    { prop: 'label', desc: '时间或分类标签', type: 'ReactNode', defaultVal: '-' },
    { prop: 'description', desc: '补充说明（如延迟与丢包）', type: 'ReactNode', defaultVal: '-' },
    { prop: 'color', desc: '单点自定义颜色，覆盖状态默认色', type: 'string', defaultVal: '-' },
    { prop: 'tooltip', desc: '单点自定义气泡，优先于 tooltipRender', type: 'ReactNode', defaultVal: '-' },
    { prop: 'ariaLabel', desc: '自定义屏幕阅读器朗读标签', type: 'string', defaultVal: '自动拼接' },
];

const S = {
    stack: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: 16,
        maxWidth: 760,
        width: '100%',
    },
    nodeRow: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: 8,
        paddingBottom: 14,
        borderBottom: '1px dashed var(--animal-border-subtle)',
    },
    nodeRowLast: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: 8,
    },
    nodeHeader: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap' as const,
    },
    nodeTitle: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        fontSize: 14,
        fontWeight: 700,
        color: 'var(--animal-text-color)',
    },
    nodeUptime: {
        fontSize: 13,
        fontWeight: 700,
        color: 'var(--animal-text-color-secondary)',
        fontVariantNumeric: 'tabular-nums',
    },
    probeTip: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: 4,
    },
    probeTipTitle: {
        fontWeight: 700,
        color: 'var(--animal-text-color)',
    },
    probeTipMetrics: {
        display: 'flex',
        gap: 12,
        fontSize: 12,
        fontWeight: 600,
        color: 'var(--animal-text-body)',
        fontVariantNumeric: 'tabular-nums',
    },
    selectedNote: {
        fontSize: 13,
        fontWeight: 600,
        color: 'var(--animal-text-color-secondary)',
    },
};

const USAGE_CODE = `import dayjs from 'dayjs';
import { Card, Tag, UptimeBar, type UptimeBarItem } from 'animal-island-ui';
import 'animal-island-ui/style';

interface ProbeSample extends UptimeBarItem {
    latencyMs: number;
    lossPct: number;
}

const today = dayjs();
const history90Days: UptimeBarItem[] = Array.from({ length: 90 }, (_, i) => ({
    label: today.subtract(89 - i, 'day').format('YYYY-MM-DD'),
    status: i === 50 ? 'outage' : i % 15 === 0 ? 'degraded' : 'operational',
}));

const probeSamples: ProbeSample[] = [
    { status: 'operational', label: '14:00', latencyMs: 26, lossPct: 0 },
    { status: 'degraded', label: '14:30', latencyMs: 168, lossPct: 2 },
    { status: 'operational', label: '15:00', latencyMs: 28, lossPct: 0 },
];

const App = () => (
    <>
        {/* 基础用法：90 天历史状态 + 底部汇总 */}
        <UptimeBar
            items={history90Days}
            startLabel="90 天前"
            summary="99.92% 可用"
            endLabel="今天"
        />

        {/* 探针场景：外层 Card + flex 头部组合，自定义延迟与丢包气泡 */}
        <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    香港 BGP-01
                    <Tag size="small" color="app-green">HKG</Tag>
                </span>
                <span style={{ fontSize: 13, fontWeight: 700 }}>99.92% 可用</span>
            </div>
            <UptimeBar
                size="small"
                items={probeSamples}
                tooltipRender={(raw) => {
                    const sample = raw as ProbeSample;
                    return (
                        <div>
                            <div>{sample.label}</div>
                            <div>延迟 {sample.latencyMs}ms · 丢包 {sample.lossPct}%</div>
                        </div>
                    );
                }}
                onItemClick={(item, index) => console.log(index, item)}
            />
        </Card>

        {/* 三种尺寸 */}
        <UptimeBar size="small" items={probeSamples} />
        <UptimeBar size="middle" items={probeSamples} />
        <UptimeBar size="large" items={probeSamples} />

        {/* 单点自定义颜色与空状态 */}
        <UptimeBar items={[{ status: 'operational', label: '01', color: 'var(--animal-solid-purple)' }]} />
        <UptimeBar items={[]} emptyText="该节点暂无最近探测记录" />
    </>
);

export default App;`;

export default function UptimeBarDemo() {
    const [selectedText, setSelectedText] = useState<string>('点击任意探针时间片可查看该次采样摘要');

    return (
        <div style={sectionStyle}>
            <div style={sectionTitleStyle}>
                UptimeBar <DemoTag>状态条</DemoTag> <DemoTag>可用率</DemoTag>
            </div>

            <div style={demoBodyStyle}>
                <div style={labelStyle}>基础用法（90 天历史状态 + 底部汇总）</div>
                <div style={S.stack}>
                    <Card>
                        <UptimeBar
                            items={API_HISTORY}
                            startLabel="90 天前"
                            summary="99.92% 可用"
                            endLabel="今天"
                            aria-label="核心 API 90 天运行状态"
                        />
                    </Card>
                </div>

                <div style={labelStyle}>服务器探针（延迟 &amp; 丢包自定义气泡 + 点击选中）</div>
                <div style={S.stack}>
                    <Card>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            {PROBE_NODES.map((node, nodeIdx) => (
                                <div
                                    key={node.name}
                                    style={nodeIdx === PROBE_NODES.length - 1 ? S.nodeRowLast : S.nodeRow}
                                >
                                    <div style={S.nodeHeader}>
                                        <span style={S.nodeTitle}>
                                            <span>{node.name}</span>
                                            <Tag size="small" color="app-green">
                                                {node.region}
                                            </Tag>
                                        </span>
                                        <span style={S.nodeUptime}>{node.uptime} 可用</span>
                                    </div>
                                    <UptimeBar
                                        size="small"
                                        items={node.samples}
                                        aria-label={`${node.name} 24 小时探针状态`}
                                        tooltipRender={(raw) => {
                                            const sample = raw as ProbeSample;
                                            return (
                                                <div style={S.probeTip}>
                                                    <div style={S.probeTipTitle}>
                                                        {node.name} · {sample.label}
                                                    </div>
                                                    <div style={S.probeTipMetrics}>
                                                        {probeDetails(sample).map((text) => (
                                                            <span key={text}>{text}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        }}
                                        onItemClick={(raw) => {
                                            const sample = raw as ProbeSample;
                                            setSelectedText(
                                                `已选中 ${node.name} ${sample.label}：${probeDetails(sample).join('，')}`
                                            );
                                        }}
                                    />
                                </div>
                            ))}
                        </div>
                    </Card>
                    <div style={S.selectedNote}>{selectedText}</div>
                </div>

                <div style={labelStyle}>三种尺寸与五种内置语义状态</div>
                <div style={S.stack}>
                    <Card>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                            <div>
                                <div style={{ ...S.selectedNote, marginBottom: 6 }}>small (20px)</div>
                                <UptimeBar size="small" items={FIVE_STATUS_ITEMS} />
                            </div>
                            <div>
                                <div style={{ ...S.selectedNote, marginBottom: 6 }}>middle (28px · 默认)</div>
                                <UptimeBar size="middle" items={FIVE_STATUS_ITEMS} />
                            </div>
                            <div>
                                <div style={{ ...S.selectedNote, marginBottom: 6 }}>large (36px)</div>
                                <UptimeBar size="large" items={FIVE_STATUS_ITEMS} />
                            </div>
                        </div>
                    </Card>
                </div>

                <div style={labelStyle}>单点自定义颜色与空状态</div>
                <div style={S.stack}>
                    <Card>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <UptimeBar
                                items={[
                                    { status: 'operational', label: '01', description: '常规草绿' },
                                    {
                                        status: 'operational',
                                        label: '02',
                                        color: 'var(--animal-solid-purple)',
                                        description: '自定义高亮色',
                                    },
                                    {
                                        status: 'operational',
                                        label: '03',
                                        color: 'var(--animal-solid-pink)',
                                        description: '自定义活动节点',
                                    },
                                    { status: 'degraded', label: '04', description: '波动告警' },
                                ]}
                            />
                            <UptimeBar items={[]} emptyText="该节点暂无最近探测记录" />
                        </div>
                    </Card>
                </div>
            </div>

            <CodeBlock code={USAGE_CODE} />

            <div style={labelStyle}>UptimeBar API</div>
            <ApiTable rows={UPTIME_API} />

            <div style={labelStyle}>UptimeBarItem</div>
            <ApiTable rows={ITEM_API} />
        </div>
    );
}
