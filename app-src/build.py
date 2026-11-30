# Builds public/app/ (the farmer app at /app) from the files in this folder:  python3 app-src/build.py   (needs Pillow)
import base64,json,io,os,hashlib
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
from PIL import Image
def uri(p,t): return f'data:image/{t};base64,'+base64.b64encode(open(p,'rb').read()).decode()
logo=Image.open(HERE+'assets/logo.jpg').convert('RGB')
b=io.BytesIO();logo.resize((256,256),Image.LANCZOS).save(b,'JPEG',quality=88)
IC=HERE+'assets/'
imgs={k:uri(IC+k+'.webp','webp') for k in ['rooster','clip','money','tag','cart','steth','book','alarm','chick','graph','grain']}
imgs['logo']='data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
imgs['farm']=uri(IC+'farm.jpg','jpeg')
js=open(HERE+'app.js',encoding='utf-8').read();rates=open(HERE+'rates.js',encoding='utf-8').read()
tpl=open(HERE+'app.tpl.html',encoding='utf-8').read().replace('url(@farm)',f'url({imgs["farm"]})').replace('@IMG',json.dumps(imgs))
def page(mods,t=tpl): return t.replace('@JS',js.replace('//@MODULES',mods))
OUT=os.path.join(HERE,'..','public','app','');os.makedirs(OUT,exist_ok=True)
headx='''<title>FosholNexa খামারি অ্যাপ</title>
<meta name="theme-color" content="#0f5223">
<meta name="robots" content="noindex">
<link rel="manifest" href="/app/manifest.webmanifest">
<link rel="apple-touch-icon" href="/app/icon-192.png">
<meta name="apple-mobile-web-app-title" content="FosholNexa">'''
t=tpl.replace('<title>FosholNexa অ্যাপ — টেস্ট ভার্সন</title>',headx);assert t!=tpl
html=page(rates+'\n'+open(HERE+'pwa.js',encoding='utf-8').read(),t);open(OUT+'index.html','w',encoding='utf-8').write(html)
for n in (192,512): logo.resize((n,n),Image.LANCZOS).save(OUT+f'icon-{n}.png')
json.dump({"id":"/app","name":"FosholNexa খামারি অ্যাপ","short_name":"FosholNexa","lang":"bn","start_url":"/app","scope":"/app","display":"standalone","background_color":"#f2f6ef","theme_color":"#0f5223",
 "icons":[{"src":f"/app/icon-{n}.png","sizes":f"{n}x{n}","type":"image/png"} for n in (192,512)]},open(OUT+'manifest.webmanifest','w',encoding='utf-8'),ensure_ascii=False,indent=1)
ver=hashlib.sha1(html.encode()).hexdigest()[:8]
open(OUT+'sw.js','w',encoding='utf-8').write(f'''// FosholNexa farmer app (/app only). Network first so updates arrive; cached copy opens it offline.
// Rate pictures already seen are kept on the phone; the app keeps the picture list itself.
const CACHE = 'fnapp-{ver}';
const PICS = 'fnapp-pics';
const PICS_KEEP = 30;
const SHELL = ['/app', '/app/tools.html', '/app/manifest.webmanifest', '/app/icon-192.png'];
self.addEventListener('install', (e) => {{ e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL))); self.skipWaiting(); }});
self.addEventListener('activate', (e) => {{
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('fnapp-') && k !== CACHE && k !== PICS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
}});
self.addEventListener('fetch', (e) => {{
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // rate pictures never change under the same address: download once, then serve from the phone (saves data and the free storage quota)
  if (/\\/gallery\\/img[^/]*$/.test(url.pathname)) {{
    if (e.request.mode !== 'cors') return;
    e.respondWith((async () => {{
      const cache = await caches.open(PICS);
      const hit = await cache.match(e.request.url);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) {{
        await cache.put(e.request.url, res.clone());
        const keys = await cache.keys();
        await Promise.all(keys.slice(0, Math.max(0, keys.length - PICS_KEEP)).map((k) => cache.delete(k)));
      }}
      return res;
    }})());
    return;
  }}
  if (url.origin !== self.location.origin) return;
  const isPage = e.request.mode === 'navigate' && /^\\/app(\\/|\\/index\\.html)?$/.test(url.pathname);
  if (!isPage && !SHELL.includes(url.pathname)) return;
  const key = isPage ? '/app' : url.pathname;
  e.respondWith((async () => {{
    const cache = await caches.open(CACHE);
    try {{
      const res = await fetch(e.request);
      if (res.ok) await cache.put(key, res.clone());
      return res;
    }} catch {{ return (await cache.match(key)) || Response.error(); }}
  }})());
}});
''')
print(len(html)//1024,'KB',ver)
