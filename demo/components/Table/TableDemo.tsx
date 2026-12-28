import React, { useState } from 'react';
import { Table, Button } from '../../../src';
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

const hobbyStyles: Record<string, React.CSSProperties> = {
    音乐: hobbyStyle('purple', '#ece7f8', '#7b5cd6'),
    运动: hobbyStyle('orange', '#fff0dc', '#d97a00'),
    唱歌: hobbyStyle('red', '#ffe8e4', '#dd5040'),
    钓鱼: hobbyStyle('blue', '#e2effd', '#1d7fd6'),
    画画: hobbyStyle('pink', '#ffe8f1', '#dd5096'),
};
const defaultHobbyStyle = hobbyStyle('teal', '#e0f7f4', '#129a8e');

function hobbyStyle(tone: string, background: string, color: string): React.CSSProperties {
    return {
        background: `var(--demo-hobby-bg-${tone}, ${background})`,
        color: `var(--demo-hobby-ink-${tone}, ${color})`,
    };
}

const TableDemo: React.FC = () => {
    const [striped, setStriped] = useState(true);
    const [loading, setLoading] = useState(false);

    const columns = [
        {
            title: '岛民',
            dataIndex: 'name',
            width: 120,
        },
        {
            title: '年龄',
            dataIndex: 'age',
            width: 80,
            align: 'center' as const,
        },
        {
            title: '岛屿',
            dataIndex: 'island',
        },
        {
            title: '喜欢的水果',
            dataIndex: 'fruit',
        },
        {
            title: '爱好',
            dataIndex: 'hobby',
            render: (value: unknown) => {
                const hobby = value as string;
                return (
                    <span
                        style={{
                            ...(hobbyStyles[hobby] ?? defaultHobbyStyle),
                            padding: '4px 12px',
                            borderRadius: 20,
                            fontWeight: 600,
                            fontSize: 12,
                        }}
                    >
                        {hobby}
                    </span>
                );
            },
        },
    ];

    const dataSource = [
        { key: '1', name: 'Mochi', age: 26, island: '彩虹岛', fruit: '苹果', hobby: '音乐' },
        { key: '2', name: 'Pudding', age: 24, island: '彩虹岛', fruit: '橘子', hobby: '运动' },
        { key: '3', name: 'Cream', age: 28, island: '好评岛', fruit: '樱桃', hobby: '唱歌' },
        { key: '4', name: 'Yuki', age: 30, island: '小岛', fruit: '梨', hobby: '钓鱼' },
        { key: '5', name: 'Haru', age: 22, island: '摸鱼岛', fruit: '桃子', hobby: '画画' },
    ] as Record<string, unknown>[];

    // 分页示例数据：12 条，配 defaultPageSize 3
    const hobbies = ['音乐', '运动', '唱歌', '钓鱼', '画画'];
    const fruits = ['苹果', '橘子', '樱桃', '梨', '桃子', '椰子'];
    const islands = ['彩虹岛', '好评岛', '小岛', '摸鱼岛'];
    const bigDataSource = Array.from({ length: 12 }, (_, i) => ({
        key: String(i + 1),
        name: `岛民${i + 1}号`,
        age: 20 + i,
        island: islands[i % islands.length],
        fruit: fruits[i % fruits.length],
        hobby: hobbies[i % hobbies.length],
    })) as Record<string, unknown>[];

    const handleLoading = () => {
        setLoading(true);
        setTimeout(() => setLoading(false), 2000);
    };

    return (
        <div style={sectionStyle}>
            <div style={sectionTitleStyle}>
                Table <DemoTag>表格</DemoTag>
            </div>
            <div style={labelStyle}>数据表格组件，支持斑马纹、边框、加载状态等常用功能。</div>

            <div style={{ marginBottom: 16, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <Button type={striped ? 'primary' : 'default'} onClick={() => setStriped(!striped)}>
                    斑马纹 {striped ? '✓' : '✗'}
                </Button>
                <Button type="primary" onClick={handleLoading} disabled={loading}>
                    {loading ? '加载中...' : '模拟加载'}
                </Button>
            </div>

            <div style={{ ...demoBodyStyle, padding: 0, overflow: 'hidden' }}>
                <Table columns={columns} dataSource={dataSource} striped={striped} loading={loading} />
            </div>

            <div style={labelStyle}>内置分页（pagination 属性，客户端分页）</div>
            <div style={{ ...demoBodyStyle, padding: 0, overflow: 'hidden' }}>
                <Table
                    columns={columns}
                    dataSource={bigDataSource}
                    pagination={{
                        defaultPageSize: 3,
                        showTotal: true,
                        showSizeChanger: true,
                        pageSizeOptions: [3, 5, 8],
                    }}
                />
            </div>

            <CodeBlock
                code={`import React, { useState } from 'react';
import { Table } from 'animal-island-ui';

interface Person {
    key: string;
    name: string;
    age: number;
    island: string;
    fruit: string;
    hobby: string;
}

const columns = [
    {
        title: '岛民',
        dataIndex: 'name',
        width: 120,
    },
    {
        title: '年龄',
        dataIndex: 'age',
        width: 80,
        align: 'center',
    },
    {
        title: '岛屿',
        dataIndex: 'island',
    },
    {
        title: '喜欢的水果',
        dataIndex: 'fruit',
    },
    {
        title: '爱好',
        dataIndex: 'hobby',
        render: (value) => (
            <span style={{
                padding: '4px 12px',
                background: '#e0f7f4',
                borderRadius: 20,
                color: '#129a8e',
            }}>
                {value}
            </span>
        ),
    },
];

const data = [
    { key: '1', name: 'Mochi', age: 26, island: '彩虹岛', fruit: '苹果', hobby: '音乐' },
    { key: '2', name: 'Pudding', age: 24, island: '彩虹岛', fruit: '橘子', hobby: '运动' },
    { key: '3', name: 'Cream', age: 28, island: '好评岛', fruit: '樱桃', hobby: '唱歌' },
];

const App = () => {
    const [striped, setStriped] = useState(true);

    return (
        <Table
            columns={columns}
            dataSource={data}
            striped={striped}
        />
    );
};`}
            />
            <ApiTable rows={TABLE_API} />
        </div>
    );
};

const TABLE_API: ApiRow[] = [
    { prop: 'columns', desc: '表格列配置', type: 'TableColumn[]', defaultVal: '[]' },
    { prop: 'dataSource', desc: '表格数据源', type: 'T[]', defaultVal: '[]' },
    { prop: 'rowKey', desc: '行唯一标识字段名或函数', type: 'string | (record) => string', defaultVal: 'key' },
    { prop: 'striped', desc: '是否显示斑马纹', type: 'boolean', defaultVal: 'true' },
    { prop: 'showHeader', desc: '是否显示表头', type: 'boolean', defaultVal: 'true' },
    { prop: 'loading', desc: '加载状态', type: 'boolean', defaultVal: 'false' },
    { prop: 'emptyText', desc: '空数据显示文本', type: 'ReactNode', defaultVal: '暂无数据' },
    {
        prop: 'pagination',
        desc: '分页配置，传入对象开启客户端分页（透传 Pagination 属性）',
        type: 'false | PaginationProps',
        defaultVal: 'false',
    },
    { prop: 'className', desc: '自定义类名', type: 'string', defaultVal: '-' },
    { prop: 'style', desc: '自定义样式', type: 'CSSProperties', defaultVal: '-' },
];

export default TableDemo;
