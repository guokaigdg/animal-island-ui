// ============================================
// Notification 命令式 API + 内部 store + 容器
// 用法: Notification.success({ message: '...', description: '...' })
// 拆分原因:同时包含 JSX(容器渲染)与 TS(命令式 API),统一为 .tsx。
// ============================================

import React, { useCallback, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';
import { createRoot, type Root } from 'react-dom/client';
import { NotificationView } from './Notification';
import type { NotificationConfig, NotificationItem, NotificationPosition, NotificationType } from './types';
import styles from './notification.module.less';

const DEFAULT_DURATION = 4.5;

const POSITION_PLACEMENT: Record<NotificationPosition, 'top' | 'bottom'> = {
    top: 'top',
    topLeft: 'top',
    topRight: 'top',
    bottom: 'bottom',
    bottomLeft: 'bottom',
    bottomRight: 'bottom',
};

const POSITION_GROUPS: NotificationPosition[] = ['top', 'topLeft', 'topRight', 'bottom', 'bottomLeft', 'bottomRight'];

/**
 * 命令式 Notification，静态方法。
 *
 * - `Notification.open(config)` / `Notification.success(config)` / `.info(config)` / `.warning(config)` / `.error(config)`
 * - `config` 可以是字符串(仅 message)或完整对象
 * - `Notification.destroy()` 关闭全部,`Notification.destroy(key)` 关闭指定 key
 * - 默认位置: `top`(顶部居中)
 * - 默认 `duration: 4.5` 秒;传 `0` 关闭自动关闭
 * - 显式指定 `key` 后再次调用同 key 会更新现有通知而不是新增
 */
export interface NotificationStatic {
    (config: NotificationConfig | string): void;
    open: (config: NotificationConfig | string) => void;
    success: (config: NotificationConfig | string) => void;
    info: (config: NotificationConfig | string) => void;
    warning: (config: NotificationConfig | string) => void;
    error: (config: NotificationConfig | string) => void;
    destroy: (key?: string) => void;
}

let counter = 0;
const buildItem = (config: NotificationConfig | string, type: NotificationType): NotificationItem => {
    const normalized: NotificationConfig = typeof config === 'string' ? { message: config } : { ...config };
    const position: NotificationPosition = normalized.position ?? 'top';
    counter += 1;
    return {
        ...normalized,
        type,
        key: normalized.key ?? `animal-notification-${Date.now()}-${counter}`,
        position,
        placement: POSITION_PLACEMENT[position],
        duration: normalized.duration ?? DEFAULT_DURATION,
        createdAt: Date.now(),
    };
};

function createStore(ensureMounted?: () => void) {
    let storeItems: NotificationItem[] = [];
    const listeners = new Set<() => void>();
    const subscribe = (listener: () => void) => {
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    };
    const remove = (item: NotificationItem) => {
        // 同 key 的替换会先写入 store，旧视图的 effect 此时可能还来不及清理定时器。
        if (!storeItems.includes(item)) return;
        storeItems = storeItems.filter((entry) => entry !== item);
        listeners.forEach((listener) => listener());
        item.onClose?.();
    };
    const open = (config: NotificationConfig | string, type: NotificationType = 'info'): void => {
        if (typeof document === 'undefined') return;
        const item = buildItem(config, type);

        // 显式 key 时,先尝试更新现有通知(react: 若 key 已存在则替换,否则追加)
        if (item.key) {
            const idx = storeItems.findIndex((it) => it.key === item.key);
            if (idx !== -1) {
                const next = storeItems.slice();
                next[idx] = item;
                storeItems = next;
                listeners.forEach((l) => l());
                return;
            }
        }

        storeItems = [...storeItems, item];
        listeners.forEach((l) => l());
        ensureMounted?.();
    };

    const destroy = (key?: string): void => {
        let removed: NotificationItem[] = [];
        if (key) {
            removed = storeItems.filter((it) => it.key === key);
            const next = storeItems.filter((it) => it.key !== key);
            if (next.length === storeItems.length) return;
            storeItems = next;
        } else if (storeItems.length === 0) {
            return;
        } else {
            removed = storeItems.slice();
            storeItems = [];
        }
        listeners.forEach((l) => l());
        // 关闭契约对齐"用户点 × / duration 到期":无论哪种路径,onClose 都该同步触发。
        // 调用方常在 onClose 里设置 dismissed / abort 等闭包标志位(见 upload 进度场景),
        // 如果 destroy 路径不走 onClose,这些标志位就收不到信号,后续同 key open 仍会"复活"。
        removed.forEach((it) => it.onClose?.());
    };

    const notificationApi = ((config: NotificationConfig | string) => open(config, 'info')) as NotificationStatic;
    notificationApi.open = (config) => open(config, 'info');
    notificationApi.success = (config) => open(config, 'success');
    notificationApi.info = (config) => open(config, 'info');
    notificationApi.warning = (config) => open(config, 'warning');
    notificationApi.error = (config) => open(config, 'error');
    notificationApi.destroy = destroy;

    return { open, api: notificationApi, subscribe, getSnapshot: () => storeItems, remove };
}
type Store = ReturnType<typeof createStore>;
const NotificationEntry: React.FC<{ item: NotificationItem; store: Store }> = ({ item, store }) => {
    const handleRemove = useCallback(() => store.remove(item), [item, store]);
    return <NotificationView item={item} onRemove={handleRemove} />;
};

// 同一位置只能有一个 fixed 容器。各 holder 通过 Portal 直接插入通知，保留自己的上下文和 key 空间。
let host: HTMLDivElement | undefined;
const stacks = new Map<NotificationPosition, { node: HTMLDivElement; users: number }>();

const NotificationStack: React.FC<React.PropsWithChildren<{ position: NotificationPosition }>> = ({
    position,
    children,
}) => {
    const [container, setContainer] = useState<HTMLDivElement | null>(null);
    useIsomorphicLayoutEffect(() => {
        if (!host) {
            host = document.createElement('div');
            host.dataset.animalNotificationRoot = '';
            host.className = styles.notificationRoot;
            document.body.appendChild(host);
        }
        let stack = stacks.get(position);
        if (!stack) {
            const node = document.createElement('div');
            node.className = styles[`position-${position}`];
            node.dataset.position = position;
            host.appendChild(node);
            stack = { node, users: 0 };
            stacks.set(position, stack);
        }
        stack.users++;
        setContainer(stack.node);
        return () => {
            if (--stack.users > 0) return;
            stack.node.remove();
            stacks.delete(position);
            if (!stacks.size) {
                host?.remove();
                host = undefined;
            }
        };
    }, [position]);
    return container && createPortal(children, container);
};

const NotificationContainer: React.FC<{ store: Store }> = ({ store }) => {
    const list = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
    return (
        <>
            {POSITION_GROUPS.map((position) => {
                const groupItems = list.filter((it) => it.position === position);
                if (groupItems.length === 0) return null;
                return (
                    <NotificationStack key={position} position={position}>
                        {groupItems.map((it) => (
                            <NotificationEntry key={it.key} item={it} store={store} />
                        ))}
                    </NotificationStack>
                );
            })}
        </>
    );
};

let root: Root | null = null;
const shared = createStore(() => {
    if (root) return;
    root = createRoot(document.createDocumentFragment());
    root.render(<NotificationContainer store={shared} />);
});

function useNotification(): readonly [NotificationStatic, React.ReactElement] {
    const [store] = useState(() => createStore());
    return [store.api, <NotificationContainer store={store} />];
}

export const Notification = shared.api;
const notificationOpen = shared.open;
const notificationDestroy = shared.api.destroy;
// eslint-disable-next-line react-refresh/only-export-components
export { useNotification, notificationOpen, notificationDestroy };
export const NOTIFICATION_DEFAULT_DURATION = DEFAULT_DURATION;
