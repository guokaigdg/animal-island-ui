import React, { useState } from 'react';
import { TreeSelect } from '../../../src';
import type { TreeSelectNode, TreeSelectValue } from '../../../src';
import {
    labelStyle,
    sectionStyle,
    sectionTitleStyle,
    DemoTag,
    demoDashedBoxStyle,
    ApiTable,
    ApiRow,
    CodeBlock,
} from '../../tools';

const TREE_SELECT_API: ApiRow[] = [
    {
        prop: 'treeData',
        desc: '树形数据，节点含 key / label / children / disabled / selectable',
        type: 'TreeSelectNode[]',
        defaultVal: '-',
        required: true,
    },
    { prop: 'value', desc: '受控值，单选为 string，多选或勾选为 string[]', type: 'TreeSelectValue', defaultVal: '-' },
    { prop: 'defaultValue', desc: '非受控初始值', type: 'TreeSelectValue', defaultVal: '-' },
    {
        prop: 'onChange',
        desc: '值变化回调，第二参数为展示的选中文案',
        type: '(value, selectedLabels) => void',
        defaultVal: '-',
    },
    { prop: 'placeholder', desc: '占位文本', type: 'string', defaultVal: "'请选择'" },
    { prop: 'disabled', desc: '禁用状态', type: 'boolean', defaultVal: 'false' },
    { prop: 'multiple', desc: '多选，点击切换选中且不收起面板', type: 'boolean', defaultVal: 'false' },
    { prop: 'treeCheckable', desc: '勾选模式，复选框级联父子节点并支持半选', type: 'boolean', defaultVal: 'false' },
    { prop: 'allowClear', desc: '允许一键清空', type: 'boolean', defaultVal: 'false' },
    { prop: 'onClear', desc: '清空回调', type: '() => void', defaultVal: '-' },
    { prop: 'clearAriaLabel', desc: '清除按钮的无障碍标签', type: 'string', defaultVal: "'清除'" },
    { prop: 'showSearch', desc: '输入关键字过滤，保留并展开命中节点的祖先', type: 'boolean', defaultVal: 'false' },
    {
        prop: 'filterTreeNode',
        desc: '过滤规则，true 按 label 匹配，false 不过滤，函数自行判定',
        type: 'boolean | ((inputValue, node) => boolean)',
        defaultVal: 'true',
    },
    { prop: 'onSearch', desc: '搜索词变化回调', type: '(value: string) => void', defaultVal: '-' },
    { prop: 'notFoundContent', desc: '无匹配节点时展示的内容', type: 'ReactNode', defaultVal: "'暂无数据'" },
    { prop: 'treeDefaultExpandAll', desc: '默认展开全部节点', type: 'boolean', defaultVal: 'false' },
    { prop: 'expandedKeys', desc: '受控展开的节点 key 列表', type: 'string[]', defaultVal: '-' },
    { prop: 'defaultExpandedKeys', desc: '非受控初始展开的节点 key 列表', type: 'string[]', defaultVal: '[]' },
    { prop: 'onExpand', desc: '展开状态变化回调', type: '(expandedKeys: string[]) => void', defaultVal: '-' },
    { prop: 'open', desc: '受控面板展开状态', type: 'boolean', defaultVal: '-' },
    { prop: 'defaultOpen', desc: '非受控初始面板展开状态', type: 'boolean', defaultVal: 'false' },
    { prop: 'onOpenChange', desc: '面板展开状态变化回调', type: '(open: boolean) => void', defaultVal: '-' },
    {
        prop: 'variant',
        desc: '下拉弹出方式，default 常规展开，game 贴触发区侧边',
        type: "'default' | 'game'",
        defaultVal: "'default'",
    },
    { prop: 'aria-label / aria-labelledby', desc: '无障碍标签', type: 'string', defaultVal: '-' },
    { prop: 'className / style', desc: '根节点类名与行内样式', type: 'string / CSSProperties', defaultVal: '-' },
];

const treeData: TreeSelectNode[] = [
    {
        key: 'island',
        label: '海岛',
        selectable: false,
        children: [
            {
                key: 'orchard',
                label: '果园',
                children: [
                    { key: 'apple', label: '苹果' },
                    { key: 'pear', label: '梨' },
                    { key: 'peach', label: '桃子' },
                ],
            },
            {
                key: 'garden',
                label: '花园',
                children: [
                    { key: 'rose', label: '玫瑰' },
                    { key: 'tulip', label: '郁金香' },
                    { key: 'cosmos', label: '波斯菊' },
                ],
            },
            { key: 'beach', label: '沙滩' },
        ],
    },
    {
        key: 'village',
        label: '村庄',
        children: [
            { key: 'shop', label: '商店' },
            { key: 'museum', label: '博物馆', disabled: true },
        ],
    },
];

const S = {
    demoBox: {
        padding: 16,
        borderRadius: 18,
        fontWeight: 500,
        marginBottom: 20,
    } as React.CSSProperties,
    valueText: {
        marginBottom: 8,
        fontSize: 13,
        color: '#a08060',
    } as React.CSSProperties,
};

const TreeSelectDemo: React.FC = () => {
    const [single, setSingle] = useState<TreeSelectValue>('apple');
    const [checked, setChecked] = useState<TreeSelectValue>(['rose']);
    const [multiple, setMultiple] = useState<TreeSelectValue>([]);
    const [searchable, setSearchable] = useState<TreeSelectValue>('');

    return (
        <div style={sectionStyle}>
            <div style={sectionTitleStyle}>
                TreeSelect <DemoTag>基础用法</DemoTag>
            </div>
            <div style={labelStyle}>单选，默认展开全部</div>
            <div style={S.valueText}>
                当前选中: <span style={{ color: '#19c8b9', fontWeight: 600 }}>{String(single)}</span>
            </div>
            <div style={S.demoBox}>
                <TreeSelect
                    treeData={treeData}
                    value={single}
                    onChange={setSingle}
                    treeDefaultExpandAll
                    allowClear
                    aria-label="选择地点"
                />
            </div>
            <div style={labelStyle}>treeCheckable 勾选级联与半选</div>
            <div style={S.valueText}>
                当前勾选: <span style={{ color: '#19c8b9', fontWeight: 600 }}>{(checked as string[]).join(', ')}</span>
            </div>
            <div style={S.demoBox}>
                <TreeSelect
                    treeData={treeData}
                    value={checked}
                    onChange={setChecked}
                    treeCheckable
                    defaultExpandedKeys={['island', 'garden']}
                    allowClear
                    aria-label="勾选地点"
                />
            </div>
            <div style={labelStyle}>multiple 多选与 showSearch 搜索过滤</div>
            <div style={{ ...S.demoBox, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <TreeSelect
                    treeData={treeData}
                    value={multiple}
                    onChange={setMultiple}
                    multiple
                    treeDefaultExpandAll
                    placeholder="请选择多个地点"
                    aria-label="多选地点"
                />
                <TreeSelect
                    treeData={treeData}
                    value={searchable}
                    onChange={setSearchable}
                    showSearch
                    placeholder="搜索地点"
                    aria-label="搜索地点"
                />
            </div>
            <div style={labelStyle}>禁用状态与 game 弹出方式</div>
            <div style={demoDashedBoxStyle}>
                <TreeSelect treeData={treeData} value="apple" disabled aria-label="禁用地点" />
                <TreeSelect treeData={treeData} variant="game" placeholder="侧边展开" aria-label="侧边展开地点" />
            </div>
            <CodeBlock
                code={`import React, { useState } from 'react';
import { TreeSelect } from 'animal-island-ui';
import type { TreeSelectNode, TreeSelectValue } from 'animal-island-ui';

const treeData: TreeSelectNode[] = [
    {
        key: 'orchard',
        label: '果园',
        children: [
            { key: 'apple', label: '苹果' },
            { key: 'pear', label: '梨' },
        ],
    },
    { key: 'beach', label: '沙滩' },
];

const App = () => {
    const [value, setValue] = useState<TreeSelectValue>('apple');
    const [checked, setChecked] = useState<TreeSelectValue>([]);
    return (
        <div>
            <TreeSelect treeData={treeData} value={value} onChange={setValue} treeDefaultExpandAll allowClear />
            <TreeSelect treeData={treeData} value={checked} onChange={setChecked} treeCheckable showSearch />
        </div>
    );
};

export default App;`}
            />
            <ApiTable rows={TREE_SELECT_API} />
        </div>
    );
};

export default TreeSelectDemo;
