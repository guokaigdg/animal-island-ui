import assert from 'node:assert/strict';
import { mkdirSync, existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
    args: ['--disable-gpu', '--disable-partial-raster'],
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
});
const base = 'http://demo.test/animal-island-ui/';
const errors = [];
const snapshots = process.env.THEME_SCREENSHOTS;
if (snapshots) mkdirSync(snapshots, { recursive: true });

async function demo(dir) {
    const root = resolve(dir);
    assert.ok(existsSync(resolve(root, 'index.html')), 'Missing demo build in ' + root);
    const page = await browser.newPage({
        viewport: { width: 1200, height: 880 },
        colorScheme: 'dark',
        locale: 'zh-CN',
    });
    page.setDefaultTimeout(5500);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/*', (route) => {
        const url = route.request().url();
        if (!url.startsWith(base)) return route.abort();
        const path = resolve(root, new URL(url).pathname.slice('/animal-island-ui/'.length) || 'index.html');
        return path.startsWith(root + sep) && existsSync(path)
            ? route.fulfill({ path })
            : route.fulfill({ status: 404 });
    });
    await page.addInitScript(() => {
        document.addEventListener('readystatechange', () => {
            if (document.readyState === 'interactive')
                window.themeBeforeModules = document.documentElement.dataset.animalTheme;
        });
        document.addEventListener('DOMContentLoaded', () => {
            const css = document.createElement('style');
            css.textContent =
                '*, *::before, *::after { transition: none !important; animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; }';
            document.head.appendChild(css);
        });
        let seed = 1;
        Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    });
    // React 19 的 Suspense 可能延迟显示懒加载页面，提前暂停时钟会让首屏一直停在加载状态。
    await page.clock.install({ time: new Date('2026-06-10T07:59:00Z') });
    await page.goto(base + '#/button');
    await page.getByRole('button', { name: 'Primary', exact: true }).first().waitFor();
    await page.clock.pauseAt(new Date('2026-06-10T08:00:01.100Z'));
    await page.evaluate(() => document.fonts.ready);
    return page;
}

async function capture(page, key, name) {
    await page.goto(base + '#/' + key);
    await page.waitForFunction((k) => location.hash === '#/' + k, key);
    // 页头逐字显示，首个路由挂载时间会影响未播完时的截图。
    await page.clock.runFor(4200);
    // BackTop 的原生平滑滚动不受 JavaScript 时钟控制，会延续到下一个路由。
    await page
        .locator('main')
        .evaluate(
            (el, bottom) => el.scrollTo({ top: bottom ? el.scrollHeight : 0, behavior: 'instant' }),
            key === 'backtop'
        );
    await page.clock.runFor(32);
    if (key === 'backtop') await page.getByRole('button', { name: '返回顶部', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    return page.screenshot({
        path: snapshots ? resolve(snapshots, name + '-' + key + '.png') : undefined,
        animations: 'disabled',
        style: name === 'dark' ? '' : '.demo-theme-switch, nav [data-demo-page="theme"] { display:none !important; }',
    });
}

function paint(page) {
    return page.evaluate(() => {
        const props = [
            'width',
            'height',
            'color',
            'backgroundColor',
            'borderColor',
            'boxShadow',
            'textShadow',
            'fill',
            'stroke',
            'filter',
            'opacity',
        ];
        return Array.from(document.querySelectorAll('main [class^="animal-"]'), (el) => {
            const style = getComputedStyle(el);
            return [el.tagName, ...props.map((p) => style[p])].join('|');
        });
    });
}

async function compare(page, old, before, after, key) {
    const [original, current] = await Promise.all([paint(old), paint(page)]);
    const diff = current.findIndex((v, i) => v !== original[i]);
    if (diff !== -1 || original.length !== current.length)
        errors.push(`Computed style: ${key} ${diff} ${original[diff]} → ${current[diff]}`);
    if (before.equals(after)) return;
    const result = await page.evaluate(
        async (images) => {
            async function pixels(data) {
                const img = new Image();
                img.src = 'data:image/png;base64,' + data;
                await img.decode();
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                return ctx.getImageData(0, 0, img.width, img.height).data;
            }
            const [a, b] = await Promise.all(images.map(pixels));
            let changed = 0,
                max = 0;
            for (let i = 0; i < a.length; i += 4) {
                const delta = Math.max(
                    Math.abs(a[i] - b[i]),
                    Math.abs(a[i + 1] - b[i + 1]),
                    Math.abs(a[i + 2] - b[i + 2])
                );
                if (delta) changed++;
                max = Math.max(max, delta);
            }
            return { changed, max };
        },
        [before.toString('base64'), after.toString('base64')]
    );
    // Chromium 对圆角边缘分块光栅化时，抗锯齿像素可能相差一个通道值。
    if (result.max > 1 || result.changed > 50) errors.push('light regression: ' + key + ' ' + JSON.stringify(result));
}

async function verifyLight(page, baseline = false) {
    const result = {};
    for (const key of ['time-picker', 'date-picker']) {
        await page.goto(base + '#/' + key);
        await page
            .locator('main [class^="animal-title-"]')
            .filter({ hasText: key === 'time-picker' ? 'TimePicker' : 'DatePicker' })
            .first()
            .waitFor();
        const trigger = page.getByRole('combobox').first();
        await trigger.evaluate((el) => {
            el.parentElement.tabIndex = -1;
            el.parentElement.focus();
            el.parentElement.removeAttribute('tabindex');
        });
        await page.keyboard.press('Tab');
        result[key] = await trigger.evaluate((el) => {
            const css = getComputedStyle(el);
            return [
                el.matches(':focus-visible'),
                css.outlineStyle,
                css.outlineWidth,
                css.outlineColor,
                css.outlineOffset,
            ];
        });
        const [visible, style, width, color] = result[key];
        assert.ok(visible && style !== 'none' && parseFloat(width) > 0 && color !== 'rgba(0, 0, 0, 0)', key);
        const host = await page.addStyleTag({
            content: ':focus-visible { outline: 4px solid #d34c72; outline-offset: 3px; }',
        });
        const outline = await trigger.evaluate((el) => {
            const css = getComputedStyle(el);
            return [css.outlineColor, css.outlineWidth, css.outlineOffset];
        });
        assert.deepEqual(outline, ['rgb(211, 76, 114)', '4px', '3px'], key);
        await host.evaluate((el) => el.remove());
    }
    // 旧版的日期选中色和进度条填充色是固定值，应用已有的变量覆盖不能改变它们。
    const overrides = await page.addStyleTag({
        content:
            ':root { --animal-primary-color:#af3366; --animal-primary-color-hover:#c372b0; --animal-bg-color:#eceeff; }',
    });
    await page.getByRole('combobox').nth(1).click();
    result.selected = await page
        .locator('[class*="dayCellSelected"]')
        .first()
        .evaluate((el) => getComputedStyle(el).backgroundColor);
    await page.keyboard.press('Escape');
    await page.goto(base + '#/progress');
    result.gradient = await page
        .locator('main [class^="animal-fill-"]')
        .first()
        .evaluate((el) => getComputedStyle(el).backgroundImage);
    await overrides.evaluate((el) => el.remove());
    await page.goto(base + '#/button');
    await page.setViewportSize({ width: 900, height: 880 });
    await page.getByRole('button', { name: 'Primary', exact: true }).first().waitFor();
    if (!baseline) await page.locator('aside .demo-theme-switch').waitFor();
    result.titleTop = await page
        .locator('main [class^="animal-ribbon-"]')
        .first()
        .evaluate((el) => el.getBoundingClientRect().top);
    await page.setViewportSize({ width: 1200, height: 880 });
    if (!baseline) await page.locator('main .demo-theme-switch').waitFor();
    return result;
}

async function verifyDarkInk(page) {
    const check = async (locator, token) => {
        const [actual, expected] = await locator.first().evaluate((el, name) => {
            const probe = document.createElement('span');
            probe.style.color = `var(--animal-${name})`;
            document.body.appendChild(probe);
            const color = getComputedStyle(probe).color;
            probe.remove();
            return [getComputedStyle(el).color, color];
        }, token);
        assert.equal(actual, expected, token);
    };
    await page.goto(base + '#/date-picker');
    await page.getByRole('combobox').first().click();
    await check(page.locator('[class*="dayCellOutside"]:enabled'), 'picker-outside');
    await page.keyboard.press('Escape');
    await page.goto(base + '#/calendar');
    await check(page.locator('[class*="cellOutside"] [class^="animal-dayNumber-"]'), 'picker-outside');
    for (const chart of ['map', 'funnel']) {
        await page.goto(base + '#/chart-' + chart);
        const label = page.locator('main .chart-overlay-label').first();
        const halo = await label.evaluate((el) => {
            const css = getComputedStyle(el);
            return css.paintOrder.startsWith('stroke') && css.stroke !== 'none' && parseFloat(css.strokeWidth) > 0;
        });
        assert.ok(halo, chart);
    }
    await page.goto(base + '#/tabs');
    await check(page.locator('[role="tab"][aria-selected="true"] [class*="tabIcon"]'), 'tab-marker');
    await page.goto(base + '#/time');
    await check(page.locator('[role="timer"] [class^="animal-dot-"]'), 'time-separator');
    await page.goto(base + '#/skill');
    await page.getByText('工作原理与目录结构', { exact: true }).click();
    await check(page.locator('main pre span').filter({ hasText: /^#/ }), 'code-comment');
}

async function verifyContrast(page) {
    const pairs = await page.evaluate(() => {
        const scope = document.documentElement;
        const probe = document.createElement('div');
        document.body.appendChild(probe);
        function channels(role) {
            if (!getComputedStyle(scope).getPropertyValue('--animal-' + role)) throw new Error(role);
            probe.style.color = 'var(--animal-' + role + ')';
            return getComputedStyle(probe)
                .color.match(/[\d.]+/g)
                .map(Number);
        }
        function luminance(role, surface) {
            const [red, green, blue, alpha = 1] = channels(role);
            const base = surface && channels(surface);
            if (alpha < 1 && !base) throw new Error('Missing background under ' + role);
            const rgb = [red, green, blue].map((c, i) => (c * alpha + (base?.[i] ?? 0) * (1 - alpha)) / 255);
            const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
            return r * 0.2126 + g * 0.7152 + b * 0.0722;
        }
        const results = {};
        function check(fg, bg, surface) {
            const a = luminance(fg),
                b = luminance(bg, surface);
            results[fg + '/' + bg] = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        }
        for (const surface of ['bg-page', 'bg-surface', 'bg-color', 'bg-paper', 'bg-elevated']) {
            for (const fg of [
                'text-color',
                'text-body',
                'text-color-secondary',
                'text-label',
                'text-placeholder',
                'primary-color',
                'error-color',
            ])
                check(fg, surface);
        }
        for (const tone of [
            'pink',
            'purple',
            'blue',
            'yellow',
            'orange',
            'teal',
            'green',
            'red',
            'lime',
            'lemon',
            'brown',
            'peach',
        ]) {
            check('text-on-solid', 'solid-' + tone);
            check('tag-ink-' + tone, 'tag-bg-' + tone);
        }
        for (const bg of ['primary-color', 'error-color', 'bg-highlight', 'bg-highlight-active'])
            check('text-on-accent', bg);
        check('text-color', 'button-face');
        check('button-danger-loading-text', 'action-fill');
        check('text-on-accent', 'action-fill');
        check('text-color', 'chart-label-halo');
        check('indicator', 'carousel-dot', 'text-on-solid');
        check('primary-color', 'carousel-dot', 'text-on-solid');
        check('status-success-active', 'notification-success-border');
        check('notification-info-icon', 'notification-info-border');
        check('notification-warning-icon', 'notification-warning-border');
        check('status-error-active', 'notification-error-border');
        check('text-body', 'bg-menu');
        check('text-body', 'menu-marker', 'bg-menu');
        check('text-on-switch', 'switch-checked');
        check('text-on-switch', 'switch-checked-hover');
        check('switch-off-label', 'switch-off');
        check('text-file-size', 'bg-elevated');
        check('text-file-size', 'primary-color-bg');
        check('input-hint', 'bg-elevated');
        check('text-on-accent', 'progress-base');
        check('text-on-accent', 'progress-brown');
        check('text-on-accent', 'error-color-active');
        check('text-body', 'bg-menu-hover');
        check('code-comment', 'code-panel');
        check('picker-outside', 'bg-elevated');
        check('tab-marker', 'tab-active');
        check('time-separator', 'primary-color-bg');
        check('text-on-solid', 'action-filled');
        check('text-on-solid', 'action-muted');
        for (const surface of ['bg-elevated', 'bg-control']) check('control-outline', surface);
        check('switch-knob-checked', 'switch-checked');
        check('switch-knob-checked', 'switch-checked-hover');
        check('switch-knob', 'switch-off');
        check('switch-spinner', 'switch-knob');
        check('switch-spinner-checked', 'switch-knob-checked');
        for (const border of [
            'border-control',
            'switch-track',
            'switch-checked-border',
            'switch-checked-border-hover',
        ]) {
            check(border, 'bg-surface');
            check(border, 'bg-elevated');
        }
        for (const surface of ['bg-surface', 'bg-elevated', 'primary-color-bg', 'button-face'])
            check('icon-color', surface);
        for (const surface of ['action-fill', 'error-color', 'bg-highlight']) check('icon-on-accent', surface);
        probe.remove();
        return results;
    });
    for (const [pair, ratio] of Object.entries(pairs)) {
        const graphic =
            /^(control-outline|border-control|switch-(?!off-label)|icon-)|\/(carousel-dot|notification-.*-border)$/.test(
                pair
            );
        const minimum = graphic ? 3 : 4.5;
        if (ratio < minimum) errors.push(pair + ' ' + ratio.toFixed(3));
    }
    console.log(Object.keys(pairs).length + ' dark color pairs checked');
}

async function verifySkill(page) {
    await page.goto(base + '#/skill');
    await page.getByText('设计令牌', { exact: true }).click();
    // 色块会直接跟随 CSS 变量变化，旁边的文本也必须随系统主题更新。
    for (const colorScheme of ['dark', 'light']) {
        await page.emulateMedia({ colorScheme });
        await page.waitForFunction((scheme) => {
            const root = getComputedStyle(document.documentElement);
            const labels = document.querySelectorAll('main details[open] code + span');
            return (
                root.colorScheme === scheme &&
                labels.length > 0 &&
                [...labels].every(
                    (label) =>
                        label.textContent === root.getPropertyValue(label.previousElementSibling.textContent).trim()
                )
            );
        }, colorScheme);
    }

    await page.getByText('组件参考', { exact: true }).click();
    await page.getByRole('link', { name: 'UptimeBar', exact: true }).click();
    await page.waitForURL(base + '#/uptime-bar');
    const history = page.getByRole('group', { name: '核心 API 90 天运行状态' });
    await history.getByRole('button').first().focus();
    const tip = history.getByRole('tooltip');
    assert.equal(
        await tip.locator('[class*="tooltipDesc"]').evaluate((el) => getComputedStyle(el).color),
        await tip.evaluate((el) => getComputedStyle(el).color),
        '亮色气泡说明应使用正文颜色'
    );
}

async function verifyThemeGuide(page) {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.getByRole('button', { name: '打开菜单' }).click();
    await page.getByText('Theme 明暗模式', { exact: true }).click();
    await page.waitForURL(base + '#/theme');

    const light = page.getByRole('group', { name: '亮色模式' });
    const dark = page.getByRole('group', { name: '暗色模式' });
    const picker = page.getByRole('group', { name: '预览主题' });
    const scheme = (locator) => locator.evaluate((el) => getComputedStyle(el).colorScheme);
    assert.equal(await scheme(light), 'light');
    assert.equal(await scheme(dark), 'dark');
    await light.getByText('摘水果').click();
    assert.ok(await dark.getByRole('checkbox', { name: '摘水果' }).isChecked());
    assert.equal(await dark.getByRole('progressbar').getAttribute('aria-valuenow'), '100');
    assert.ok(
        await page.locator('main, main pre').evaluateAll((els) => els.every((el) => el.scrollWidth <= el.clientWidth)),
        '320px 明暗模式示例和代码不应横向溢出'
    );
    for (const block of await page.locator('main pre').all()) {
        const firstLine = await block.locator('span').first().boundingBox();
        const copy = await block.locator('+ button').boundingBox();
        assert.ok(firstLine.y >= copy.y + copy.height, '窄屏下复制按钮不应遮挡代码首行');
    }

    await picker.getByRole('button', { name: '亮色' }).click();
    assert.equal(await scheme(picker), 'light');
    assert.match(await page.locator('main pre').first().textContent(), /theme="light"/);
    assert.equal(await scheme(page.locator('html')), 'dark');
    assert.equal(await page.evaluate(() => localStorage.getItem('animal-island-ui:theme')), 'dark');
    await page.setViewportSize({ width: 1200, height: 880 });
    await picker.getByRole('button', { name: '暗色' }).click();
    assert.equal(await scheme(picker), 'dark');
    await picker.getByRole('button', { name: '跟随系统' }).click();
    await page.emulateMedia({ colorScheme: 'light' });
    await page.locator('main strong', { hasText: '亮色模式' }).waitFor();
    assert.equal(await scheme(picker), 'light');
    assert.equal(await scheme(dark), 'dark');
}

async function verifyMobileTitles(page) {
    await page.setViewportSize({ width: 416, height: 844 });
    const main = page.locator('main');
    for (const [key, title] of [
        ['time-picker', 'TimePicker 时间选择'],
        ['date-picker', 'DatePicker 日期选择'],
        ['codeblock', 'CodeBlock 代码高亮'],
    ]) {
        await page.goto(base + '#/' + key);
        await main.getByText(title, { exact: true }).first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.ok(await main.evaluate((el) => el.scrollWidth <= el.clientWidth), `416px ${title} 标题溢出`);
    }
}

async function verifyNarrowExamples(page) {
    const main = page.locator('main');
    const checkWidth = async (key, title) => {
        await page.goto(base + '#/' + key);
        await main.getByText(title, { exact: true }).first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        for (const width of [390, 320]) {
            await page.setViewportSize({ width, height: 844 });
            assert.ok(
                await page
                    .locator('main, .demo-section')
                    .evaluateAll((els) => els.every((el) => el.scrollWidth <= el.clientWidth)),
                `${width}px ${key} 正文溢出`
            );
        }
        assert.ok(
            await main
                .locator('.demo-api-frame')
                .evaluateAll((frames) =>
                    frames.every(
                        (frame) =>
                            frame.scrollWidth <= frame.clientWidth || getComputedStyle(frame).overflowX === 'auto'
                    )
                ),
            `${key} API 表格应能横向滚动`
        );
    };

    await checkWidth('select', 'Select 选择器');
    const flowers = main.getByRole('combobox').filter({ hasText: '请选择花朵' });
    const fruit = main.getByRole('combobox').filter({ hasText: '请选择水果' });
    assert.ok((await fruit.boundingBox()).y > (await flowers.boundingBox()).y, '窄屏下两个占位示例应换行');

    await checkWidth('date-picker', 'DatePicker 日期选择');
    const range = main.getByRole('combobox').last();
    await range.click();
    await page.getByRole('dialog', { name: '选择日期范围' }).waitFor();
    await page.keyboard.press('Escape');
    await range.getByRole('button', { name: '清除日期' }).click();
    assert.equal(await range.getByRole('button').count(), 0);

    await checkWidth('notification', 'Notification 通知');
    await main.getByRole('button', { name: 'success 字符串' }).click();
    const notice = page.getByRole('status').filter({ hasText: '保存成功' });
    await notice.getByRole('button', { name: 'close' }).click();

    await checkWidth('pagination', 'Pagination 分页');
    const jump = main.getByRole('textbox', { name: '跳转到指定页' });
    await jump.fill('50');
    await jump.press('Enter');
    await main.locator('[aria-current="page"]').filter({ hasText: /^50$/ }).waitFor();
    await main.getByRole('button', { name: /每页 5 条/ }).click();
    await page.getByRole('option', { name: '10 条/页' }).click();
    assert.equal(await main.locator('table').first().locator('tbody tr').count(), 10);
    assert.ok(
        await main.locator('nav').evaluateAll((navs) =>
            navs.every((nav) => {
                const bounds = nav.getBoundingClientRect();
                return [...nav.children].every((item) => {
                    const rect = item.getBoundingClientRect();
                    return rect.left >= bounds.left && rect.right <= bounds.right + 1;
                });
            })
        ),
        '页码、跳转框和条数菜单应完整显示'
    );
}

async function verifyUptimeBar(page) {
    await page.goto(base + '#/uptime-bar');
    const history = page.getByRole('group', { name: '核心 API 90 天运行状态' });
    const bars = history.getByRole('button');
    const last = bars.last();
    await last.focus();
    assert.equal(await bars.count(), 90);
    assert.ok(await last.evaluate((el) => el.getBoundingClientRect().height > el.offsetHeight), '入场结束后聚焦应放大');

    const main = page.locator('main');
    for (const width of [390, 375, 360, 320]) {
        await page.setViewportSize({ width, height: 844 });
        await page.waitForFunction(
            (group) => {
                const tip = group.querySelector('[role="tooltip"]');
                return tip && Math.abs(tip.getBoundingClientRect().right - group.getBoundingClientRect().right) < 1;
            },
            await history.elementHandle()
        );
        assert.ok(await main.evaluate((el) => el.scrollWidth <= el.clientWidth), `${width}px 状态条示例页横向溢出`);
        assert.ok(
            await history.evaluate((group) => {
                if (group.scrollWidth > group.clientWidth) return false;
                const track = group.getBoundingClientRect();
                return Array.from(group.querySelectorAll('button')).every((bar) => {
                    const box = bar.getBoundingClientRect();
                    return box.width > 0 && box.left >= track.left && box.right <= track.right + 0.5;
                });
            }),
            `${width}px 屏幕应在轨道内显示全部时间片`
        );
    }

    const tip = history.getByRole('tooltip');
    for (const scale of [0.8, 1.25]) {
        await history.evaluate((el, value) => (el.style.transform = `scale(${value})`), scale);
        await bars.first().focus();
        await last.focus();
        const track = await history.boundingBox();
        const box = await tip.boundingBox();
        assert.ok(Math.abs(box.x + box.width - track.x - track.width) < 1, `缩放 ${scale} 后气泡应对齐轨道右侧`);
    }
    await history.evaluate((el) => el.style.removeProperty('transform'));

    // 上方空间能放下气泡，但其中一部分被固定顶栏遮住。
    await history.evaluate((el) => {
        const top = el.querySelector('[role="tooltip"]').offsetHeight + 24;
        el.closest('main').scrollTop += el.getBoundingClientRect().top - top;
    });
    await history.locator('[role="tooltip"][data-placement="bottom"]').waitFor();
    const bar = await last.boundingBox();
    assert.ok((await tip.boundingBox()).y >= bar.y + bar.height);

    // 保持轨道位置不变，分别由根页面和滚动容器为顶栏留出空间。
    for (const [css, placement] of [
        ['main { scroll-padding-top: 0 !important; }', 'top'],
        ['html { scroll-padding-top: 52px; } main { scroll-padding-top: 0 !important; }', 'bottom'],
        ['main { scroll-padding-top: 10% !important; }', 'bottom'],
        ['main { scroll-padding-top: calc(1% + 8px) !important; }', 'bottom'],
        ['html { scroll-padding-top: calc(10% - 80px); } main { scroll-padding-top: 0 !important; }', 'top'],
    ]) {
        const style = await page.addStyleTag({ content: css });
        await last.press('Escape');
        await last.press('End');
        assert.equal(await tip.getAttribute('data-placement'), placement, css);
        await style.evaluate((el) => el.remove());
    }
    await main.evaluate((el) => (el.scrollTop = 0));
    await history.locator('[role="tooltip"][data-placement="top"]').waitFor();

    // 底部对齐的容器从上边缘收缩，轨道的位置和尺寸均不变。
    await last.press('Escape');
    const card = history.locator('..');
    await card.evaluate((el) => {
        el.style.cssText = `
            position: fixed; bottom: 64px; left: 10px; width: 300px; height: 400px;
            display: flex; flex-direction: column; justify-content: flex-end;
            overflow: hidden; box-sizing: border-box; padding: 0 0 128px;
        `;
    });
    await last.press('End');
    await history.locator('[role="tooltip"][data-placement="top"]').waitFor();
    const before = await last.boundingBox();
    await card.evaluate((el) => (el.style.height = '220px'));
    await history.locator('[role="tooltip"][data-placement="bottom"]').waitFor();
    assert.deepEqual(await last.boundingBox(), before);
    await card.evaluate((el) => (el.style.height = '400px'));
    await history.locator('[role="tooltip"][data-placement="top"]').waitFor();
    await card.evaluate((el) => el.removeAttribute('style'));

    for (const [node, time, summary] of [
        ['法兰克福 GIA-03', '21:00', '探针离线 · 暂无数据'],
        ['东京 CN2-02', '18:30', '节点计划维护中'],
        ['香港 BGP-01', '14:30', '延迟 168ms，丢包 2%'],
    ]) {
        const probe = page.getByRole('group', { name: `${node} 24 小时探针状态` });
        await probe.getByRole('button', { name: new RegExp('^' + time) }).press('Enter');
        assert.equal(await page.getByText(/^已选中/).innerText(), `已选中 ${node} ${time}：${summary}`);
    }
}

async function verifyMobileHomeFooter(page) {
    await page.goto(base + '#/');
    const footer = page.getByRole('contentinfo');
    await footer.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const visible = await footer.evaluate((el) => {
        const scroller = el.parentElement;
        const layout = scroller.parentElement;
        // 桌面 Chromium 中 vh 和 dvh 相同，缩短外层模拟手机浏览器工具栏展开。
        layout.style.height = 'calc(100dvh - 96px)';
        scroller.scrollTop = scroller.scrollHeight;
        const box = el.getBoundingClientRect();
        const viewport = layout.getBoundingClientRect();
        return box.top >= viewport.top && box.bottom <= viewport.bottom + 1;
    });
    assert.ok(visible, '移动端首页滚动到底后页脚应完整可见');
}

async function verifySwitch(page) {
    await page.goto(base + '#/switch');
    const toggle = page.getByRole('switch', { name: '消息提醒' });
    const appearance = (button) =>
        button.evaluate((el) => ({
            track: getComputedStyle(el).backgroundColor,
            knob: getComputedStyle(el.firstElementChild).backgroundColor,
            label: getComputedStyle(el.lastElementChild).color,
        }));
    await toggle.focus();
    const on = await appearance(toggle);
    assert.equal(await toggle.innerText(), '开');
    await page.keyboard.press('Space');
    assert.equal(await toggle.getAttribute('aria-checked'), 'false');
    assert.equal(await toggle.innerText(), '关');
    assert.equal(await toggle.evaluate((el) => el.matches(':focus-visible')), true);
    const off = await appearance(toggle);
    assert.notEqual(on.track, off.track);
    assert.equal(on.knob, off.knob);
    assert.equal(on.label, off.label);
    await page.keyboard.press('Enter');
    assert.deepEqual(await appearance(toggle), on);
    const loading = page.getByRole('switch', { name: '加载示例' });
    assert.equal(await loading.getAttribute('aria-busy'), 'true');
    await loading.press('Space');
    assert.equal(await loading.getAttribute('aria-checked'), 'true');
}

async function verifyIcons(page) {
    const stroke = (locator) => locator.evaluate((el) => getComputedStyle(el).stroke);
    const ink = 'rgb(42, 42, 42)';
    const dark = 'rgb(216, 197, 170)';
    await page.goto(base + '#/avatar');
    const avatar = page.locator('main [class^="animal-avatar-"] svg').first();
    const path = avatar.locator('[stroke="#2A2A2A"]').first();
    assert.equal(await stroke(avatar), dark);
    assert.equal(await stroke(path), dark);
    await page.emulateMedia({ colorScheme: 'light' });
    assert.equal(await stroke(avatar), ink);
    assert.equal(await stroke(path), ink);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(base + '#/icon');
    const tiles = page.locator('.demo-icon-tile');
    await tiles.first().waitFor();
    await tiles.last().scrollIntoViewIfNeeded();
    assert.equal(await stroke(tiles.last().locator('svg')), dark);
    await tiles.first().scrollIntoViewIfNeeded();
    const strokes = await page.evaluate(() => {
        const nodes = document.querySelectorAll(
            '.demo-icon-tile svg, .demo-icon-tile svg :is([stroke="#2A2A2A"], [stroke="var(--animal-icon-color)"])'
        );
        return [...new Set([...nodes].map((el) => getComputedStyle(el).stroke))];
    });
    assert.deepEqual(strokes, [dark]);
    assert.equal(await stroke(page.locator('main svg[stroke="#e05260"]').first()), 'rgb(224, 82, 96)');
    console.log((await tiles.count()) + ' themed icons checked');
}

try {
    const page = await demo('demo-dist');
    const old = process.env.THEME_BASELINE ? await demo(process.env.THEME_BASELINE) : null;
    const keys = [
        'button',
        'input',
        'select',
        'switch',
        'card',
        'tag',
        'table',
        'title',
        'pagination',
        'date-picker',
        'time-picker',
        'checkbox',
        'radio',
        'form',
        'notification',
        'modal',
        'drawer',
        'chart-column',
        'tooltip',
        'codeblock',
        'calendar',
        'collapse',
        'badge',
        'background',
        'upload',
        'avatar',
        'progress',
        'divider-comp',
        'icon',
        'tabs',
        'countdown',
        'countup',
        'time',
        'rate',
        'carousel',
        'image',
        'skeleton',
        'footer',
        'no-data',
        'cursor',
        'typewriter',
        'backtop',
        'scrollbar',
        'loading',
    ];
    const picker = (label) => page.getByRole('button', { name: label, exact: true });
    const scheme = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    assert.equal(await scheme(), 'light');
    const primary = page.getByRole('button', { name: 'Primary', exact: true }).first();
    assert.equal(await primary.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(248, 248, 240)');
    assert.equal(
        await page.evaluate(() =>
            getComputedStyle(document.documentElement).getPropertyValue('--animal-text-footer').trim()
        ),
        '#807d75'
    );
    const surface = () => page.locator('main').evaluate((el) => getComputedStyle(el.parentElement).backgroundImage);
    const lightSurface = await surface();
    if (old || snapshots) {
        for (const key of keys) {
            const current = await capture(page, key, 'light');
            if (old) await compare(page, old, await capture(old, key, 'original'), current, key);
        }
    }
    await page.clock.resume();
    const light = await verifyLight(page);
    if (old) {
        await old.clock.resume();
        assert.deepEqual(light, await verifyLight(old, true));
        await old.close();
    }
    await page.goto(base + '#/button');
    await picker('暗色').click();
    assert.equal(await primary.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(82, 67, 51)');
    assert.equal(await scheme(), 'dark');
    await verifyContrast(page);
    await verifyDarkInk(page);
    await page.goto(base + '#/button');
    await page.reload();
    await picker('暗色').waitFor();
    assert.equal(await page.evaluate(() => window.themeBeforeModules), 'dark');
    assert.equal(await scheme(), 'dark');
    if (snapshots) {
        await primary.waitFor();
        await page.clock.pauseAt(new Date('2026-06-10T09:00:00Z'));
        for (const key of keys) {
            await capture(page, key, 'dark');
            if ((await surface()) === lightSurface) errors.push('unchanged dark: ' + key);
        }
        await page.clock.resume();
    }
    await page.goto(base + '#/select');
    const trigger = page.getByRole('combobox').first();
    await trigger.click();
    const popup = page.getByRole('listbox').first();
    await popup.waitFor();
    assert.equal(await popup.evaluate((el) => getComputedStyle(el).colorScheme), 'dark');
    await page.evaluate(() => document.documentElement.style.setProperty('--animal-bg-menu', 'plum'));
    assert.equal(
        await popup.evaluate((el) => getComputedStyle(el).getPropertyValue('--animal-bg-menu').trim()),
        'plum'
    );
    await page.evaluate(() => document.documentElement.style.removeProperty('--animal-bg-menu'));
    await page.keyboard.press('Escape');
    const flowers = page.getByRole('combobox').filter({ hasText: '薰衣草' });
    const clear = picker('清除已选花朵');
    await flowers.click();
    await clear.waitFor();
    await page.getByRole('option', { name: '向日葵' }).click();
    await clear.waitFor({ state: 'detached' });
    const selected = page.getByRole('combobox').filter({ hasText: '向日葵' });
    await selected.hover();
    await clear.click();
    assert.equal(await selected.count(), 0, '重新悬停后应能清空选中值');
    assert.equal(await page.getByRole('listbox').count(), 0);
    await picker('跟随系统').click();
    assert.equal(await scheme(), 'dark');
    await verifySwitch(page);
    await verifyIcons(page);
    await verifySkill(page);
    assert.equal(await scheme(), 'light');
    await picker('亮色').click();
    await page.emulateMedia({ colorScheme: 'dark' });
    assert.equal(await scheme(), 'light');
    await page.setViewportSize({ width: 390, height: 844 });
    const bar = page.getByRole('banner');
    await bar.getByText('Animal Island UI', { exact: true }).waitFor();
    await bar.getByRole('button', { name: '返回首页' }).waitFor();
    await bar.getByRole('button', { name: '打开菜单' }).click();
    await picker('暗色').click();
    assert.equal(await scheme(), 'dark');
    assert.equal(await picker('暗色').getAttribute('aria-pressed'), 'true');
    await verifyMobileHomeFooter(page);
    await verifyUptimeBar(page);
    await verifyNarrowExamples(page);
    await verifyMobileTitles(page);
    await verifyThemeGuide(page);
    assert.deepEqual(errors, []);
    if (old) console.log(keys.length + ' light demo pages matched');
    console.log('Theme checks passed');
} finally {
    await browser.close();
}
