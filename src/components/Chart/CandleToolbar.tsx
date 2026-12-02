import React from 'react';
import { Button } from '../Button';
import { Switch } from '../Switch';
import { CANDLE_FEATURES } from './interaction';
import type { ChartCandleFeature } from './types';
import styles from './chart.module.less';

const labels: Record<ChartCandleFeature, string> = {
    volume: '成交量',
    movingAverage: 'MA5 均线',
    drawing: '划线',
};

export const CandleToolbar: React.FC<{
    features: readonly ChartCandleFeature[];
    onChange: (features: ChartCandleFeature[]) => void;
    children?: React.ReactNode;
}> = ({ features, onChange, children }) => (
    <div className={styles.candleToolbar} role="group" aria-label="K 线工具">
        <label className={styles.advancedSwitch}>
            高级模式
            <Switch
                size="small"
                aria-label="高级模式"
                checked={CANDLE_FEATURES.every((feature) => features.includes(feature))}
                onChange={(checked) => onChange(checked ? [...CANDLE_FEATURES] : [])}
            />
        </label>
        <div className={styles.featureGroup}>
            {CANDLE_FEATURES.map((feature) => (
                <Button
                    key={feature}
                    size="small"
                    className={styles.featureToggle}
                    aria-pressed={features.includes(feature)}
                    onClick={() =>
                        onChange(
                            features.includes(feature)
                                ? features.filter((item) => item !== feature)
                                : [...features, feature]
                        )
                    }
                >
                    {labels[feature]}
                </Button>
            ))}
        </div>
        {children}
    </div>
);
CandleToolbar.displayName = 'CandleToolbar';
