import type { ChartCandle } from '../../../src';
import { galleryExample } from './gallery-shared';

const sessions: ChartCandle[] = [
    { name: '07/13', open: 101.2, close: 102.4, low: 100.6, high: 103.1, volume: 18400 },
    { name: '07/14', open: 102.7, close: 101.6, low: 100.8, high: 103.4, volume: 15200 },
    { name: '07/15', open: 101.3, close: 99.8, low: 98.7, high: 101.9, volume: 23500 },
    { name: '07/16', open: 99.6, close: 100.5, low: 98.9, high: 101.2, volume: 16700 },
    { name: '07/17', open: 100.7, close: 103.2, low: 100.1, high: 103.9, volume: 28100 },
    { name: '07/20', open: 103.6, close: 105.1, low: 102.8, high: 106.3, volume: 31300 },
    { name: '07/21', open: 105, close: 104.3, low: 103.5, high: 105.9, volume: 17900 },
    { name: '07/22', open: 104.6, close: 106.7, low: 104.1, high: 107.6, volume: 25700 },
    { name: '07/23', open: 107.1, close: 108.2, low: 106.4, high: 109.4, volume: 30600 },
    { name: '07/24', open: 108.4, close: 106.8, low: 105.7, high: 108.9, volume: 24100 },
    { name: '07/27', open: 106.5, close: 105.9, low: 105.2, high: 107.1, volume: 13800 },
    { name: '07/28', open: 106.1, close: 107.4, low: 105.6, high: 108.1, volume: 17300 },
    { name: '07/29', open: 107.7, close: 109.8, low: 107.2, high: 110.3, volume: 32500 },
    { name: '07/30', open: 110.2, close: 112.6, low: 109.3, high: 113.8, volume: 47200 },
    { name: '07/31', open: 113.3, close: 111.9, low: 110.6, high: 114.2, volume: 39100 },
    { name: '08/03', open: 111.7, close: 109.2, low: 108.4, high: 112.4, volume: 36600 },
    { name: '08/04', open: 108.9, close: 107.8, low: 106.5, high: 109.8, volume: 29900 },
    { name: '08/05', open: 107.4, close: 108.6, low: 106.8, high: 109.1, volume: 21400 },
    { name: '08/06', open: 108.8, close: 108.2, low: 107.5, high: 109.7, volume: 16300 },
    { name: '08/07', open: 108.1, close: 110.4, low: 107.7, high: 111.2, volume: 26300 },
    { name: '08/10', open: 110.6, close: 112.1, low: 109.5, high: 113, volume: 28400 },
    { name: '08/11', open: 112.4, close: 111.3, low: 110.8, high: 113.2, volume: 20100 },
    { name: '08/12', open: 111.3, close: 113.8, low: 110.7, high: 114.6, volume: 35400 },
    { name: '08/13', open: 114.5, close: 117.2, low: 113.8, high: 118.5, volume: 51800 },
    { name: '08/14', open: 117.6, close: 116.8, low: 115.7, high: 118.2, volume: 32800 },
    { name: '08/17', open: 116.4, close: 115.2, low: 114.6, high: 117.3, volume: 24300 },
    { name: '08/18', open: 115.1, close: 116.5, low: 114.1, high: 117.1, volume: 25900 },
    { name: '08/19', open: 116.8, close: 118.1, low: 115.9, high: 119, volume: 32100 },
    { name: '08/20', open: 118.3, close: 117.4, low: 116.7, high: 119.2, volume: 25400 },
    { name: '08/21', open: 117.6, close: 119.3, low: 116.8, high: 120.5, volume: 37200 },
];

export const candleMarketExample = galleryExample(
    'ohlcv',
    '海岛航运 · 日 K',
    '模拟行情，价格单位为元，成交量单位为股。',
    {
        type: 'candle',
        defaultCandleFeatures: 'advanced',
        min: 96,
        max: 124,
        height: 380,
        legend: false,
        series: [{ name: '海岛航运', data: sessions }],
    }
);
