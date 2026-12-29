import React, { useEffect, useState } from 'react';
import { CheckIcon, ChevronDownIcon, CopyIcon, ExternalLinkIcon } from 'naive-icons';
import { Button, Card, useTheme } from '../../../src';
import { CATALOG, COLOR_TOKEN_GROUPS, REPO, SCALE_TOKEN_GROUPS, SCENARIOS, SKILL_PATH } from './data';
import styles from './skill.module.less';

const references = `${REPO}/blob/main/${SKILL_PATH}/references`;

export const SkillLink: React.FC<{ href: string; label?: string; children: React.ReactNode }> = ({
    href,
    label,
    children,
}) => (
    <a className={styles.link} href={href} aria-label={label} target="_blank" rel="noopener noreferrer">
        {children}
        <ExternalLinkIcon size={15} color="currentColor" aria-hidden />
    </a>
);

export const ScenarioCard: React.FC<{ scenario: (typeof SCENARIOS)[number] }> = ({ scenario }) => {
    const { title, prompt, pattern, guide } = scenario;
    const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');

    useEffect(() => {
        if (status === 'idle') return;
        const timer = window.setTimeout(() => setStatus('idle'), 2000);
        return () => window.clearTimeout(timer);
    }, [status]);

    const copyPrompt = async () => {
        try {
            await navigator.clipboard.writeText(prompt);
            setStatus('copied');
        } catch {
            setStatus('error');
        }
    };

    const CopyStateIcon = status === 'copied' ? CheckIcon : CopyIcon;
    return (
        <Card pattern={pattern} className={styles.scenario}>
            <h3>{title}</h3>
            <p>{prompt}</p>
            <div className={styles.actions}>
                <Button
                    size="small"
                    style={{ gap: 'var(--animal-spacing-xs)', fontSize: 'var(--animal-font-size-base)' }}
                    onClick={copyPrompt}
                    aria-label={`复制提示词（${title}）`}
                    icon={<CopyStateIcon size={20} color="var(--animal-icon-color)" aria-hidden />}
                >
                    <span role="status">
                        {status === 'copied' ? '已复制' : status === 'error' ? '请手动复制' : '复制提示词'}
                    </span>
                </Button>
                <SkillLink href={`${references}/${guide}`} label={`${title}使用指南`}>
                    使用指南
                </SkillLink>
            </div>
        </Card>
    );
};

export const Reference: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <details className={styles.reference}>
        <summary>
            {title}
            <ChevronDownIcon className={styles.chevron} size={18} color="currentColor" aria-hidden />
        </summary>
        <div className={styles.referenceContent}>{children}</div>
    </details>
);

const demoKeys: Record<string, string> = {
    Chart: 'charts',
    Divider: 'divider-comp',
    NoData: 'no-data',
    DatePicker: 'date-picker',
    TimePicker: 'time-picker',
    UptimeBar: 'uptime-bar',
    FormItem: 'form',
    useForm: 'form',
};

export const Catalog: React.FC = () => (
    <div className={styles.catalog}>
        {CATALOG.map(({ category, components, reference }) => (
            <div className={styles.category} key={category}>
                <SkillLink href={`${references}/components/${reference}`}>{category}</SkillLink>
                <div className={styles.components}>
                    {components.map((name) => (
                        <a key={name} href={`#/${demoKeys[name] ?? name.toLowerCase()}`}>
                            {name}
                        </a>
                    ))}
                </div>
            </div>
        ))}
    </div>
);

export const ColorTokens: React.FC = () => {
    const { resolvedTheme } = useTheme();
    const [values, setValues] = useState<Record<string, string>>({});

    useEffect(() => {
        const css = getComputedStyle(document.documentElement);
        const next: Record<string, string> = {};
        for (const { tokens } of COLOR_TOKEN_GROUPS) {
            for (const token of tokens) next[token] = css.getPropertyValue(token).trim();
        }
        setValues(next);
    }, [resolvedTheme]);

    return (
        <div className={styles.tokens}>
            {COLOR_TOKEN_GROUPS.map(({ label, tokens }) => (
                <div key={label}>
                    <h3>{label}</h3>
                    <div className={styles.swatches}>
                        {tokens.map((token) => (
                            <div className={styles.swatch} key={token}>
                                <span className={styles.chip} style={{ background: `var(${token})` }} />
                                <code>{token}</code>
                                <span>{values[token]}</span>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
            {SCALE_TOKEN_GROUPS.map(({ label, tokens }) => (
                <div key={label}>
                    <h3>{label}</h3>
                    <div className={styles.scale}>
                        {tokens.map((token) => (
                            <code key={token}>{token}</code>
                        ))}
                    </div>
                </div>
            ))}
            <SkillLink href={`${REPO}/blob/main/docs/zh-CN/design-system/css-variables.md`}>完整变量表</SkillLink>
        </div>
    );
};
