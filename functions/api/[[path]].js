import { runApi } from '../../cf/adapter.js';

export const onRequest = (ctx) => runApi(String(Array.isArray(ctx.params.path) ? ctx.params.path[0] : ctx.params.path || '').replace(/\/+$/, ''), ctx);
