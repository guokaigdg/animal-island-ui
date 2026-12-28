// @vitest-environment node
import React from 'react';
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ThemeProvider } from './ThemeProvider';
import { useTheme } from './context';

it('服务端没有 window 时输出确定的作用域，由 CSS 媒体查询决定系统外观', () => {
    const Mode = () => <span>{useTheme().resolvedTheme}</span>;
    const markup = renderToString(
        <ThemeProvider defaultTheme="system" storageKey="mode">
            <Mode />
        </ThemeProvider>
    );
    expect(markup).toContain('data-animal-theme="system"');
    expect(markup).toContain('<span>light</span>');
});
