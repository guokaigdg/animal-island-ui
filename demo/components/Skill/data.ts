export const REPO = 'https://github.com/guokaigdg/animal-island-ui';
export const SKILL_PATH = 'skills/animal-island-ui-style';

export const SCENARIOS = [
    {
        title: 'React 项目',
        pattern: 'app-teal',
        prompt: '在当前 React 项目中，用 animal-island-ui 做一个居民档案页。展示头像、昵称和里程进度，支持按类别筛选收藏品。',
        guide: 'react-project.md',
    },
    {
        title: '单文件 HTML',
        pattern: 'app-yellow',
        prompt: '用 animal-island-ui 的海岛风格做一张夏日市集邀请函，包含活动倒计时和摊位清单。只输出一个无需构建的 index.html。',
        guide: 'standalone-html.md',
    },
] as const;

export const SKILL_TREE = [
    ['animal-island-ui-style/'],
    ['├── SKILL.md', '技能入口与设计规则'],
    ['├── SKILL.zh-CN.md', '中文对照'],
    ['└── references/'],
    ['    ├── react-project.md', 'React 项目'],
    ['    ├── standalone-html.md', '单文件 HTML'],
    ['    └── components/', '组件 API 与交互说明'],
];

export const CATALOG = [
    { category: '通用', components: ['Button', 'Typewriter', 'Cursor', 'Scrollbar'], reference: 'general.md' },
    { category: '布局', components: ['Card', 'Title', 'Divider', 'Collapse', 'Tabs'], reference: 'layout.md' },
    {
        category: '表单控件',
        components: ['Input', 'Switch', 'Checkbox', 'Radio', 'Rate', 'Select'],
        reference: 'form-controls.md',
    },
    { category: '表单', components: ['Form', 'FormItem', 'useForm'], reference: 'Form.md' },
    { category: '上传', components: ['Upload'], reference: 'upload.md' },
    { category: '日期与时间', components: ['DatePicker', 'TimePicker'], reference: 'date-time.md' },
    { category: '浮层', components: ['Modal', 'Drawer', 'Tooltip'], reference: 'overlays.md' },
    {
        category: '反馈',
        components: ['Progress', 'Skeleton', 'BackTop', 'Loading', 'Countdown', 'Time'],
        reference: 'feedback.md',
    },
    { category: '通知', components: ['Notification'], reference: 'Notification.md' },
    {
        category: '数据展示',
        components: ['Table', 'CodeBlock', 'Tag', 'Badge', 'Pagination'],
        reference: 'data-display.md',
    },
    { category: '日历', components: ['Calendar'], reference: 'calendar.md' },
    { category: '空状态', components: ['NoData'], reference: 'no-data.md' },
    { category: '图表', components: ['Chart'], reference: 'charts.md' },
    { category: '数字滚动', components: ['CountUp'], reference: 'CountUp.md' },
    { category: '运行状态', components: ['UptimeBar'], reference: 'uptime-bar.md' },
    { category: '媒体', components: ['Image', 'Avatar', 'Carousel'], reference: 'media.md' },
    { category: '装饰', components: ['Footer', 'Background'], reference: 'decorative.md' },
];

export const RULE_GROUPS = [
    {
        title: '组件与 API',
        rules: [
            '优先使用库组件，按组件参考和项目安装版本的 TypeScript 声明核对 props。',
            'Select 必须提供 options，非受控时可用 defaultValue。受控的 Select、Input、Switch、Checkbox、Radio 和 Rate 通过 onChange 更新值。',
        ],
    },
    {
        title: '导入与主题',
        rules: [
            "在 React 应用入口导入一次 'animal-island-ui/style'，组件统一从包根导入。",
            '自定义元素使用 var(--animal-*)，保留组件的配色、圆角和阴影。',
        ],
    },
    {
        title: '颜色与字体',
        rules: [
            '避免纯黑文字和冷灰背景。输入框使用黄色焦点环，按钮使用薄荷色焦点环。',
            '界面字体使用 Nunito 和 Noto Sans SC，字重至少 400。等宽字体仅用于代码。',
        ],
    },
    {
        title: '形状与阴影',
        rules: [
            '交互元素圆角至少 12px，按钮与输入框采用胶囊形。保留 Modal 的有机轮廓和 Title 的燕尾丝带。',
            '仅主按钮和危险主按钮使用堆叠阴影。Card 无阴影，Switch 无外阴影，Input 可通过 shadow 开启阴影。',
        ],
    },
    {
        title: '图标与动效',
        rules: [
            '图标使用 naive-icons，保留 Cursor 自带的光标图案。',
            '交互动效使用 cubic-bezier(0.4, 0, 0.2, 1)，时长为 0.15–0.35 秒。图表入场动效单独设置。',
        ],
    },
];

export interface TokenGroup {
    label: string;
    tokens: string[];
}

/** 有颜色的令牌 —— 渲染成色板 */
export const COLOR_TOKEN_GROUPS: TokenGroup[] = [
    {
        label: '主色',
        tokens: [
            '--animal-primary-color',
            '--animal-primary-color-hover',
            '--animal-primary-color-active',
            '--animal-primary-color-bg',
        ],
    },
    {
        label: '状态色',
        tokens: ['--animal-success-color', '--animal-warning-color', '--animal-error-color'],
    },
    {
        label: '文字',
        tokens: ['--animal-text-color', '--animal-text-color-secondary', '--animal-text-color-disabled'],
    },
    {
        label: '边框与背景',
        tokens: [
            '--animal-border-color',
            '--animal-border-color-light',
            '--animal-bg-color',
            '--animal-bg-color-secondary',
        ],
    },
];

/** 非颜色令牌 —— 只列名字 */
export const SCALE_TOKEN_GROUPS: TokenGroup[] = [
    {
        label: '圆角',
        tokens: ['--animal-border-radius-sm', '--animal-border-radius-base', '--animal-border-radius-lg'],
    },
    {
        label: '间距',
        tokens: [
            '--animal-spacing-xs',
            '--animal-spacing-sm',
            '--animal-spacing-md',
            '--animal-spacing-lg',
            '--animal-spacing-xl',
        ],
    },
    { label: '阴影', tokens: ['--animal-shadow-sm', '--animal-shadow-base', '--animal-shadow-lg'] },
    {
        label: '字体',
        tokens: ['--animal-font-family', '--animal-font-size-sm', '--animal-font-size-base', '--animal-font-size-lg'],
    },
];
