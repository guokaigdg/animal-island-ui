# Overlays — 精确样式规范

[主题行为](../themes.md) · Modal 与 Drawer 将主题传到 Portal 根节点。SSR 场景下，先完成水合，再挂载 Portal 并为打开的弹层设置焦点和滚动锁。Tooltip 的 CSS 与 SVG 共用背景和边框变量。下文色值用于亮色模式。

浮在页面内容之上的层：Modal、Drawer、Tooltip 的精确取值

Modal、Drawer、Image 预览和 Upload 预览共享弹层顺序和背景滚动锁。遮罩默认从 `z-index: 1000` 起，每增加一层递增 1。Tab 在最上方可见弹层中可见且可用的控件间循环，该弹层处理内部控件未消费的 Escape。关闭时焦点回到触发元素。Suspense 暂时隐藏弹层时保留其堆叠顺序，释放滚动锁和键盘控制权。没有可见弹层时恢复页面原有的滚动设置。

## Modal（SVG blob 裁切路径）

**SVG clip-path 完整 path d 值（精确还原 blob 轮廓）：**

```jsx
<svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden>
    <defs>
        <clipPath id="animal-modal-clip" clipPathUnits="objectBoundingBox">
            <path
                d="M0.501,0.005 L0.501,0.005 L0.523,0.005 L0.549,0.006
        C0.704,0.01,0.796,0.017,0.825,0.027
        L0.827,0.028
        C0.872,0.045,0.939,0.044,0.978,0.17
        C1,0.254,1,0.365,0.99,0.505
        L0.988,0.513
        C0.979,0.558,0.971,0.598,0.965,0.633
        C0.956,0.689,0.979,0.77,0.964,0.865
        C0.953,0.928,0.921,0.966,0.869,0.979
        C0.821,0.986,0.773,0.992,0.726,0.995
        L0.712,0.996 L0.694,0.997
        C0.648,1,0.586,1,0.507,1
        L0.501,1 L0.464,1
        C0.385,1,0.325,0.998,0.283,0.995
        C0.234,0.992,0.184,0.987,0.133,0.979
        C0.081,0.966,0.05,0.928,0.039,0.865
        C0.023,0.77,0.047,0.689,0.037,0.633
        C0.031,0.595,0.023,0.552,0.013,0.505
        C-0.006,0.365,-0.002,0.254,0.024,0.17
        C0.064,0.045,0.13,0.045,0.174,0.028
        L0.175,0.028
        C0.204,0.017,0.303,0.009,0.474,0.005
        L0.501,0.005"
            />
        </clipPath>
    </defs>
</svg>
```

**Modal 精确样式：**

```css
/* mask */
background: rgba(0, 0, 0, 0.35);
animation: animal-fade-in 0.25s ease;
z-index: 1000;
user-select: none; /* chrome — never hosts a selection */

/* modal container */
max-width: calc(100vw - 32px);
max-height: calc(100vh - 64px);  /* 老浏览器回退 */
max-height: calc(100svh - 64px); /* 按可视高度算，而不是地址栏收起时的大视口 */
animation: animal-zoom-in 0.3s ease;

/* prefers-reduced-motion: reduce —— scale(0.92) → scale(1) 的缩放属于位移动效，
   予以关闭（面板落回静止态 scale(1)，不会消失或卡在中间帧）。
   遮罩的纯 opacity 淡入不属于位移动动效，予以保留。 */

/* clipped content area */
clip-path: url(#animal-modal-clip);
background: rgb(247, 243, 223);
color: rgb(128, 115, 89);
padding: 48px 48px 32px 48px;

/* title */
font-size: 28px;
font-weight: 700;
color: rgba(114, 93, 66, 1);
padding-bottom: 15px;
user-select: none;

/* close button */
width: 32px;
height: 32px;
font-size: 22px;
color: rgba(114, 93, 66, 0.6);
border-radius: 50%;
transition: all 0.2s;
user-select: none;
/* hover */
background: rgba(114, 93, 66, 0.1);
color: rgba(114, 93, 66, 1);

/* body */
font-size: 20px;
font-weight: 600;
line-height: 1.6;
color: #8a7b66;
padding-bottom: 20px;
user-select: text; /* content stays copyable */

/* footer */
gap: 12px;
user-select: none;

/* normal button */
height: 40px;
padding: 0 24px;
font-size: 18px;
border: 2px solid rgba(114, 93, 66, 0.3);
border-radius: 39.81px;
transition: all 0.2s;
line-height: 1;
/* hover */
border-color: rgba(114, 93, 66, 0.6);
background: rgba(114, 93, 66, 0.08);

/* primary button (confirm) */
color: rgba(114, 93, 66, 1);
background: rgba(255, 204, 0, 1); /* game yellow! */
border-color: rgba(255, 204, 0, 1);
/* hover */
background: rgba(255, 204, 0, 0.85);
border-color: rgba(255, 204, 0, 0.85);
```

**弹窗 chrome 不可选中，只有内容区可选。** 遮罩、标题行、标题、关闭 × 与底部按钮区均为 `user-select: none`，内容区为 `user-select: text`（正文仍可复制）。不这么设的话，双击标题会选中一个词，暖黄 `::selection` 会在弹窗里涂出一块莫名的高亮。

## Drawer（下沉景深）

**下沉景深抽屉 — 背景下沉 + 缩放 + 降亮突出主体。**

- `pushBackground`（默认 `true`）：打开时，`document.body` 下每个非 fixed 的直接子元素施加 `transform: scale(0.94)`、`border-radius: 14px`、`overflow: hidden`，过渡 `0.36s cubic-bezier(0.2, 0, 0.2, 1)`。fixed 定位元素、`[data-animal-drawer-ignore]` 节点以及 Modal 和 Drawer 的 portal 包裹器都会被排除。
- 被下沉的背景**刻意不加 `filter`**。`filter` 是非合成器属性：它会为每个背景元素新建合成层，并对整个视口做逐像素高斯模糊，症状就是**首次打开卡顿**（此时各层需要从零光栅化），而之后打开却很顺。景深读数由 `scale` + 圆角 + 遮罩压暗承担。同时在过渡开始前加 `will-change: transform`，让分层提前完成而不是发生在动画中途。
- `prefers-reduced-motion: reduce` 下**同时**关闭背景下沉（缩放位移）与面板自身的 `translateX/Y(±100%) → none` 滑入，与 `Modal` 关闭 `scale(0.92) → scale(1)` 缩放入场保持一致。面板直接落位，不会停在中间帧或不可见。遮罩的 opacity 过渡不属于位移动效，予以保留。
- **面板 chrome 不可选中，只有内容区可选。** 遮罩、标题行、标题、关闭 × 与底部按钮区均为 `user-select: none`，内容区为 `user-select: text`（正文仍可复制）。不这么设的话，双击标题会选中一个词；双击触发按钮打开抽屉时，第二击会落在正在滑入的面板上并落下一块选区 —— 暖黄 `::selection` 于是把弹窗里涂出一块莫名的高亮。

```css
/* mask — light black (0.18), lighter than Modal so the recessed background stays visible (key to the depth effect) */
position: fixed;
inset: 0;
z-index: 1000;
background: rgba(0, 0, 0, 0.18);
animation: animal-drawer-fade-in 0.25s ease;
user-select: none; /* chrome — never hosts a selection */

/* panel (shared) */
position: fixed;
z-index: 1001;
display: flex;
flex-direction: column;
background: rgb(247, 243, 223);
color: rgb(128, 115, 89);
font-family: Nunito, 'Noto Sans SC', sans-serif;
overflow: hidden;
animation-duration: 0.3s;
animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
animation-fill-mode: both;

/* panel direction (0 radius on the viewport edge, 20px on the content edge) */
/* right */
top: 0; right: 0; height: 100vh;
height: 100svh; /* 抽屉铺满可视高度，而不是地址栏收起时的大视口 */
max-width: calc(100vw - 32px);
border-radius: 20px 0 0 20px;
box-shadow: -12px 0 32px rgba(61, 52, 40, 0.18);
animation-name: animal-drawer-slide-right; /* translateX(100%) → 0 */
/* left */
border-radius: 0 20px 20px 0;
box-shadow: 12px 0 32px rgba(61, 52, 40, 0.18);
animation-name: animal-drawer-slide-left; /* translateX(-100%) → 0 */
/* top */
border-radius: 0 0 20px 20px;
box-shadow: 0 12px 32px rgba(61, 52, 40, 0.18);
animation-name: animal-drawer-slide-top; /* translateY(-100%) → 0 */
/* bottom */
border-radius: 20px 20px 0 0;
box-shadow: 0 -12px 32px rgba(61, 52, 40, 0.18);
animation-name: animal-drawer-slide-bottom; /* translateY(100%) → 0 */

/* title */
font-size: 28px;
font-weight: 700;
color: rgba(114, 93, 66, 1);
user-select: none;

/* close button × */
width: 32px; height: 32px;
font-size: 22px;
color: rgba(114, 93, 66, 0.6);
border-radius: 50%;
user-select: none;
/* hover */
background: rgba(114, 93, 66, 0.1);
color: rgba(114, 93, 66, 1);

/* body */
font-size: 20px;
font-weight: 600;
line-height: 1.6;
color: #8a7b66;
padding: 0 24px 24px 24px;
user-select: text; /* content stays copyable */

/* footer */
gap: 12px;
padding: 0 24px 24px 24px;
user-select: none;
```

**背景下沉（JS 注入到 body 非固定子元素的 inline style）：**

```css
transform: translateY(24px) scale(0.96);
filter: brightness(0.85) saturate(0.9);
transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1),
            filter 0.3s cubic-bezier(0.4, 0, 0.2, 1);
```

> `pushBackground={false}` 时跳过此效果，退化为普通遮罩抽屉。多个抽屉让同一元素下沉时，无论关闭顺序如何，都在最后一个相关抽屉关闭时恢复该元素的原始内联样式。

## Tooltip（default 与 island 变体）

源码：`src/components/Tooltip/tooltip.module.less`。`default` 与 `island` 是两套**完全不同**的视觉，不要混淆。

**default 变体（标准温色 bubble）：**

```css
background: rgb(247, 243, 223); /* @tooltip-bg */
border: 2px solid #c4b89e; /* @tooltip-border */
border-radius: 16px; /* @border-radius-sm */
padding: 6px 12px;
max-width: 240px;

font-size: 12px;
font-weight: 500;
line-height: 1.5;
letter-spacing: 0.01em;
color: #725d42;

box-shadow: 0 3px 10px rgba(61, 52, 40, 0.1); /* @shadow-base */
z-index: 100;

/* distance from the trigger */
gap: 10px;
/* entry animation: translateY 4px → 0, smooth fade in/out */

/* triangular arrow */
size: 8px;
border-radius: 2px; /* 8px diamond, 2px radius — not 6px */
```

**island 变体（透明有机气泡）：**

```css
background: transparent; /* transparent container, no border, no shadow */
border: none;
box-shadow: none;
/* Note: island is **not** the Modal blob clip-path — it is a transparent container whose inner content carries its own bubble */

/* content area */
padding: 12px 20px;
max-width: 280px;
font-weight: 600;
line-height: 1.55;
text-align: center;

/* arrow: 14px dot (borderless) or 10px diamond (bordered) */
.islandArrow {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    filter: drop-shadow(0 4px 14px rgba(121, 79, 39, 0.14));
}
```

placement 12 种：`top` / `top_start` / `top_end` / `bottom` / `bottom_start` / `bottom_end` / `left` / `left_start` / `left_end` / `right` / `right_start` / `right_end`。
