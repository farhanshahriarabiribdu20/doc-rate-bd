import { runApi } from '../../cf/adapter.js';

export const onRequest = (ctx) => runApi('seo', ctx, { slug: String(ctx.params.slug || '') });
