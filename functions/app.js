// /app and /app/ both open the farmer app page (the static /app/ folder has its own files)
export const onRequest = ({ request, env }) => env.ASSETS.fetch(new URL('/app/index.html', request.url));
