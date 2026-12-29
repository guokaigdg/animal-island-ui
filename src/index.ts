// 全局样式
import './styles/index.less';

// ============================================
// 基础 UI 组件
// ============================================
export { Button } from './components/Button';
export type { ButtonProps, ButtonType, ButtonSize } from './components/Button';

export { Input } from './components/Input';
export type { InputProps, InputSize } from './components/Input';

export { Switch } from './components/Switch';
export type { SwitchProps, SwitchSize } from './components/Switch';

export { Modal } from './components/Modal';
export type { ModalProps } from './components/Modal';

export { Drawer } from './components/Drawer';
export type { DrawerProps, DrawerPlacement } from './components/Drawer';

export { Card } from './components/Card';
export type { CardProps, CardType, CardColor } from './components/Card';

export { Footer } from './components/Footer';
export type { FooterProps } from './components/Footer';

export { Collapse } from './components/Collapse';
export type { CollapseProps } from './components/Collapse';

export { Cursor } from './components/Cursor';
export type { CursorProps, CursorType } from './components/Cursor';

export { Divider } from './components/Divider';
export type { DividerProps } from './components/Divider';

export { Background } from './components/Background';
export type { BackgroundProps, BackgroundType } from './components/Background';

export { Typewriter } from './components/Typewriter';
export type { TypewriterProps } from './components/Typewriter';

export { Scrollbar } from './components/Scrollbar';
export type { ScrollbarProps, ScrollbarDirection } from './components/Scrollbar';

export { Select } from './components/Select';
export type { SelectProps, SelectOption, SelectVariant } from './components/Select';

export { DatePicker } from './components/DatePicker';
export type { DatePickerProps, DatePickerSize, DatePickerStatus, DatePickerValue } from './components/DatePicker';

export { TimePicker } from './components/TimePicker';
export type { TimePickerProps, TimePickerSize, TimePickerStatus, TimePart } from './components/TimePicker';

export { Calendar } from './components/Calendar';
export type { CalendarProps, CalendarEvent, CalendarColor } from './components/Calendar';

export { Tabs } from './components/Tabs';
export type { TabsProps, TabItem } from './components/Tabs';

export { Checkbox } from './components/Checkbox';
export type { CheckboxProps, CheckboxOption, CheckboxSize } from './components/Checkbox';

export { Radio } from './components/Radio';
export type { RadioProps, RadioOption, RadioSize } from './components/Radio';

export { Rate } from './components/Rate';
export type { RateProps, RateSize } from './components/Rate';

export { Tooltip } from './components/Tooltip';
export type { TooltipProps, TooltipPlacement, TooltipTrigger, TooltipVariant } from './components/Tooltip';

export { Form, FormItem, useForm } from './components/Form';
export type {
    ColProps,
    FieldData,
    FormInstance,
    FormItemLayout,
    FormItemProps,
    FormLabelAlign,
    FormLayout,
    FormProps,
    FormSize,
    NamePath,
    RequiredMark,
    RuleObject,
    RuleRender,
    RuleType,
    Rules,
    ScrollOptions,
    ValidateError,
    ValidateInfo,
    ValidateStatus,
} from './components/Form';

export { Title } from './components/Title';
export type { TitleProps, TitleSize, TitleColor } from './components/Title';

export { Avatar, AvatarGroup } from './components/Avatar';
export type { AvatarProps, AvatarSize, AvatarShape, AvatarGroupProps } from './components/Avatar';

export { CodeBlock } from './components/CodeBlock';
export type { CodeBlockProps } from './components/CodeBlock';

export { Table } from './components/Table';
export type { TableProps, TableColumn } from './components/Table';

export { Pagination } from './components/Pagination';
export type { PaginationProps } from './components/Pagination';

export { Tag } from './components/Tag';
export type { TagProps, TagSize, TagVariant, TagColor } from './components/Tag';

export { Badge } from './components/Badge';
export type { BadgeProps, BadgeSize, BadgeColor } from './components/Badge';

export {
    Notification,
    useNotification,
    notificationOpen,
    notificationDestroy,
    NOTIFICATION_DEFAULT_DURATION,
} from './components/Notification';
export type {
    NotificationStatic,
    NotificationConfig,
    NotificationType,
    NotificationPosition,
    NotificationPlacement,
    NotificationItem,
} from './components/Notification';

export { Progress } from './components/Progress';
export type { ProgressProps, ProgressSize, ProgressTone } from './components/Progress';

export { Loading } from './components/Loading';
export type { LoadingProps, LoadingType } from './components/Loading';

// ============================================
// 新增组件
// ============================================
export { Skeleton, SkeletonButton, SkeletonInput, SkeletonAvatar } from './components/Skeleton';
export type {
    SkeletonProps,
    SkeletonVariant,
    SkeletonButtonProps,
    SkeletonInputProps,
    SkeletonAvatarProps,
} from './components/Skeleton';

export { BackTop } from './components/BackTop';
export type { BackTopProps } from './components/BackTop';

export { Image } from './components/Image';
export type { ImageProps, ImageColor } from './components/Image';

export { Countdown } from './components/Countdown';
export type {
    CountdownProps,
    CountdownSize,
    CountdownVariant,
    CountdownReminderRule,
    CountdownShakeOptions,
} from './components/Countdown';

export { CountUp } from './components/CountUp';
export type {
    CountUpProps,
    CountUpSize,
    CountUpVariant,
    CountUpEasing,
    CountUpEasingName,
    CountUpEasingFunction,
    CountUpRenderState,
    CountUpCelebrateOptions,
    CountUpCompleteResult,
} from './components/CountUp';

export { Time } from './components/Time';
export type { TimeProps, TimeLocale, TimeVariant } from './components/Time';

export { Carousel } from './components/Carousel';
export type { CarouselProps } from './components/Carousel';

export { Upload } from './components/Upload';
export type {
    UploadProps,
    UploadProgressConfig,
    UploadProgressType,
    UploadFile,
    UploadFileStatus,
    UploadListType,
    UploadCustomRequestOptions,
    UploadChangeParam,
    UploadShowUploadList,
    UploadOnChange,
} from './components/Upload';

export { Chart } from './components/Chart';
export type {
    ChartProps,
    ChartType,
    ChartSeries,
    ChartDatum,
    ChartPoint,
    ChartCandle,
    ChartCandleFeature,
    ChartCandleFeatures,
    ChartArcbarAnimationOptions,
    ChartGaugeNeedleAnimationOptions,
    ChartMapRegion,
    ChartDataEvent,
    ChartTooltipOptions,
    ChartTooltipContext,
    ChartTooltipItem,
} from './components/Chart';

export { NoData } from './components/NoData';
export type { NoDataProps, NoDataSize, NoDataVariant } from './components/NoData';

export { UptimeBar } from './components/UptimeBar';
export type { UptimeBarProps, UptimeBarItem, UptimeBarStatus, UptimeBarSize } from './components/UptimeBar';

export { ThemeProvider } from './theme/ThemeProvider';
export type { ThemeProviderProps } from './theme/ThemeProvider';
export { ThemeScript } from './theme/ThemeScript';
export type { ThemeScriptProps } from './theme/ThemeScript';
export { useTheme } from './theme/context';
export type { ThemeMode, ResolvedTheme, ThemeContextValue, ThemeTokens } from './theme/context';
export type { ThemeToken } from './theme/tokens';
