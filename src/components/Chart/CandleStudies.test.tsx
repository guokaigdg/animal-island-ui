import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { volumeAxes } from './CandleStudies';

describe('K 线成交量刻度', () => {
    it('按 SVG 中文字的实际宽度隐藏或显示上方刻度', () => {
        const original = Object.getOwnPropertyDescriptor(SVGElement.prototype, 'getBBox');
        Object.defineProperty(SVGElement.prototype, 'getBBox', {
            configurable: true,
            value(this: SVGTextElement) {
                const width = this.textContent === '0.0001234' ? 49 : 7;
                return new DOMRect(Number(this.getAttribute('x')) - width, 0, width, 11);
            },
        });
        try {
            const pane = { priceBottom: 160, top: 182, bottom: 230, max: 0.0001234 };
            const { rerender } = render(<svg width="190">{volumeAxes(pane, 42, 173, true)}</svg>);
            expect(screen.getByText('0.0001234')).toHaveAttribute('visibility', 'hidden');
            expect(screen.getByText('0')).toBeInTheDocument();

            rerender(<svg width="280">{volumeAxes(pane, 62, 256, true)}</svg>);
            expect(screen.getByText('0.0001234')).not.toHaveAttribute('visibility');

            rerender(<svg width="190">{volumeAxes({ ...pane, max: 8 }, 42, 173, true)}</svg>);
            expect(screen.getByText('8')).not.toHaveAttribute('visibility');
        } finally {
            if (original) Object.defineProperty(SVGElement.prototype, 'getBBox', original);
            else Reflect.deleteProperty(SVGElement.prototype, 'getBBox');
        }
    });
});
