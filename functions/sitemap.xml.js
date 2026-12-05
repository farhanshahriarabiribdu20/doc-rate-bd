import { runApi } from '../cf/adapter.js';

export const onRequest = (ctx) => runApi('seo', ctx, { sitemap: '1' });
