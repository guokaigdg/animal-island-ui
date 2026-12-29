import React from 'react';
import { Title, TitleColor, Typewriter } from '../src';
import FooterDemo from './components/Footer';
import IconDemo from './components/Icon/IconDemo';
import TabsDemo from './components/Tabs';
import CheckboxDemo from './components/Checkbox';
import RadioDemo from './components/Radio';
import RateDemo from './components/Rate';
import TooltipDemo from './components/Tooltip';
import TitleDemo from './components/Title';
import CodeBlockDemo from './components/CodeBlock';
import TableDemo from './components/Table/TableDemo';
import PaginationDemo from './components/Pagination';
import DrawerDemo from './components/Drawer/DrawerDemo';
import FormDemo from './components/Form';
import UploadDemo from './components/Upload';
import TagDemo from './components/Tag';
import NotificationDemo from './components/Notification';
import ProgressDemo from './components/Progress';
import LoadingDemo from './components/Loading';
import SkeletonDemo from './components/Skeleton';
import NoDataDemo from './components/NoData';
import BackTopDemo from './components/BackTop';
import ImageDemo from './components/Image';
import AvatarDemo from './components/Avatar';
import BadgeDemo from './components/Badge';
import ButtonDemo from './components/Button';
import InputDemo from './components/Input';
import SwitchDemo from './components/Switch';
import CardDemo from './components/Card';
import CollapseDemo from './components/Collapse';
import CursorDemo from './components/Cursor';
import ScrollbarDemo from './components/Scrollbar';
import ModalDemo from './components/Modal';
import TypewriterDemo from './components/Typewriter';
import DividerDemo from './components/Divider';
import BackgroundDemo from './components/Background';
import SelectDemo from './components/Select';
import CalendarDemo from './components/Calendar';
import DatePickerDemo from './components/DatePicker';
import TimePickerDemo from './components/TimePicker';
import CountdownDemo from './components/Countdown';
import CountUpDemo from './components/CountUp';
import TimeDemo from './components/Time';
import CarouselDemo from './components/Carousel';
import UptimeBarDemo from './components/UptimeBar';
import SkillDemo from './components/Skill';
import ThemeDemo from './components/Theme';
import { PAGE_INFO } from './pageInfo';
import { useIsMobile } from './tools';
import { ChartAllDemo, CHART_DEMO_PAGES } from './components/Chart';
const pageDescStyle: React.CSSProperties = {
    fontSize: 14,
    color: 'var(--animal-text-color)',
    marginBottom: 20,
};

// ============================================
// Page info & mapping
// ============================================

const PAGES: Record<string, React.FC> = {
    charts: ChartAllDemo,
    // 深链沿用同一合并页，定位到对应类型段落
    ...CHART_DEMO_PAGES,
    button: ButtonDemo,
    input: InputDemo,
    switch: SwitchDemo,
    card: CardDemo,
    collapse: CollapseDemo,
    cursor: CursorDemo,
    scrollbar: ScrollbarDemo,
    footer: FooterDemo,
    modal: ModalDemo,
    drawer: DrawerDemo,
    typewriter: TypewriterDemo,
    'divider-comp': DividerDemo,
    background: BackgroundDemo,
    icon: IconDemo,
    select: SelectDemo,
    'date-picker': DatePickerDemo,
    'time-picker': TimePickerDemo,
    calendar: CalendarDemo,
    tabs: TabsDemo,
    checkbox: CheckboxDemo,
    radio: RadioDemo,
    rate: RateDemo,
    tooltip: TooltipDemo,
    title: TitleDemo,
    codeblock: CodeBlockDemo,
    table: TableDemo,
    pagination: PaginationDemo,
    tag: TagDemo,
    notification: NotificationDemo,
    progress: ProgressDemo,
    loading: LoadingDemo,
    form: FormDemo,
    upload: UploadDemo,
    skeleton: SkeletonDemo,
    'no-data': NoDataDemo,
    backtop: BackTopDemo,
    image: ImageDemo,
    avatar: AvatarDemo,
    badge: BadgeDemo,
    countdown: CountdownDemo,
    countup: CountUpDemo,
    time: TimeDemo,
    carousel: CarouselDemo,
    'uptime-bar': UptimeBarDemo,
    skill: SkillDemo,
    theme: ThemeDemo,
};

// ============================================
// ComponentPage
// ============================================
const TITLE_COLORS: TitleColor[] = [
    'lime-green',
    'default',
    'app-pink',
    'purple',
    'app-blue',
    'app-yellow',
    'app-orange',
    'app-red',
    'yellow-green',
    'brown',
    'warm-peach-pink',
];

interface ComponentPageProps {
    activeKey: string;
    skillIntro?: boolean;
}

const ComponentPage: React.FC<ComponentPageProps> = ({ activeKey, skillIntro = false }) => {
    const Page = PAGES[activeKey];
    const info = PAGE_INFO[activeKey];
    const compactTitle = useIsMobile(481);

    // 根据 activeKey 固定映射一种颜色，切换页面时变色但同一页面不随机抖动
    const titleColor =
        TITLE_COLORS[Math.abs(activeKey.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % TITLE_COLORS.length];

    if (!Page || !info) return null;

    return (
        <>
            <Title
                size={compactTitle ? 'middle' : 'large'}
                color={titleColor}
                style={{ marginBottom: 30, marginLeft: compactTitle ? 12 : 18 }}
            >
                {info.title}
            </Title>
            <div style={{ ...pageDescStyle, minHeight: 40 }}>
                <Typewriter key={activeKey} trigger={activeKey} speed={30}>
                    {info.desc}
                </Typewriter>
            </div>
            {activeKey === 'skill' ? <SkillDemo intro={skillIntro} /> : <Page />}
        </>
    );
};

export default ComponentPage;
