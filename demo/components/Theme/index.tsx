import React, { useState } from 'react';
import { MoonIcon, SunIcon } from 'naive-icons';
import { Card, Checkbox, CodeBlock, Progress, Tag, ThemeProvider, useTheme } from '../../../src';
import { ThemeSwitch } from '../../ThemeSwitch';
import styles from './theme.module.less';

const tasks = ['浇花', '捡贝壳', '摘水果'].map((label) => ({ label, value: label }));
const previews = [
    ['light', '亮色模式', SunIcon],
    ['dark', '暗色模式', MoonIcon],
] as const;

const Comparison: React.FC = () => {
    const [done, setDone] = useState<Array<string | number>>([tasks[0].value, tasks[1].value]);

    return (
        <div className={styles.comparison}>
            {previews.map(([mode, label, Icon]) => (
                <ThemeProvider key={mode} theme={mode}>
                    <Card role="group" aria-label={label} className={styles.preview} pattern="default">
                        <div className={styles.row}>
                            <h2>
                                <Icon size={32} color="var(--animal-icon-color)" aria-hidden />
                                {label}
                            </h2>
                            <Tag variant="soft" color="app-teal">
                                {done.length} / {tasks.length}
                            </Tag>
                        </div>
                        <Progress
                            percent={(done.length / tasks.length) * 100}
                            aria-label="任务进度"
                            size="small"
                            showInfo={false}
                        />
                        <Checkbox options={tasks} value={done} onChange={setDone} />
                    </Card>
                </ThemeProvider>
            ))}
        </div>
    );
};

const codeStyle: React.CSSProperties = {
    marginTop: 0,
    marginBottom: 0,
    padding: 'var(--example-padding)',
    fontSize: 'var(--example-size)',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
};

const globalExample = `import 'animal-island-ui/style';
import { Button, ThemeProvider, useTheme } from 'animal-island-ui';

function Toggle() {
    const { resolvedTheme, setTheme } = useTheme();
    const dark = resolvedTheme === 'dark';

    return (
        <Button onClick={() => setTheme(dark ? 'light' : 'dark')}>
            {dark ? '切换到亮色' : '切换到暗色'}
        </Button>
    );
}

export default function App() {
    return (
        <ThemeProvider
            global
            defaultTheme="system"
            storageKey="island-theme"
        >
            <Toggle />
        </ThemeProvider>
    );
}`;

const LocalTheme: React.FC = () => {
    const { theme, resolvedTheme } = useTheme();
    const example = `import 'animal-island-ui/style';
import { Card, ThemeProvider } from 'animal-island-ui';

export const Island = () => (
    <ThemeProvider theme="${theme}">
        <Card>岛屿公告</Card>
    </ThemeProvider>
);`;

    return (
        <section className={styles.panel}>
            <div className={styles.row}>
                <h2>局部主题</h2>
                <ThemeSwitch withLabels />
            </div>
            <p>
                ThemeProvider 默认只影响内部组件。当前区域使用
                <strong aria-live="polite">{resolvedTheme === 'dark' ? '暗色' : '亮色'}模式</strong>。
            </p>
            <CodeBlock key={theme} className={styles.example} style={codeStyle} code={example} />
        </section>
    );
};

const ThemeDemo: React.FC = () => (
    <div className={styles.page}>
        <Comparison />
        <ThemeProvider defaultTheme="system">
            <LocalTheme />
        </ThemeProvider>
        <section className={styles.panel}>
            <h2>全局主题</h2>
            <p>在应用根节点设置 global，使用 useTheme() 切换主题。设置 storageKey 可记住用户偏好并在标签页间同步。</p>
            <CodeBlock className={styles.example} style={codeStyle} code={globalExample} />
        </section>
    </div>
);

export default ThemeDemo;
