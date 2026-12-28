import React, { useEffect, useState } from 'react';
import { AiAgentIcon, BookOpenIcon, MessagesIcon } from 'naive-icons';
import { CodeBlock, Loading } from '../../../src';
import { REPO, RULE_GROUPS, SCENARIOS, SKILL_PATH, SKILL_TREE } from './data';
import { Catalog, ColorTokens, Reference, ScenarioCard, SkillLink } from './parts';
import styles from './skill.module.less';

const SkillDemo: React.FC<{ intro?: boolean }> = ({ intro = false }) => {
    // 仅从首页「开始使用」进入时播放圆形揭幕，菜单和直达链接直接显示内容。
    const [loading, setLoading] = useState(intro);

    useEffect(() => {
        if (!intro) return;
        const timer = window.setTimeout(() => setLoading(false), 2000);
        return () => window.clearTimeout(timer);
    }, [intro]);

    return (
        <>
            <Loading type="circle" active={intro && loading} />
            <div className={styles.page}>
                <section className={styles.panel}>
                    <div className={styles.header}>
                        <h2>
                            <AiAgentIcon size={32} color="var(--animal-icon-color)" aria-hidden />
                            安装 Skill
                        </h2>
                        <SkillLink href={`${REPO}/tree/main/${SKILL_PATH}`}>查看源码</SkillLink>
                    </div>
                    <p>
                        用 skills CLI 安装 <strong>animal-island-ui-style</strong>，按提示选择 Claude Code、Codex 或
                        Cursor。
                    </p>
                    <CodeBlock
                        className={styles.command}
                        code="skills add guokaigdg/animal-island-ui"
                        style={{
                            marginTop: 0,
                            marginBottom: 0,
                            fontSize: 'clamp(13px, 3.5vw, 14px)',
                            padding: 'var(--skill-command-padding)',
                            whiteSpace: 'pre-wrap',
                            overflowWrap: 'anywhere',
                        }}
                    />
                    <details className={styles.manual}>
                        <summary>手动安装</summary>
                        <p>
                            从仓库复制 <code>{SKILL_PATH}</code> 整个目录到编程助手的技能目录。以 Claude Code
                            为例，安装后应能找到 <code>~/.claude/skills/animal-island-ui-style/SKILL.md</code>。
                        </p>
                    </details>
                </section>

                <section className={styles.panel}>
                    <h2 className={styles.sectionTitle}>
                        <MessagesIcon size={28} color="var(--animal-icon-color)" aria-hidden />
                        示例提示词
                    </h2>
                    <div className={styles.scenarios}>
                        {SCENARIOS.map((scenario) => (
                            <ScenarioCard key={scenario.title} scenario={scenario} />
                        ))}
                    </div>
                </section>

                <section className={styles.panel}>
                    <h2 className={styles.sectionTitle}>
                        <BookOpenIcon size={28} color="var(--animal-icon-color)" aria-hidden />
                        参考资料
                    </h2>
                    <div>
                        <Reference title="组件参考">
                            <Catalog />
                        </Reference>
                        <Reference title="设计令牌">
                            <ColorTokens />
                        </Reference>
                        <Reference title="使用规则">
                            <div className={styles.rules}>
                                {RULE_GROUPS.map((group) => (
                                    <div key={group.title}>
                                        <h3>{group.title}</h3>
                                        <ul>
                                            {group.rules.map((rule) => (
                                                <li key={rule}>{rule}</li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </Reference>
                        <Reference title="工作原理与目录结构">
                            <p>
                                编程助手根据需求读取 SKILL.md，选择 React 项目或单文件 HTML
                                指南，再按组件参考和设计规则编写页面。技能本身只包含文档。
                            </p>
                            <pre className={styles.tree}>
                                {SKILL_TREE.map(([path, note]) => (
                                    <span key={path}>
                                        {path}
                                        {note && <span># {note}</span>}
                                    </span>
                                ))}
                            </pre>
                        </Reference>
                    </div>
                    <div className={styles.license}>
                        <SkillLink href={`${REPO}/blob/main/LICENSE`}>MIT License</SkillLink>
                    </div>
                </section>
            </div>
        </>
    );
};

export default SkillDemo;
