# Demo Site

组件页的[主题切换](./themes.md)在宽度超过 1060px 时位于右上角，768px 至 1060px 时位于侧栏，更窄时位于导航抽屉中。示例站使用 `animal-island-ui:theme` 保存偏好。

**指南**下的 **Theme 明暗模式**（`#/theme`）用固定的亮色与暗色主题展示同一份任务清单。两份预览共享任务进度，窄屏下改为上下排列。局部示例默认跟随系统，切换时只更新该区域和可复制的代码，保留站点的主题偏好。

以下规范描述的是 Demo 与文档站，不属于发布的组件库。它们是 `demo/App.tsx` 的实际布局数值，保留下来用于还原完整页面效果。

## 整体布局

```css
/* 页面背景 */
/* 首页 */
background:
    url(home_bg.svg) center/cover no-repeat,
    #7dc395;
/* 组件页 */
background: url(content_bg_pc.jpg) center fixed;

/* Sidebar */
width: 220px;
min-width: 220px;
background: url(menu_bg.svg) center/cover no-repeat;
```

## Sidebar 精确值

```css
/* 顶部 Logo 区 */
padding: 20px 16px 12px;
border-bottom: 1px solid #e8e2d6;
font-weight: 700;
font-size: 15px;
color: #725d42;
letter-spacing: 0px;

/* Logo 图片 */
width: 24px;
height: 24px;
margin-right: 8px;

/* 菜单列表 */
padding: 8px 0;

/* 分类标题 */
padding: 12px 16px 4px;
font-size: 11px;
color: #a0936e;
font-weight: 600;
letter-spacing: 0.5px;
text-transform: uppercase;

/* 菜单项 */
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

## 主内容区

```css
/* 桌面 */
padding: 32px 40px;

/* 底部装饰图（桌面端，固定定位）*/
left: 220px;
width: calc(100% - 220px);
z-index: 0;
pointer-events: none;
```

## 移动端适配

```css
/* 顶栏 */
height: 52px; padding: 0 12px;
background: rgba(255, 252, 244, 0.92);
backdrop-filter: blur(8px);
border-bottom: 1px solid #e8e2d6;
z-index: 50;

/* 居中的 Animal Island UI 标题 */
font-family: 'GROBOLD', Nunito, sans-serif;
font-size: 18px; font-weight: 800; color: var(--animal-text-body);

/* 返回按钮使用 28px 的 ArrowLeftIcon，菜单按钮使用 24px 的 MenuIcon */
width: 44px; height: 44px; padding: 0; border-radius: 50%;
/* ArrowLeftIcon */ fill: var(--animal-bg-highlight);

/* 主内容区 */
padding-top: 68px;
scroll-padding-top: 52px;

/* 屏幕宽度不超过 480px 时，页面标题飘带使用 Title 的 middle 尺寸，左外边距为 12px。 */

/* 抽屉 */
width: 240px; z-index: 99;
box-shadow: 4px 0 24px rgba(0, 0, 0, 0.15);
/* 遮罩 */ background: rgba(0, 0, 0, 0.35); z-index: 98;
```

视口宽度不超过 480px 时，DatePicker、Notification、Pagination 和 Select 示例区的内边距缩小到 12px。标题旁的标签按组换行。空间不足时，Select 的两个自定义占位文本示例分行显示。日期范围框根据可用空间调整宽度，最大为 300px，视口宽度小于 360px 时使用小尺寸。

较宽的 API 表格在各自的容器内横向滚动。示例区内容宽度不超过 600px 时，代码块为复制按钮预留一行。不超过 520px 时，分页示例将页码放在同一行，总条数与每页条数切换器或跳转框移到下一行。表格内置分页沿用同样的布局。

## HomePage

```css
/* Hero 区域 */
padding: 60px 40px 40px;
min-height: 80vh;

/* 主标题 */
font-size: 50px;
font-weight: 700;
color: #fff9e6;
text-shadow: 0px 4px 1px rgba(0, 0, 0, 0.4);
margin: 0 0 12px;

/* 版本 Badge */
font-size: 12px;
font-weight: 600;
padding: 2px 10px;
border-radius: 10px;
background: #e6f9f6;
color: #19c8b9;
margin-left: 8px;

/* 副标题 */
font-size: 17px;
color: #7c5734;
line-height: 1.7;
margin: 0 0 28px;
max-width: 520px;

/* Logo 图片 */
width: 172px;
height: 172px;

/* Section */
padding: 48px 40px;
max-width: 960px;
margin: 0 auto;

/* Section 标题 */
font-size: 24px;
font-weight: 700;
color: #725d42;
margin: 0 0 8px;

/* Section 描述 */
font-size: 14px;
color: #7c5734;
margin-bottom: 32px;

/* Feature 网格 */
grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
gap: 16px;

/* Feature Card hover */
transform: translateY(-4px);
box-shadow: 0 8px 24px rgba(114, 93, 66, 0.15);

/* Feature 图标 hover */
transform: scale(1.1) rotate(-4deg);

/* 代码块 */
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

**代码高亮配色：**

| Token 类型              | 颜色                            |
| ----------------------- | ------------------------------- |
| 注释                    | `#6b5e50`（italic, weight 400） |
| 字符串                  | `#a8d4a0`                       |
| JSX 标签                | `#f0a870`                       |
| 关键字 / npm/pnpm       | `#f0a870`                       |
| 命令动词（install/add） | `#a8d4a0`                       |
| 括号 `{}`               | `#d4b896`                       |
| 箭头 `=>`               | `#d4a0e0`                       |
| CSS 变量名              | `#e8c87a`                       |
| `:root`                 | `#f0a870`                       |
| 十六进制色值            | `#8ab8e0`                       |

# 图表导航

**图表统计** 分类位于左侧菜单最下方，排在各组件分类之后。该分类只有一项 **Chart 图表**（`#/charts`），整个分类集中在一个页面：顶部常驻一条类型切换条，先是 **全部**，再是 19 个类型，页面只挂载当前选中的那一种。默认的 **全部** 呈现原来的总览（样式精选与基础图表），选中某个类型则换成该类型的完整演示。桌面侧栏与移动端菜单共用这份配置。

| `Chart.type` | 切换条名称 |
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

`demo/chartPages.ts` 统一维护 `type`、中文 `label`、英文 `englishLabel` 和 `desc`。切换按钮显示中文 `label`，英文名放在 title 提示里，既保留英文对照又不挤占切换条。选中类型会写入 hash `#/chart-${type}`（**全部** 对应 `#/charts`），因此每个类型仍然可以直接分享链接，页面标题也跟着选择走；例如 **山峰图** 打开 `#/chart-mount`，组件使用 `<Chart type="mount" series={series} />`。显示名称不是 API 取值，也不是独立导出的组件。总览卡片和图集链接继续使用中文 `label`。

图表视觉、交互与图集布局见 [Chart](components/charts.md)。
