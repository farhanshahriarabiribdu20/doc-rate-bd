import { runApi } from '../../cf/adapter.js';

export const onRequest = (ctx) => runApi('rate-submissions', ctx, { gl: '1' });
