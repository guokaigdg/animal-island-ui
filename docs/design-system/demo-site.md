# Demo Site

On component pages the [theme switch](./themes.md) sits at the top right above 1060px, in the sidebar from 768px through 1060px and in the navigation drawer on smaller screens. The demo saves the preference under `animal-island-ui:theme`.

Under **指南**, **Theme 明暗模式** (`#/theme`) shows the same interactive checklist in two fixed theme scopes. Both previews share task progress and stack on narrow screens. The local example starts in system mode. Its switch updates only that example and the code you can copy, leaving the site preference unchanged.

These specs describe the demo and documentation site, not the shipped library. They are the actual layout values of `demo/App.tsx`, kept so the full page effect can be reproduced.

## Overall layout

```css
/* Page background */
/* Home page */
background:
    url(home_bg.svg) center/cover no-repeat,
    #7dc395;
/* Component pages */
background: url(content_bg_pc.jpg) center fixed;

/* Sidebar */
width: 220px;
min-width: 220px;
background: url(menu_bg.svg) center/cover no-repeat;
```

## Sidebar exact values

```css
/* Top logo area */
padding: 20px 16px 12px;
border-bottom: 1px solid #e8e2d6;
font-weight: 700;
font-size: 15px;
color: #725d42;
letter-spacing: 0px;

/* Logo image */
width: 24px;
height: 24px;
margin-right: 8px;

/* Menu list */
padding: 8px 0;

/* Category heading */
padding: 12px 16px 4px;
font-size: 11px;
color: #a0936e;
font-weight: 600;
letter-spacing: 0.5px;
text-transform: uppercase;

/* Menu item */
margin: 1px 5px;
height: 40px;
padding: 0 16px;
padding-left: 26px;
font-weight: 600;
font-size: 14px;
border-radius: 12px;
transition: all 0.15s;

/* inactive */
color: #8a7b66;
background: transparent;
/* inactive hover */
background: #d6dff0;
/* active */
color: #fff;
background: #b7c6e5;
```

## Main content area

```css
/* Desktop */
padding: 32px 40px;

/* Footer decoration (desktop, fixed positioning) */
left: 220px;
width: calc(100% - 220px);
z-index: 0;
pointer-events: none;
```

## Mobile adaptation

```css
/* Top bar */
height: 52px; padding: 0 12px;
background: rgba(255, 252, 244, 0.92);
backdrop-filter: blur(8px);
border-bottom: 1px solid #e8e2d6;
z-index: 50;

/* Centered Animal Island UI title */
font-family: 'GROBOLD', Nunito, sans-serif;
font-size: 18px; font-weight: 800; color: var(--animal-text-body);

/* Back and menu buttons with a 28px ArrowLeftIcon and a 24px MenuIcon */
width: 44px; height: 44px; padding: 0; border-radius: 50%;
/* ArrowLeftIcon */ fill: var(--animal-bg-highlight);

/* Main content */
padding-top: 68px;
scroll-padding-top: 52px;

/* At 480px and below, the page ribbon uses Title's middle size and a 12px left margin. */

/* Drawer */
width: 240px; z-index: 99;
box-shadow: 4px 0 24px rgba(0, 0, 0, 0.15);
/* Mask */ background: rgba(0, 0, 0, 0.35); z-index: 98;
```

The DatePicker, Notification, Pagination and Select demos reduce section padding to 12px at viewport widths up to 480px. Title tags wrap as a group. The two Select placeholder examples wrap onto separate lines when space is tight. Date range fields fit the available width up to 300px and use the small size below 360px.

Wide API tables scroll within their own frames. At content widths up to 600px, code blocks reserve a row for the copy button. At 520px and below, Pagination keeps page numbers together and moves the total and page size selector or jump input below them. The table example uses the same pagination layout.

## Home page

```css
/* Hero area */
padding: 60px 40px 40px;
min-height: 80vh;

/* Main heading */
font-size: 50px;
font-weight: 700;
color: #fff9e6;
text-shadow: 0px 4px 1px rgba(0, 0, 0, 0.4);
margin: 0 0 12px;

/* Version badge */
font-size: 12px;
font-weight: 600;
padding: 2px 10px;
border-radius: 10px;
background: #e6f9f6;
color: #19c8b9;
margin-left: 8px;

/* Subheading */
font-size: 17px;
color: #7c5734;
line-height: 1.7;
margin: 0 0 28px;
max-width: 520px;

/* Logo image */
width: 172px;
height: 172px;

/* Section */
padding: 48px 40px;
max-width: 960px;
margin: 0 auto;

/* Section heading */
font-size: 24px;
font-weight: 700;
color: #725d42;
margin: 0 0 8px;

/* Section description */
font-size: 14px;
color: #7c5734;
margin-bottom: 32px;

/* Feature grid */
grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
gap: 16px;

/* Feature card hover */
transform: translateY(-4px);
box-shadow: 0 8px 24px rgba(114, 93, 66, 0.15);

/* Feature icon hover */
transform: scale(1.1) rotate(-4deg);

/* Code block */
max-width: 600px;
margin: 0 auto;
padding: 20px 28px;
background: #2b2118;
border: 1px solid #3d3028;
border-radius: 20px;
font-size: 13px;
font-weight: 600;
color: #e8d5bc;
line-height: 1.8;
```

**Code highlighting palette:**

| Token type                 | Color                            |
| -------------------------- | -------------------------------- |
| Comment                    | `#6b5e50` (italic, weight 400)   |
| String                     | `#a8d4a0`                        |
| JSX tag                    | `#f0a870`                        |
| Keyword / npm/pnpm         | `#f0a870`                        |
| Command verb (install/add) | `#a8d4a0`                        |
| Braces `{}`                | `#d4b896`                        |
| Arrow `=>`                 | `#d4a0e0`                        |
| CSS variable name          | `#e8c87a`                        |
| `:root`                    | `#f0a870`                        |
| Hex color value            | `#8ab8e0`                        |

# Chart navigation

The **图表统计** category follows the component categories at the bottom of the sidebar. It holds a single entry, **Chart 图表** (`#/charts`), and the whole category lives on one page: a sticky type switcher sits at the top with **全部** followed by the 19 types, and only the selected type's demo is mounted. **全部** — the default — shows the original overview (style showcase and basic charts); picking a type swaps in that type's full demo. Desktop and mobile navigation share this configuration.

| `Chart.type` | Switcher label |
| --- | --- |
| `column` | 柱状图（Column） |
| `bar` | 条状图（Bar） |
| `line` | 折线图（Line） |
| `area` | 面积图（Area） |
| `mount` | 山峰图（Mountain） |
| `mix` | 混合图（Mixed） |
| `pie` | 饼图（Pie） |
| `ring` | 环形图（Ring） |
| `rose` | 玫瑰图（Rose） |
| `radar` | 雷达图（Radar） |
| `scatter` | 散点图（Scatter） |
| `bubble` | 气泡图（Bubble） |
| `arcbar` | 圆弧进度（ArcBar） |
| `gauge` | 仪表盘（Gauge） |
| `funnel` | 漏斗图（Funnel） |
| `word` | 词云图（WordCloud） |
| `candle` | K线图（Candlestick） |
| `time` | 时序图（TimeSeries） |
| `map` | 地图统计（Map） |

`demo/chartPages.ts` owns `type`, the Chinese `label`, the English `englishLabel` and `desc`. Switcher buttons show the Chinese `label` with the English name in their tooltip, so `englishLabel` stays meaningful without crowding the bar. Selecting a type writes the hash `#/chart-${type}` (`#/charts` for **全部**), so every type remains linkable and the page heading follows the selection; for example, **山峰图** opens `#/chart-mount` and renders `<Chart type="mount" series={series} />`. Display names are not API values or exported components. Overview cards and gallery links continue to use the Chinese `label`.

Chart visuals, interactions and gallery layout are defined in [Chart](components/charts.md).
