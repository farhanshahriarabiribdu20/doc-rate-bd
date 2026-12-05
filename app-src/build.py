# Builds public/app/ (the farmer app at /app) from the files in this folder:  python3 app-src/build.py   (needs Pillow)
import base64,json,io,os,hashlib,subprocess,re
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
from PIL import Image
def uri(p,t): return f'data:image/{t};base64,'+base64.b64encode(open(p,'rb').read()).decode()
logo=Image.open(HERE+'assets/logo.jpg').convert('RGB')
b=io.BytesIO();logo.resize((256,256),Image.LANCZOS).save(b,'JPEG',quality=88)
IC=HERE+'assets/'
imgs={k:uri(IC+k+'.webp','webp') for k in ['rooster','clip','money','tag','cart','steth','book','alarm','chick','graph','grain','books','phone','tool','egg','duck']}
imgs['logo']='data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
imgs['farm']=uri(IC+'farm.jpg','jpeg')
rd=lambda f:open(HERE+f,encoding='utf-8').read()
js=rd('app.js')
# districts, zones and the disease guide come straight from the website's own data files, so they never drift apart
def site_data():
    code="const d=await import(process.argv[1]+'/districts.js'),z=await import(process.argv[1]+'/zones.js');console.log(JSON.stringify([d.DISTRICT_GROUPS,d.DISTRICTS,z.ZONES.map(x=>({id:x.id,bn:x.bn,div:x.division}))]))"
    out=subprocess.check_output(['node','--input-type=module','-e',code,os.path.abspath(HERE+'../src/data')],text=True)
    g,dl,z=json.loads(out)
    dis=rd('../src/data/diseases.js');assert not re.search(r'^import ',dis,re.M)
    dis=re.sub(r'^export ','',dis,flags=re.M)
    j=lambda v:json.dumps(v,ensure_ascii=False)
    return f'const DISTRICT_GROUPS={j(g)},DISTRICTS={j(dl)},ZONES={j(z)};\nconst DIS=(()=>{{\n{dis}\nreturn {{SYMPTOM_GROUPS,SYMPTOM_LABEL,diagnose,isEmergency}}}})();\n'
def farm_data():
    calc=rd('../src/utils/farmCalc.js');assert not re.search(r'^import ',calc,re.M)
    calc=re.sub(r'^export ','',calc,flags=re.M)
    return f'const FARM=(()=>{{\n{calc}\nreturn {{VACCINES,GROWTH_REF,idealAt}}}})();\n'
# the website's own rate rules (zones, grades, visitor rates over the admin sheet, Bengali names)
def rate_rules():
    # each file in its own scope (they reuse local names); later files see what the earlier ones export
    out='const SITE={};\n'
    have=[]
    for f in ['data/zones.js','data/grades.js','utils/userRates.js','utils/bnText.js']:
        c=re.sub(r'^import .*$','',rd('../src/'+f),flags=re.M)
        names=re.findall(r'^export (?:const|function|let) +([A-Za-z_]\w*)',c,flags=re.M)
        use=f"const {{{','.join(have)}}}=SITE;\n" if have else ''
        out+='Object.assign(SITE,(()=>{\n'+use+re.sub(r'^export ','',c,flags=re.M)+f"\nreturn {{{','.join(names)}}}}})());\n"
        have+=names
    return out
modules=site_data()+farm_data()+rate_rules()+''.join(rd(f)+'\n' for f in ['farm.js','net.js','rates.js','market.js','more.js','chat.js','community.js','weather.js','cloud.js','profile.js','drawer.js','newmark.js'])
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
html=page(modules+rd('pwa.js'),t);open(OUT+'index.html','w',encoding='utf-8').write(html)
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
// chat notifications (Web Push): title, body, url and tag; a tap opens the chat screen inside /app
self.addEventListener('push', (e) => {{
  let d = {{}};
  try {{ d = e.data ? e.data.json() : {{}}; }} catch {{ d = {{ body: e.data ? e.data.text() : '' }}; }}
  e.waitUntil(self.registration.showNotification(d.title || 'FosholNexa', {{ body: d.body || '', icon: '/app/icon-192.png', badge: '/app/icon-192.png', tag: d.tag || 'fn-chat', renotify: true, lang: 'bn', data: {{ url: d.url || '/app' }} }}));
}});
self.addEventListener('notificationclick', (e) => {{
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || '/app', self.location.origin);
  if (target.origin !== self.location.origin || !target.pathname.startsWith('/app')) return;
  e.waitUntil((async () => {{
    const all = await self.clients.matchAll({{ type: 'window', includeUncontrolled: true }});
    for (const c of all) {{
      if (new URL(c.url).pathname.startsWith('/app') && 'focus' in c) {{ await c.focus(); if ('navigate' in c) {{ try {{ await c.navigate(target.href); }} catch {{ }} }} return; }}
    }}
    await self.clients.openWindow(target.href);
  }})());
}});
''')
print(len(html)//1024,'KB',ver)
