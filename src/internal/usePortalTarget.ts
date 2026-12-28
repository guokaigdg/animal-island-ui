import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const clientTarget = () => document.body;
const serverTarget = () => null;

// 水合的首次渲染必须与服务端一样不创建 Portal。纯客户端挂载则可直接使用 body。
export function usePortalTarget() {
    return useSyncExternalStore<HTMLElement | null>(subscribe, clientTarget, serverTarget);
}
