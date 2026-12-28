import React from 'react';
import type { ThemeMode } from './context';

export interface ThemeScriptProps {
    /** 与全局 ThemeProvider 的初始模式一致 */
    defaultTheme?: ThemeMode;
    /** 与全局 ThemeProvider 的存储键一致 */
    storageKey?: string;
    /** 内容安全策略的脚本 nonce */
    nonce?: string;
}

export const ThemeScript: React.FC<ThemeScriptProps> = ({ defaultTheme = 'light', storageKey, nonce }) => {
    // script 是 HTML 原始文本元素，不能让存储键中的闭合标签提前终止脚本。
    const args = JSON.stringify([defaultTheme, storageKey]).replace(/</g, '\\u003c');
    const code = `(function(mode,key){try{var saved=key&&localStorage.getItem(key);if(saved==="dark"||saved==="light"||saved==="system")mode=saved}catch(e){}document.documentElement.setAttribute("data-animal-theme",mode)}).apply(null,${args});`;
    return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: code }} />;
};
ThemeScript.displayName = 'ThemeScript';
