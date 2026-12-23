# Form control components — props reference

Props/types below are copied from the library source. In an npm-installed project, the installed package's TypeScript declarations (`dist/types/index.d.ts`) are the ground truth — prefer exploring them when in doubt.

## Input

```ts
type InputSize = 'small' | 'middle' | 'large';

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> {
    size?: InputSize; // default 'middle'
    prefix?: React.ReactNode;
    suffix?: React.ReactNode;
    allowClear?: boolean; // default false
    status?: 'error' | 'warning';
    shadow?: boolean; // default false — when true, render the 3D pixel-stack shadow
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    onClear?: () => void;
}
```

```tsx
<Input placeholder="Your name" allowClear size="large" prefix={<SearchIcon />} value={q} onChange={e => setQ(e.target.value)} status="error" disabled />
```

## Switch

```ts
type SwitchSize = 'small' | 'default';

interface SwitchProps {
    checked?: boolean; // controlled
    defaultChecked?: boolean; // default false
    size?: SwitchSize; // default 'default'
    disabled?: boolean; // default false
    loading?: boolean; // default false
    checkedChildren?: React.ReactNode;
    unCheckedChildren?: React.ReactNode;
    onChange?: (checked: boolean) => void;
    className?: string;
}
```

```tsx
<Switch defaultChecked onChange={v => console.log(v)} />
<Switch size="small" checkedChildren="ON" unCheckedChildren="OFF" loading disabled />
```

## Checkbox

```ts
type CheckboxSize = 'small' | 'middle' | 'large';

interface CheckboxOption {
    label: React.ReactNode;
    value: string | number;
    disabled?: boolean; // disable this option only
}

interface CheckboxProps {
    options: CheckboxOption[]; // REQUIRED
    value?: Array<string | number>; // controlled
    defaultValue?: Array<string | number>; // default []
    size?: CheckboxSize; // default 'middle'
    disabled?: boolean; // default false — disables all
    direction?: 'horizontal' | 'vertical'; // default 'horizontal'
    onChange?: (values: Array<string | number>) => void;
    className?: string;
    style?: React.CSSProperties;
}
```

```tsx
<Checkbox options={[{ label: '🌊 海滩', value: 'beach' }, { label: '🌳 森林', value: 'forest' }, { label: '🦀 螃蟹', value: 'crab', disabled: true }]} defaultValue={['beach']} />
<Checkbox options={options} value={values} onChange={setValues} direction="vertical" size="large" />
```

Group-level `disabled` disables every item; per-option `disabled` disables a single row. A checked box fills with `#19c8b9`. No indeterminate state, no standalone `<Checkbox.Single>` — group-only via `options`.

## Radio

```ts
type RadioSize = 'small' | 'middle' | 'large';

interface RadioOption {
    label: React.ReactNode;
    value: string | number;
    disabled?: boolean;
}

interface RadioProps {
    options: RadioOption[]; // REQUIRED
    value?: string | number; // controlled
    defaultValue?: string | number; // uncontrolled
    size?: RadioSize; // default 'middle'
    disabled?: boolean; // default false — disables all
    direction?: 'horizontal' | 'vertical'; // default 'horizontal'
    onChange?: (value: string | number) => void;
    className?: string;
    style?: React.CSSProperties;
}
```

```tsx
const [v, setV] = useState<string | number>('zh');
<Radio value={v} onChange={setV} options={[{ label: '中文', value: 'zh' }, { label: 'English', value: 'en' }, { label: '日本語', value: 'ja', disabled: true }]} />;
```

Implements WAI-ARIA roving tabindex (Arrow / Home / End keyboard navigation). Single-select counterpart to `Checkbox`. **Not supported:** no `optionType="button"` / `buttonStyle` / indeterminate / nested groups / standalone per-`<Radio>` (group-only via `options`).

## Select

```ts
type SelectOption = { key: string; label: string };
type SelectVariant = 'default' | 'game';

interface SelectProps {
    options: SelectOption[]; // REQUIRED
    value?: string;
    onChange?: (key: string) => void;
    defaultValue?: string;
    placeholder?: string; // default '请选择'
    disabled?: boolean; // default false
    variant?: SelectVariant; // default 'default' — dropdown placement only, panel styling is identical
    allowClear?: boolean; // default false — show a clear button on hover while a value is selected
    onClear?: () => void; // fired after onChange('')
    clearAriaLabel?: string; // default '清除'
    showSearch?: boolean; // default false — type in the trigger to filter options
    filterOption?: boolean | ((inputValue: string, option: SelectOption) => boolean); // default true
    optionFilterProp?: 'key' | 'label'; // default 'label' — field filterOption matches against
    onSearch?: (value: string) => void;
    notFoundContent?: React.ReactNode; // default '暂无数据'
    'aria-label'?: string;
    'aria-labelledby'?: string;
    className?: string;
    style?: React.CSSProperties;
}
```

```tsx
const [lang, setLang] = useState('zh');
<Select value={lang} onChange={setLang} options={[{ key: 'zh', label: '简体中文' }, { key: 'en', label: 'English' }, { key: 'ja', label: '日本語' }]} placeholder="Choose language" />
<Select value={lang} onChange={setLang} allowClear onClear={() => {}} options={langs} />
<Select value={lang} onChange={setLang} showSearch options={langs} placeholder="搜索语言" />
```

- Pass `value` and `onChange` for controlled use, or `defaultValue` for an initial selection. `className` and `style` target the wrapper. The listbox renders through a portal inside the nearest modal dialog or `document.body`.
- `'default'` centres the menu below the trigger and flips above when needed. `'game'` prefers the right, then the left, then the default layout. Both follow the trigger through layout changes, scrolling and resizing. Long menus scroll internally. Tab and Shift+Tab close the menu and skip its scroll container. Clicking outside or moving focus away also closes it.
- `allowClear` shows a clear button while hovering the Select (hidden by default, only when a value is selected); it clears through `onChange('')` and then calls `onClear`. `optionFilterProp` **defaults to `'label'`**, because a bare `key` is an identifier and matching on it would leave the label unsearchable; pass `optionFilterProp="key"` to search the key instead.
- With `showSearch` the trigger's `<input>` carries `role="combobox"` (ARIA 1.2) and typing opens/filters the listbox; without it the trigger `<div>` keeps that role. Clicking inside the input while open keeps the listbox open, so a caret reposition does not discard the query.
- `onSearch` fires on every query change, and once more with `''` when closing discards a non-empty query — a consumer that drives `options` from `onSearch` cannot be left holding a stale result set. An empty query filters nothing, so all options show.
- **Not supported:** no `multiple` / `tags` / `loading` / `optionLabelProp` / `filterSort` / `searchValue` / custom `clearIcon`.

## TreeSelect

```ts
type TreeSelectNode = { key: string; label: string; children?: TreeSelectNode[]; disabled?: boolean; selectable?: boolean };
type TreeSelectValue = string | string[]; type TreeSelectVariant = 'default' | 'game';
interface TreeSelectProps {
    treeData: TreeSelectNode[]; // REQUIRED
    value?: TreeSelectValue; defaultValue?: TreeSelectValue; onChange?: (value: TreeSelectValue, selectedLabels: string[]) => void;
    placeholder?: string; disabled?: boolean; multiple?: boolean; treeCheckable?: boolean; allowClear?: boolean; onClear?: () => void; clearAriaLabel?: string;
    showSearch?: boolean; filterTreeNode?: boolean | ((inputValue: string, node: TreeSelectNode) => boolean); onSearch?: (value: string) => void; notFoundContent?: React.ReactNode;
    treeDefaultExpandAll?: boolean; expandedKeys?: string[]; defaultExpandedKeys?: string[]; onExpand?: (expandedKeys: string[]) => void; open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; variant?: TreeSelectVariant;
    'aria-label'?: string; 'aria-labelledby'?: string; className?: string; style?: React.CSSProperties;
}
```
```tsx
const [v, setV] = useState<TreeSelectValue>('apple');
<TreeSelect treeData={treeData} value={v} onChange={setV} treeDefaultExpandAll allowClear /> <TreeSelect treeData={treeData} treeCheckable showSearch />
```
- Defaults: `placeholder` is `'请选择'`, `clearAriaLabel` is `'清除'`, `notFoundContent` is `'暂无数据'`, `variant` is `'default'`, booleans are `false`. Single value is a `string`; `multiple` and `treeCheckable` use `string[]` and keep the panel open. Checkable mode cascades to eligible descendants, shows half-checked parents, and adds a parent key only when all eligible descendants are checked. Disabled and `selectable: false` nodes never enter `value` through cascading.
- Search keeps and expands ancestors of matches. Keyboard: arrows move, expand, collapse, and return to the parent; Home/End jump; Enter/Space activates; Esc clears search first, then closes. `variant="game"` uses the Select side placement. **Not supported:** no async `loadData`, `treeLine`, `maxTagCount`, `labelInValue`, or virtual scrolling.

## Rate

```ts
type RateSize = 'small' | 'middle' | 'large';

interface RateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
    value?: number; // controlled
    defaultValue?: number; // default 0
    count?: number; // default 5 — number of stars
    size?: RateSize; // default 'middle'
    readonly?: boolean; // default false — display only: no hover preview, no click, inputs disabled
    allowClear?: boolean; // default true — clicking the current star again clears the value to 0
    onChange?: (value: number) => void;
}
```

```tsx
const [score, setScore] = useState(3);
<Rate value={score} onChange={setScore} size="large" />
<Rate defaultValue={4} count={10} />
<Rate defaultValue={5} readonly />
```

Hovering previews the rating up to the hovered star; `readonly` keeps the same gold stars but removes hover and click. Keyboard: arrows ±1 star, Home/End jump to the ends, roving tabindex sits on the checked star. `role="radiogroup"`, one `role="radio"` per star labeled `{n} 星`. **Not supported:** no half stars / `allowHalf`, no custom `character`, no `tooltips`.
