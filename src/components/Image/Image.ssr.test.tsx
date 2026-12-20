// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Image } from './Image';

it('Image 默认开启预览时可在无 DOM 的服务端渲染图片和触发按钮', () => {
    const html = renderToString(<Image src="/island.png" alt="小岛" />);
    expect(html).toContain('<button');
    expect(html).toContain('<img');
    expect(html).toContain('src="/island.png"');
});
