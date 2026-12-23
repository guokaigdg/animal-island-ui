# 表单控件 —— 精确样式规范

可交互录入类控件 Input、Switch、Checkbox、Radio、Select 的像素级样式规范。

## Input

> ⚠️ **`shadow` prop 默认 `false`**：默认无阴影，下表的 `box-shadow` 仅在 `<Input shadow />` 显式开启时生效。status (error/warning) 阴影与 focus 黄色光晕不受此 prop 控制。

| 属性                             | small               | middle              | large               |
| -------------------------------- | ------------------- | ------------------- | ------------------- |
| height                           | 32px                | 40px                | 48px                |
| padding                          | `0 14px`            | `0 18px`            | `0 22px`            |
| font-size                        | 12px                | 14px                | 16px                |
| border-radius                    | 40px                | 50px                | 50px                |
| box-shadow（仅 `shadow={true}`） | `0 2px 0 0 #d4c9b4` | `0 3px 0 0 #d4c9b4` | `0 4px 0 0 #d4c9b4` |

**精确颜色值：**

```css
background: #fffdf7;         /* cream-deep —— 与 Select / DatePicker / TimePicker 弹层共用的一块面板色 */
/* 无边框；总高度即 token 高度（32/40/48px），原边框占用的空间并入内容区 */
/* 默认无 box-shadow；shadow={true} 时按上表中号取 0 3px 0 0 #d4c9b4 */

/* 文字 */
color: #8a7b66;
font-weight: 500;
letter-spacing: 0.01em;

/* placeholder */
color: #c4b89e;
font-weight: 400;

/* prefix/suffix */
color: #a0936e;

/* prefix margin-right */
margin-right: 6px;

/* suffix margin-left */
margin-left: 6px;

/* hover */
box-shadow: 0 3px 0 0 #c4b89e;

/* focus */
box-shadow:
    0 3px 0 0 #e0b800,
    0 0 0 3px rgba(255, 204, 0, 0.15);

/* disabled */
background: #ece8dc;
box-shadow: none;
opacity: 0.6;
color: #c4b89e;

/* error */
box-shadow: 0 3px 0 0 #c94444;

/* warning */
box-shadow: 0 3px 0 0 #dba90e;
```

**clear 按钮：**

```css
width: 20px;
height: 20px;
margin-left: 4px;
color: #c4b89e;
font-size: 13px;
font-weight: 700;
border-radius: 50%;
transition: all 0.15s;
/* hover */
color: #725d42;
background: rgba(114, 93, 66, 0.1);
```

## Switch

**默认尺寸：**

```css
min-width: 52px;
height: 28px;
border: 2.5px solid #c4b89e;
border-radius: 50px;
background: #d4c9b4;
box-shadow: inset 0 2px 4px rgba(114, 93, 66, 0.15);

/* handle */
width: 21px;
height: 21px;
top: 50%;
left: 2px;
transform: translateY(-50%); /* 垂直居中 */
background: rgb(247, 243, 223);
border: 2.5px solid #c4b89e;
border-radius: 50%;
/* handle 无 outer box-shadow，仅靠 border 与 track inset 阴影分层 */

/* 开启态 */
background: #86d67a;
border-color: #6fba2c;
box-shadow: inset 0 2px 4px rgba(90, 158, 30, 0.2);
/* handle 开启后 */
left: calc(100% - 24px);
border-color: #6fba2c;

/* focus-visible */
outline: 2px solid #ffcc00;
outline-offset: 2px;

/* disabled */
opacity: 0.5;
```

**small 尺寸：**

```css
min-width: 38px;
height: 20px;
border-width: 2.5px;
/* handle —— 与默认尺寸同样的扁平处理：无 outer box-shadow */
width: 14px;
height: 14px;
top: 50%;
transform: translateY(-50%);
left: 1px;
/* 开启 handle left */
left: calc(100% - 16px);
```

**inner 文字（checkedChildren/unCheckedChildren）：**

```css
font-size: 11px;
font-weight: 700;
color: #fff;
line-height: 1;
letter-spacing: 0.02em;
text-shadow: 0 1px 1px rgba(0, 0, 0, 0.1);
padding: 0 8px 0 28px; /* 未开启 */
padding: 0 28px 0 8px; /* 开启 */
/* small 版 */
padding: 0 6px 0 20px;
font-size: 9px;
```

**loading spinner：**

```css
width: 11px;
height: 11px;
border: 2px solid #6fba2c;
border-right-color: transparent;
border-radius: 50%;
animation: animal-spin 0.6s linear infinite;
/* 关闭态 */
border-color: #a89878;
@keyframes animal-spin {
    to {
        transform: rotate(360deg);
    }
}
```

## Checkbox

Props：

| name           | type                             | default        | 说明                                         |
| -------------- | -------------------------------- | -------------- | -------------------------------------------- |
| `options`      | `CheckboxOption[]`               | —              | **必填**；每项 `{ label, value, disabled? }` |
| `value`        | `Array<string \| number>`        | —              | 受控选中值                                   |
| `defaultValue` | `Array<string \| number>`        | `[]`           | 非受控默认值                                 |
| `size`         | `'small' \| 'middle' \| 'large'` | `'middle'`     | 尺寸                                         |
| `disabled`     | `boolean`                        | `false`        | 禁用全部项                                   |
| `direction`    | `'horizontal' \| 'vertical'`     | `'horizontal'` | 排列方向                                     |
| `onChange`     | `(values) => void`               | —              | 选中值变化                                   |

**尺寸表（box 是圆形；对勾是内联 SVG，不是文字字符）：**

| 属性               | small   | middle      | large   |
| ------------------ | ------- | ----------- | ------- |
| box 宽高           | 18×18px | **22×22px** | 28×28px |
| 对勾 SVG 宽高      | 10×9px  | 12×11px     | 15×14px |
| 标签 font-size     | 12px    | 14px        | 16px    |

**精确样式：**

```css
/* group */
display: flex; flex-wrap: wrap;
gap: 16px;
/* vertical */ flex-direction: column;

/* item */
display: inline-flex; align-items: center;
gap: 8px;
cursor: pointer; user-select: none; position: relative;

/* box —— 原生 input 本体，restyle 成圆形 */
appearance: none;
width: var(--cbx-size);   /* 按尺寸 18 / 22 / 28px */
height: var(--cbx-size);
border: 2px solid #c4b89e;
border-radius: 50%;
background: rgb(247, 243, 223);
transition: border-color 0.25s cubic-bezier(0.4, 0, 0.2, 1);

/* box focus-visible */
outline: 2px solid #f5c31c; /* @focus-yellow (= @warning-color) */
outline-offset: 2px;

/* 选中 box */
background: #19c8b9;   /* @primary-color，经 .checked .cbx input 应用 */
border-color: #50b9ab; /* @primary-color-active，作用于 input:checked */

/* 对勾 —— 内联 SVG，单个 <path> 以 dash 过渡画出 */
.check {
    position: absolute; top: 50%; left: 50%;
    width: var(--cbx-check-w);  /* 按尺寸 10 / 12 / 15px */
    height: var(--cbx-check-h); /* 按尺寸  9 / 11 / 14px */
    transform: translate(-50%, -54%);
}
.check path {
    stroke: #fff; stroke-width: 3;
    stroke-linecap: round; stroke-linejoin: round;
    stroke-dasharray: 19; stroke-dashoffset: 19;
    transition: stroke-dashoffset 0.3s ease;
    transition-delay: 0.2s;
}
input:checked ~ .check path { stroke-dashoffset: 0; }

/* 选中 splash 迸溅 —— 六个圆点向外飞散后淡出 */
input:checked ~ .splash { animation: animal-cbx-splash 0.6s ease forwards; }
@keyframes animal-cbx-splash {
    40% {
        background: #19c8b9; /* @splash-color = @primary-color */
        box-shadow:
            0 -18px 0 -8px #19c8b9, 16px -8px 0 -8px #19c8b9, 16px 8px 0 -8px #19c8b9,
            0 18px 0 -8px #19c8b9, -16px 8px 0 -8px #19c8b9, -16px -8px 0 -8px #19c8b9;
    }
    100% {
        background: #19c8b9;
        box-shadow:
            0 -36px 0 -10px transparent, 32px -16px 0 -10px transparent, 32px 16px 0 -10px transparent,
            0 36px 0 -10px transparent, -32px 16px 0 -10px transparent, -32px -16px 0 -10px transparent;
    }
}

/* label */
color: #725d42; font-weight: 500;
letter-spacing: 0.01em;
/* 选中 label */ color: #794f27;

/* 禁用（单项或整组）*/
cursor: not-allowed;
opacity: 0.55;
/* box */ background: #f0ece2; border-color: #d4c9b4;
/* 对勾 */ stroke: #c4b89e;
/* splash */ animation: none;
```

## Radio

| 属性            | small   | middle  | large                        |
| --------------- | ------- | ------- | ---------------------------- |
| 外盒尺寸        | 18×18px | 22×22px | 28×28px                      |
| 圆角            | 12px    | 14px    | 16px（**重圆方形，非正圆**） |
| 边框宽          | 2px     | 2px     | 2px                          |
| 内勾尺寸        | 10×10px | 12×12px | 16px font-size               |
| label font-size | 12px    | 14px    | 16px                         |

```css
/* 默认（未选） */
background: rgb(247, 243, 223);
border: 2px solid #c4b89e;

/* hover */
border-color: #19c8b9;
transform: translateY(-1px);

/* checked */
background: #19c8b9; /* @primary-color */
border-color: #11a89b; /* @primary-color-active */
/* 内白色勾 pop 动画 */
@keyframes radio-pop {
    0% {
        transform: scale(0.4);
        opacity: 0;
    }
    60% {
        transform: scale(1.2);
    }
    100% {
        transform: scale(1);
        opacity: 1;
    }
}
/* 时长 0.15s ease（@motion-duration-fast） */

/* label */
color: #725d42;
font-weight: 500;
letter-spacing: 0.01em;
/* checked label */
color: #794f27;

/* focus-visible */
outline: 2px solid #f5c31c; /* 注意：Radio 用 @focus-yellow=#f5c31c，而非 Checkbox/Input 的 #ffcc00 */
outline-offset: 2px;

/* disabled */
opacity: 0.55;
cursor: not-allowed;
background: #f0ece2;
border-color: #d4c9b4;
/* label */
color: #c4b89e;

/* group 布局 */
/* horizontal */
display: flex;
gap: 12px;
/* vertical */
display: flex;
flex-direction: column;
gap: 8px;
```

## Rate

星级评分组件。每颗星都是 `naive-icons` 的 `StarIcon`，星上叠了一个视觉隐藏的原生 radio，因此整组天然具备单选语义与键盘能力。

Props：

| name           | type                             | default    | 说明                                       |
| -------------- | -------------------------------- | ---------- | ------------------------------------------ |
| `value`        | `number`                         | —          | 受控评分                                   |
| `defaultValue` | `number`                         | `0`        | 非受控默认评分                             |
| `count`        | `number`                         | `5`        | 星星数量                                   |
| `size`         | `'small' \| 'middle' \| 'large'` | `'middle'` | 尺寸                                       |
| `readonly`     | `boolean`                        | `false`    | 只读：无悬停预览、无点击、input 禁用       |
| `allowClear`   | `boolean`                        | `true`     | 再次点击当前星时把评分清空为 `0`           |
| `onChange`     | `(value) => void`                | —          | 评分变化回调，清空时收到 `0`               |

评分会被夹取到 `[0, count]` 并就近取整，因此传入 `4.6` 这类平均分会点亮 5 颗星并选中第 5 颗 —— 组件始终保证恰好有一颗星可以用 Tab 到达。

**尺寸表（图标盒子、间距，以及把 22px 扩散基准映射到当前星尺寸的 splash 缩放）：**

| 属性         | small   | middle      | large   |
| ------------ | ------- | ----------- | ------- |
| 星星盒子     | 20×20px | **26×26px** | 34×34px |
| 间距         | 4px     | 6px         | 8px     |
| splash 缩放  | 0.91    | 1.18        | 1.55    |

**精确样式：**

```css
/* group */
display: inline-flex; align-items: center;
gap: var(--rate-gap); /* 按尺寸 4 / 6 / 8px */

/* star —— 图标自带金色填充和一张脸，所以两者都交给 CSS 控制 */
.star {
    display: block;
    width: var(--rate-size);
    height: var(--rate-size);
}
.star .icon {
    /* naive-icons 的 StarIcon 写死了描边 #2A2A2A、填充 #E9C46A 和两只眼睛 */
    display: block; width: 100%; height: 100%;
    stroke: #c4b89e; /* --animal-text-color-disabled —— 未选中只有描边 */
    transition: stroke 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.star .icon path {
    fill: #f5c31c; /* --animal-warning-color */
    fill-opacity: 0;
    transition: fill-opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.star .icon circle {
    /* 图标上的两只眼睛只在点亮后出现 */
    fill: #794f27;
    opacity: 0;
    transition: opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.active .star .icon { stroke: #dba90e; /* --animal-warning-color-active */ }
.active .star .icon path { fill-opacity: 1; }
.active .star .icon circle { opacity: 1; }

/* item 与 hover 上浮 */
.item { transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1); }
.item:hover { transform: translateY(-1px); }

/* focus-visible —— 焦点环画在星星上，隐藏的 radio 仍是焦点所有者 */
.input:focus-visible ~ .star {
    border-radius: 50%;
    outline: 2px solid #f5c31c; /* @focus-yellow */
    outline-offset: 1px;
}

/* 选中动画 —— 新点亮的星星弹一下，再补一组六点扩散 */
@keyframes animal-rate-pop {
    0% { transform: scale(0.55); }
    60% { transform: scale(1.15); }
    100% { transform: scale(1); }
}
/* .pop 以 0.35s cubic-bezier(0.4, 0, 0.2, 1) 播放，并用 60ms 逐颗延迟
   （--rate-pop-delay），让新点亮的星星依次弹出 */

.splash {
    position: absolute; top: 50%; left: 50%;
    width: 22px; height: 22px; margin: -11px 0 0 -11px;
    border-radius: 50%;
    transform: scale(var(--rate-splash-scale)); /* 22px 基准几何 → 当前星尺寸 */
    animation: animal-rate-splash 0.6s ease forwards;
    pointer-events: none;
}
/* animal-rate-splash 只画六个点，不铺底色 —— 最终被填充的只有星星本身。点向外飞到
   36px/32px 并带负 spread，同时渐隐，颜色取 #f5c31c。同一时刻只挂载一个 splash
   （被点击的那颗星），并以提交计数器作为 key，因此每次提交都能重放动画。 */

/* 只读 —— 去掉 hover 上浮与手型光标，星星保持金色 */
.readonly .item { cursor: default; }
.readonly .item:hover { transform: none; }
```

## Select

支持受控和非受控用法。点击触发区展开菜单，↑ / ↓ 导航，Enter 确认，Esc 取消。

```css
.select {
    position: relative;
    display: inline-block;
    min-width: 140px;
}
.selectTrigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 13px;
    background: #fff;
    border: 2px solid #e8dcc8;
    border-radius: 12px;
    cursor: pointer;
    transition: all 0.2s ease;
    /* hover：border-color #d4c4a8，背景 #fffdf7 */
}
.selectValue {
    flex: 1;
    font-size: 14px;
    color: #725d42;
    font-weight: 600;
    text-align: left;
}
.selectPlaceholder {
    flex: 1;
    font-size: 14px;
    color: #a09080;
    text-align: left;
}
.selectArrow {
    color: #a09080;
    transition: transform 0.2s ease;
    /* .selectTrigger.isOpen：rotate(180deg)，color #19c8b9 */
}

/* showSearch —— input 取代 trigger 内的 label */
.selectSearchInput {
    flex: 1;
    min-width: 0;
    padding: 0;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    color: #725d42;
    background: transparent;
    border: none;
    border-radius: 12px;
    outline: none;
    /* ::placeholder：#a09080，weight 400 */
    /* :focus-visible：outline 2px solid #ffcc00，outline-offset 2px */
}

/* allowClear —— 与 Input 的清除按钮同一套规格 */
.selectClear {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    margin-right: 6px;
    color: #c4b89e;
    background: transparent;
    border: none;
    border-radius: 50%;
    transition: all var(--animal-motion-duration-fast) var(--animal-motion-ease);
    /* hover：color #725d42，background rgba(114, 93, 66, 0.1) */
    /* :focus-visible：outline 2px solid #19c8b9 */
}

.selectDropdown {
    width: max-content;
    padding: 12px 0;
    background: #ffeea0;
    border-radius: 28px;
    animation: dropdownFadeIn 0.2s ease forwards;
}
.selectOption {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 10px 30px 10px 14px;
    font-size: 14px;
    font-weight: 500;
    color: #725d42;
    white-space: nowrap;
    cursor: pointer;
    /* hover / active：weight 700 */
    /* hover::before：10px #f5a623 的三角游标从左侧滑入 */
}
.selectOptionPillBar {
    /* 选中标记：height 14px，margin 0 20px，background #ffcc00，opacity 0.3，radius 7px */
}
.selectNotFound {
    padding: 10px 14px;
    font-size: 14px;
    font-weight: 500;
    color: #a09080;
    text-align: center;
    white-space: nowrap;
}
```

> 完整交互行为：键盘 roving、按视口方向翻转下拉、点击外部关闭。开启 `showSearch` 时 `role="combobox"` 落在 trigger 内的 `<input>` 上（ARIA 1.2），而不是 trigger `<div>`；无匹配结果会渲染成一个禁用的 `role="option"`，保证 `listbox` 始终有合法子节点。
>
> **弹出位置**由 `variant` 控制。面板按内容确定宽度，与触发区间隔 6px。
>
> - `'default'` 在触发区下方水平居中。下方放不下且上方空间更大时向上翻转。
> - `'game'` 优先在右侧垂直居中，右侧放不下时改用左侧。无法垂直居中时向上或向下展开，两侧都放不下时使用默认布局。
>
> 面板通过 Portal 挂到最近的模态对话框或 `document.body`，避开滚动区和异形裁剪。外层使用 `position: fixed` 和 `z-index: 999`，随布局、滚动和可视视口变化重新定位。面板贴近边缘时向内移动，空间不足时可在内部滚动。键盘导航会将当前选项滚入可视区域。Tab 或 Shift+Tab 收起菜单并继续移动焦点，滚动容器不占用 Tab 停靠点。

## TreeSelect

TreeSelect 复用 Select 的触发区与下拉面板表面，面板内是带缩进的树形行。支持单选、`multiple` 多选，以及 `treeCheckable` 父子级联勾选和父节点半选。搜索会保留并展开命中节点的祖先。

```css
.treeSelect {
    position: relative;
    display: inline-block;
    min-width: 220px;
    max-width: 100%;
}
.treeSelectTrigger {
    /* 与 Select 同一表面：padding 8px 13px，背景 #fff，边框 2px solid #e8dcc8，圆角 12px */
    /* hover：border-color #d4c4a8，背景 #fffdf7；focus-visible：outline 2px solid #ffcc00 */
}
.treeSelectDropdown {
    min-width: 240px;
    max-width: min(92vw, 420px);
    max-height: 320px;
    padding: 12px 8px;
    overflow: auto;
    background: #ffeea0;
    border-radius: 28px;
    animation: dropdownFadeIn 0.2s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
.treeSelectNode {
    display: flex;
    align-items: center;
    gap: 6px;
    /* padding-left 为 14px + level * 18px，按行内联设置 */
    padding-top: 7px;
    padding-right: 16px;
    padding-bottom: 7px;
    font-size: 14px;
    font-weight: 500;
    color: #725d42;
    white-space: nowrap;
    cursor: pointer;
    border-radius: 12px;
    /* hover / active：weight 700，背景 rgba(255, 255, 255, 0.45) */
    /* selected：weight 700，color #794f27，非勾选模式另有 Select 的 pill 标记 */
    /* disabled：color #c4b89e，cursor not-allowed，无 hover 背景 */
}
.treeSelectSwitcher {
    /* 20px 圆形点击区，color #8a7b66；hover 时 color #19c8b9，背景 rgba(255, 255, 255, 0.65) */
    /* 叶子行保留 20px 占位，保证文案对齐 */
}
.treeSelectCheckbox {
    width: 18px;
    height: 18px;
    color: #fff;
    background: rgb(247, 243, 223);
    border: 2px solid #c4b89e;
    border-radius: 50%;
    /* checked / mixed：背景 #19c8b9，边框 #14a99c；mixed 显示 8px 白色横线 */
}
```

> 触发区是 combobox，带 `aria-haspopup="tree"`，`aria-activedescendant` 指向当前行。面板是 `tree`，内部为平铺的 `treeitem` 行，带 `aria-level`、`aria-setsize`、`aria-posinset`、`aria-expanded`、`aria-selected`，勾选模式下还有 `aria-checked`（`true`、`false` 或 `mixed`）。方向键负责移动、展开、收起和回到父节点。Home 和 End 跳到首尾可见的可用行。Enter 或 Space 激活当前行，Esc 先清空搜索词，否则收起，Tab 收起。弹出位置、Portal 挂载、点击外部关闭和 `game` 侧边 variant 与 Select 一致。减少动态效果时去掉下拉动画与过渡。
>
> 勾选模式下，父节点 key 只在全部可勾选后代都选中时才进入 `value`。禁用和 `selectable: false` 节点不会通过级联进入 `value`，触发区显示最上层全选节点的文案，不重复展示其后代。

## DatePicker

日历弹层日期选择器；值为纯 `YYYY-MM-DD` 字符串（面板的日期运算走 dayjs，见 [ADR 0005](../../adr/0005-dayjs-as-the-date-layer.md)）。触发区沿用 Input 视觉规格，
弹层为奶油色卡片，支持 月 / 年 / 日 三级视图切换。

**触发区（对齐 Input）：**

| 属性        | small | middle | large |
| ----------- | ----- | ------ | ----- |
| 高度        | 32px  | 40px   | 48px  |
| 内边距      | `0 14px` | `0 18px` | `0 22px` |
| 字号        | 12px  | 14px   | 16px  |
| 圆角        | 40px  | 50px   | 50px  |

```css
background: #fffbe7;      /* 无边框，同 Input */
/* hover */ box-shadow: 0 3px 0 0 #c4b89e;
/* 展开/聚焦 */ box-shadow: 0 3px 0 0 #e0b800, 0 0 0 3px rgba(255, 204, 0, 0.15);
/* error */ box-shadow: 0 3px 0 0 #c94444;
/* warning */ box-shadow: 0 3px 0 0 #dba90e;
/* disabled */ background: #ece8dc; box-shadow: none; opacity: 0.6;
```

**弹出面板：**

```css
width: 280px;
padding: 14px;
background: #fffdf7;
border: 1.5px solid #e8dcc8;
border-radius: 20px;
box-shadow: 0 6px 18px rgba(61, 52, 40, 0.12);
/* 入场：淡入 + 6px 上滑，0.2s cubic-bezier(0.4, 0, 0.2, 1) */
/* 退场：同款 0.2s 过渡反向播放，动画结束后才卸载面板 */
```

**头部导航按钮**（`上一年` / `上个月` / `下个月` / `下一年`）：26×26px、无边框、`#a0936e`，hover 为 `rgba(114, 93, 66, 0.1)`
背景 + `#19c8b9` 前景，圆角 8px。**年-月标签按钮**：14px / 700 / `#725d42`，hover 青色浅底。

**日期格**（42 格 = 6 周，含上/下月补位日期）：

```css
width: 32px; height: 32px; border-radius: 50%;   /* 圆形 */
color: #725d42; font-size: 13px; font-weight: 500;
/* hover */ background: #e6f9f6; color: #19c8b9;
/* 范围模式 hover */ background: #ffd54f; color: #725d42; /* 与选中同色系（琥珀） */
/* 今天（仅单日期模式；范围模式不圈出今天） */ box-shadow: inset 0 0 0 1.5px #19c8b9; color: #19c8b9; font-weight: 700;
/* 选中 */ background: #19c8b9; color: #fff; font-weight: 700;
/* 相邻月 */ color: #c4b89e; font-weight: 400;
/* 禁用（disabledDate） */ color: #d4c9b4; cursor: not-allowed;
```

**月份 / 年份格**（3×4 网格）：高 36px、圆角 12px，配色同日期格。

**底部** —— `今天`（仅单日期模式，可用 `showToday` 关闭；跳转到今天并将其设为待选日期）13px / 700 / `#8a7b66`，
hover 背景 `rgba(114, 93, 66, 0.1)` + `#725d42` 文字，上边框 `1px solid #f0e8d8`；`确定`（`#8a7b66` 底、`#fff` 字、
12px / 700，hover `#796c5a`）经 `onChange` 提交待选值并以 0.2s 退场动效关闭。

**交互：** 点选日期仅更新待选值（触发区实时显示）；`确定` 提交并关闭，Esc / 点击外部丢弃待选。键盘 Enter/空格/
下箭头展开，方向键移动焦点日期，Enter 设为待选，PageUp/PageDown 切换月份。

面板通过 Portal 挂到最近的模态对话框或 `document.body`，在布局、滚动或视口变化时跟随触发区。默认在触发区下方 6px 展开，下方放不下且上方空间更大时向上翻转。空间不足时面板内部可滚动。Tab 按触发区、面板按钮、下一个字段的顺序移动。Shift+Tab 从触发区返回上一项，在弹窗首项时回到弹窗的最后一个控件。窄屏下可横向滚动查看范围模式的两个月份。

按日选择时，若 `disabledDate` 禁用了今天，`今天` 按钮不可用，文字为 `#d4c9b4`，鼠标指针为 `not-allowed`。面板打开期间，今天的标记和快捷按钮在本地午夜更新。确认时重新检查待选日期或范围的两个端点。PageUp / PageDown 切换到较短的月份时，焦点最晚落在目标月的最后一天。面板按钮保留原生 Enter 和空格键操作。

**月份选择（`picker="month"`）** —— 面板直接打开 12 个月网格（无日期格）；点击月份设为待选值，`确定` 提交
`YYYY-MM`（`format` 默认 `YYYY-MM`）；年份标签仍可切换年份视图并返回。只要 `disabledDate` 允许当月的任意一天，就能选择该月。
月份网格、键盘、`今天` 快捷按钮和确认操作都遵循这一规则。禁用的月份按钮和快捷按钮使用透明背景、`#d4c9b4` 文字和 `not-allowed` 鼠标指针。

**范围模式（`range`）** —— 左右联动双面板（左侧为开始月份，右侧为下一月）；第一次点击确定待选开始日期，第二次点击
确定待选结束日期（两者均在 `确定` 时提交）；第二次点击早于开始日期时重置为新的开始日期；触发区分为两栏显示
（`开始 | 结束`），中间以 1px 竖向
分隔线（`#e8dcc8`，高 16px）隔开，类似入住 / 退房控件。面板宽度变为 600px（两个 280px 面板 + 12px 间距）；
有效范围内的每个日期（开始、结束及中间所有日期）均以橙色圆呈现：

```css
/* 区间内（已选范围，或选择结束日期时的悬停预览） */
background: #ffc107; color: #fff; border-radius: 50%;
/* 区间内 hover */ background: #e5a200;
/* 起止端点 */ background: #ffb400; color: #fff; font-weight: 700; border-radius: 50%; border: 1px solid #fff;
```

**范围选中** —— 选中日期均以浅琥珀色圆呈现（`#ffc107` 底 + `#fff` 白色文字，`border-radius: 50%`）；
hover 背景加深为 `#e5a200`。起止端点使用 `#ffb400`，配 `#fff` 白色文字并带 1px 白色描边。日期格固定 32×32 并在
网格轨道中居中（`justify-self: center`），保证填充为正圆而非椭圆。无连续色带背景，每个选中日期独立成圆。

**选择结束日期时的悬停预览** —— 确定开始日期后，悬停会实时预览待选区间，且旧范围高亮让位：悬停晚于开始日期的日期时
高亮 `[开始, 悬停]`，悬停日期作为潜在终点；悬停早于开始日期的日期时反向高亮 `[悬停, 开始]`，把悬停日期作为新的
潜在起点（点击即重置开始日期）。与主流范围选择器的交互模型一致。
