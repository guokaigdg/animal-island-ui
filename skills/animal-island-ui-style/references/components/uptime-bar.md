# UptimeBar — props reference

Props/types below are copied from the library source. In an npm-installed project, the installed package's TypeScript declarations (`dist/types/index.d.ts`) are the ground truth — prefer exploring them when in doubt.

## UptimeBar

Compact horizontal strip of full-pill (`border-radius: 999px`) time-slot bars for service availability history or probe latency/packet-loss monitoring. Uses semantic theme tokens for both light and dark modes (`operational` grass green, `degraded` warm yellow, `outage` coral red, `maintenance` mint teal, `unknown` warm sand), a single horizontally clamped floating tooltip, optional footer summary, and roving keyboard navigation.

```ts
type UptimeBarStatus = 'operational' | 'degraded' | 'outage' | 'maintenance' | 'unknown';
type UptimeBarSize = 'small' | 'middle' | 'large';

interface UptimeBarItem {
    key?: string | number;          // stable key; defaults to array index
    status: UptimeBarStatus;        // REQUIRED
    label?: React.ReactNode;        // time or slot label (e.g. '2026-03-01', '14:20')
    description?: React.ReactNode;  // optional details (e.g. '延迟 38ms · 丢包 0%')
    color?: string;                 // per-item color override (CSS color or var)
    tooltip?: React.ReactNode;      // per-item tooltip content; highest priority
    ariaLabel?: string;             // custom screen-reader label; auto-composed when omitted
}

interface UptimeBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
    items: readonly UptimeBarItem[];                           // REQUIRED — ordered left to right
    size?: UptimeBarSize;                                      // small=20px / middle=28px (default) / large=36px
    tooltip?: boolean;                                         // default true
    tooltipRender?: (item: UptimeBarItem, index: number) => React.ReactNode;
    startLabel?: React.ReactNode;                              // footer left label (e.g. '90 天前')
    summary?: React.ReactNode;                                 // footer center text (e.g. '99.92% 可用')
    endLabel?: React.ReactNode;                                // footer right label (e.g. '今天')
    statusLabels?: Partial<Record<UptimeBarStatus, string>>;   // overrides default Chinese status labels
    onItemClick?: (item: UptimeBarItem, index: number) => void;
    onActiveChange?: (item: UptimeBarItem | null, index: number | null) => void;
    emptyText?: React.ReactNode;                               // default '暂无状态记录'
    animated?: boolean;                                        // default true; honors prefers-reduced-motion
}
```

```tsx
import { UptimeBar, type UptimeBarItem } from 'animal-island-ui';
import 'animal-island-ui/style';

const probeSamples: UptimeBarItem[] = [
    { key: '03-01', status: 'operational', label: '03-01', description: '延迟 32ms · 丢包 0%' },
    { key: '03-02', status: 'degraded', label: '03-02', description: '延迟 180ms · 丢包 1.2%' },
    { key: '03-03', status: 'outage', label: '03-03', description: '节点超时' },
];

export default function ProbeHistory() {
    return (
        <>
            <UptimeBar
                aria-label="服务状态"
                items={probeSamples}
                startLabel="03-01"
                summary="99.4% 可用"
                endLabel="03-03"
            />
            <UptimeBar
                aria-label="探针记录"
                size="small"
                items={probeSamples}
                tooltipRender={(item) => (
                    <div>
                        <div>{item.label}</div>
                        <div>{item.description}</div>
                    </div>
                )}
                onItemClick={(item, index) => console.log(index, item)}
            />
        </>
    );
}
```

Notes:

- **Live updates**: give each sample a stable, unique `key` such as its timestamp. Numeric `1` and string `'1'` are distinct keys. The highlight and keyboard tab stop follow that key as the window shifts. Without a key they follow the array index. `onActiveChange` reports the new index when the active sample moves and `(null, null)` when it disappears.
- **Tooltip priority**: `item.tooltip` → `tooltipRender(item, index)` → default content (label + status dot/text + description). Returning `null`, `undefined`, `false` or `''` hides the tooltip for that bar. Numeric `0` is displayed. Use `tooltip={false}` to disable all tooltips.
- **Placement**: the tooltip follows the track as the layout shifts, stays within its width and flips below when space above is limited. Set `scroll-padding-top` on `html` or the nested scroll container to reserve space for a fixed header.
- **Keyboard & a11y**: root uses `role="group"` (supply `aria-label` or `aria-labelledby` when stacking multiple rows); bars use roving `tabIndex` with `ArrowLeft` / `ArrowRight` / `Home` / `End` navigation and `Escape` to dismiss the tooltip.
- **Mixed input**: `Escape` also dismisses hover-only tooltips without moving focus or canceling the focused control's default behavior. Moving the pointer out of the track restores the focused bar's tooltip unless it was dismissed with `Escape`.
