# Builds public/app/ (the farmer app at /app) from the files in this folder:  python3 app-src/build.py   (needs Pillow)
import base64,json,io,os,hashlib,subprocess,re
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
from PIL import Image
def uri(p,t): return f'data:image/{t};base64,'+base64.b64encode(open(p,'rb').read()).decode()
logo=Image.open(HERE+'assets/logo.jpg').convert('RGB')
b=io.BytesIO();logo.resize((256,256),Image.LANCZOS).save(b,'JPEG',quality=88)
IC=HERE+'assets/'
imgs={k:uri(IC+k+'.webp','webp') for k in ['bulb', 'mail', 'pill', 'chick_desi', 'bc_cov', 'bf_cov', 'bt_cov', 'bg_b1', 'bg_b2', 'bg_ban', 'bg_box', 'bg_broom', 'bg_c1', 'bg_c2', 'bg_chick', 'bg_clock', 'bg_dig', 'bg_drop', 'bg_ds', 'bg_dw', 'bg_eye', 'bg_f1', 'bg_f2', 'bg_f3', 'bg_fan', 'bg_fix', 'bg_gas', 'bg_h1', 'bg_h2', 'bg_hen', 'bg_k1', 'bg_k2', 'bg_l1', 'bg_l2', 'bg_lock', 'bg_moon', 'bg_p1', 'bg_p2', 'bg_p3', 'bg_p4', 'bg_paper', 'bg_phone', 'bg_pill', 'bg_plan', 'bg_sack', 'bg_scale', 'bg_sep', 'bg_sick', 'bg_spray', 'bg_sun', 'bg_syr', 'bg_taka', 'bg_thermo', 'bg_tick', 'bg_truck', 'bw_cov', 'bw_plan', 'bw_cold', 'bw_ok', 'bw_hot', 'bw_air', 'chick_broiler', 'chick_color', 'chick_sonali', 'chick_layer', 'chick_cock', 'horn', 'alarm', 'quail', 'fire', 'trophy', 'handshake', 'video', 'alert', 'book', 'books', 'broiler', 'cart', 'chat', 'cow', 'fish', 'fruit', 'goat', 'milk', 'seed', 'veg', 'check', 'chick', 'clip', 'cog', 'colorbird', 'danger', 'dead', 'drumstick', 'duck', 'egg', 'feed', 'fan', 'syringe', 'grain', 'graph', 'home', 'layer', 'litter', 'logout', 'market', 'money', 'phone', 'pt_company', 'pt_vet', 'pt_visitor', 'pt_dealer', 'pt_farmer', 'pt_paikar', 'rooster', 'scale', 'sonali', 'steth', 'tag', 'thermo', 'tool', 'user', 'users', 'water']}
# one family of line icons (24px grid, round caps) replaces the old clip-art; colour per icon, same stroke weight
from urllib.parse import quote
LINE={
 'parcel':('#a9713a','<g stroke="none"><path fill="#d9a066" d="M2.500 7.500 12 12.300V22L2.500 17z"/><path fill="#b97f45" d="M21.500 7.500 12 12.300V22l9.500-5z"/><path fill="#ecc08c" d="M12 2.500 2.500 7.500 12 12.300l9.500-4.800z"/><path fill="#fff3dc" d="M7 5.100 16.600 10v3.600l2-1V9L9.100 4z"/></g>'),
 'star':('#d97706','<path fill="#fbbf24" d="M12 2.800l2.800 5.900 6.400.8-4.700 4.400 1.200 6.300L12 17.100l-5.700 3.100 1.200-6.300-4.700-4.400 6.400-.8z"/>'),
 'broiler':('#c2410c','<circle cx="16" cy="7.2" r="2.6"/><path d="M14.8 4.8c.2-1.1 1.2-1.6 1.9-1M17.4 4.6c.4-.7 1.2-.8 1.7-.3"/><path d="M18.6 7.4l2.3.7-2.3.7"/><path d="M14.2 9.6c2.8 1 4.6 3.5 4.1 6.4-.5 2.5-3 3.6-6.3 3.6-4 0-7-2-7-5 0-2 1.6-3.2 3.6-3.2 1.8 0 3.5.3 5.6-1.8z"/><path d="M5 12.2c-1.2-.7-2-1.9-2.3-3.3M10 19.6v2.4M14 19.6v2.4M9 14.5c1.6 1.4 3.6 1.4 5 0"/>'),
 'sonali':('#a16207','<circle cx="16" cy="7.2" r="2.6"/><path d="M14.8 4.8c.2-1.1 1.2-1.6 1.9-1M17.4 4.6c.4-.7 1.2-.8 1.7-.3"/><path d="M18.6 7.4l2.3.7-2.3.7"/><path d="M14.2 9.6c2.8 1 4.6 3.5 4.1 6.4-.5 2.5-3 3.6-6.3 3.6-4 0-7-2-7-5 0-2 1.6-3.2 3.6-3.2 1.8 0 3.5.3 5.6-1.8z"/><path d="M5 12.2c-1.2-.7-2-1.9-2.3-3.3M10 19.6v2.4M14 19.6v2.4M9 14.5c1.6 1.4 3.6 1.4 5 0"/><path d="M7.5 16.5h.01M10 17.2h.01"/>'),
 'colorbird':('#7c3aed','<circle cx="16" cy="7.2" r="2.6"/><path d="M14.8 4.8c.2-1.1 1.2-1.6 1.9-1M17.4 4.6c.4-.7 1.2-.8 1.7-.3"/><path d="M18.6 7.4l2.3.7-2.3.7"/><path d="M14.2 9.6c2.8 1 4.6 3.5 4.1 6.4-.5 2.5-3 3.6-6.3 3.6-4 0-7-2-7-5 0-2 1.6-3.2 3.6-3.2 1.8 0 3.5.3 5.6-1.8z"/><path d="M5 12.2c-1.2-.7-2-1.9-2.3-3.3M10 19.6v2.4M14 19.6v2.4M9 14.5c1.6 1.4 3.6 1.4 5 0"/><path d="M6 16.8l1-1.2M8.4 17.6l1-1.2"/>'),
 'layer':('#b45309','<circle cx="16" cy="7.2" r="2.6"/><path d="M14.8 4.8c.2-1.1 1.2-1.6 1.9-1M17.4 4.6c.4-.7 1.2-.8 1.7-.3"/><path d="M18.6 7.4l2.3.7-2.3.7"/><path d="M14.2 9.6c2.8 1 4.6 3.5 4.1 6.4-.5 2.5-3 3.6-6.3 3.6-4 0-7-2-7-5 0-2 1.6-3.2 3.6-3.2 1.8 0 3.5.3 5.6-1.8z"/><path d="M5 12.2c-1.2-.7-2-1.9-2.3-3.3M10 19.6v2.4M14 19.6v2.4M9 14.5c1.6 1.4 3.6 1.4 5 0"/><ellipse cx="20" cy="19.5" rx="1.8" ry="2.3"/>'),
 'chick':('#ca8a04','<circle cx="12" cy="13" r="7"/><path d="M18.6 11.3l2.6 1.1-2.6 1.1"/><path d="M15 10.6h.01"/><path d="M10.5 5.8c0-1.4.6-2.4 1.5-3M13 5.9c.3-1.1 1-1.9 2-2.2"/><path d="M7.4 13.6c1.6 1.8 3.8 2 5.4.5M10 20v2M14 20v2"/>'),
 'egg':('#b45309','<path d="M12 21.5c4 0 7-3 7-7 0-5-3.5-12-7-12S5 9.5 5 14.5c0 4 3 7 7 7z"/><path d="M8.5 14c.2 2 1.5 3.5 3.3 3.9"/>'),
 'feed':('#a16207','<path d="M7 7h10l3 3.5V21H4V10.5z"/><path d="M8 7c0-2 1.8-4 4-4s4 2 4 4"/><path d="M12 11.5v6M9.5 13.5c1 .2 2 .8 2.5 2M14.5 13.5c-1 .2-2 .8-2.5 2"/>'),
 'water':('#0e7490','<path d="M12 2.8C8 8 5.5 11 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 11 16 8 12 2.8z"/><path d="M9 15c0 1.6 1.2 2.8 2.8 3"/>'),
 'thermo':('#b3261e','<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>'),
 'scale':('#1d4ed8','<path d="M4.5 20h15l-1.6-9H6.1z"/><path d="M12 6.5V3M8.5 6.5h7"/><path d="M12 11l2.2 3"/>'),
 'dead':('#b3261e','<circle cx="12" cy="12" r="9.5"/><path d="m8.5 8.5 7 7M15.5 8.5l-7 7"/>'),
 'rooster':('#b45309','<path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="m20 7 2 .5-2 .5"/><path d="M10 18v3"/><path d="M14 17.75V21"/><path d="M7 18a6 6 0 0 0 3.84-10.61"/>'),
 'clip':('#1b6b2f','<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>'),
 'money':('#a16207','<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'),
 'tag':('#c2410c','<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.41l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1"/>'),
 'cart':('#0f766e','<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>'),
 'steth':('#be123c','<path d="M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>'),
 'book':('#1d4ed8','<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'),
 'books':('#7c3aed','<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>'),
 'alarm':('#c2410c','<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M22 6l-3-3M6.38 18.7 4 21M17.64 18.67 20 21"/>'),
 'graph':('#1b6b2f','<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>'),
 'grain':('#a16207','<path d="M12 22V9"/><path d="M12 9c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4z"/><path d="M12 9c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z"/><path d="M12 15c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4z"/><path d="M12 15c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z"/>'),
 'phone':('#1b6b2f','<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>'),
 'tool':('#475569','<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>'),
 'duck':('#b45309','<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><path d="M16 8 2 22M17.5 15H9"/>'),
 'home':('#1b6b2f','<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>'),
 'chat':('#1d4ed8','<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z"/>'),
 'users':('#15803d','<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.2c2.8.2 4.5 2.1 4.5 5.3"/>'),
 'user':('#6d28d9','<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'),
 'cog':('#475569','<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
 'logout':('#b3261e','<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>'),
 'drumstick':('#c2410c','<ellipse cx="15" cy="9" rx="6.5" ry="5" transform="rotate(45 15 9)"/><path d="M11 13 5 19M4 17.5 5.5 19M6.5 20 5 18.5"/>'),
 'check':('#15803d','<circle cx="12" cy="12" r="9.5"/><path d="m8 12.5 3 3 5-6"/>'),
 'alert':('#b45309','<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'),
 'danger':('#b3261e','<circle cx="12" cy="12" r="9.5"/><path d="M12 7.5v5M12 16h.01"/>'),
 'inbox':('#94a3b8','<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>'),
 'wifioff':('#b45309','<path d="M2 2l20 20M8.5 16.4a5 5 0 0 1 7 0M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5.1A15 15 0 0 1 22 8.8M5 12.9a10 10 0 0 1 5.2-2.7M19 12.9a10 10 0 0 0-2.3-1.6M12 20h.01"/>'),
 'cloud':('#0e7490','<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/>'),
}
for k,(c,body) in LINE.items():
    if k not in ('inbox','wifioff','cloud','star','parcel'): continue
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{body}</svg>'
    imgs[k]='data:image/svg+xml,'+quote(svg,safe="/:=' ")
imgs['logo']='data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
imgs['farm']=uri(IC+'farm.jpg','jpeg')
rd=lambda f:open(HERE+f,encoding='utf-8').read()
js=rd('app.js')
# districts, zones and the disease guide come straight from the website's own data files, so they never drift apart
def site_data():
    code="const d=await import(process.argv[1]+'/districts.js'),z=await import(process.argv[1]+'/zones.js');console.log(JSON.stringify([d.DISTRICT_GROUPS,d.DISTRICTS,z.ZONES.map(x=>({id:x.id,bn:x.bn,div:x.division}))]))"
    out=subprocess.check_output(['node','--input-type=module','-e',code,os.path.abspath(HERE+'../src/data')],text=True)
    g,dl,z=json.loads(out)
    geo=rd('../src/data/geo.js');assert not re.search(r'^import ',geo,re.M)
    geo=re.sub(r'^export |^//.*\n','',geo,flags=re.M)
    dis=rd('../src/data/diseases.js');assert not re.search(r'^import ',dis,re.M)
    dis=re.sub(r'^export ','',dis,flags=re.M)
    j=lambda v:json.dumps(v,ensure_ascii=False)
    return f'const DISTRICT_GROUPS={j(g)},DISTRICTS={j(dl)},ZONES={j(z)};\n{geo}const DIS=(()=>{{\n{dis}\nreturn {{DISEASES,SYMPTOM_GROUPS,SYMPTOM_LABEL,diagnose,photoRank,askNext,rxOf,isEmergency,DISCLAIMER,MED_NOTE}}}})();\n'
def farm_data():
    calc=rd('../src/utils/farmCalc.js');assert not re.search(r'^import ',calc,re.M)
    calc=re.sub(r'^export ','',calc,flags=re.M)
    return f'const FARM=(()=>{{\n{calc}\nreturn {{VACCINES,GROWTH_REF,idealAt,DAILY_G,broodingFor,brooderFor,BIRD_TYPES,SPACE_PER_BIRD_SQFT,LAYER_LIGHT}}}})();\n'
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
# id, name and description of every farm tool, for the search: a new tool in FarmTools.jsx is found by itself
def tool_list():
    l=re.findall(r"\{ id: '(\w+)', label: '([^']+)', icon: \w+, desc: '([^']+)'",rd('../src/components/FarmTools.jsx'));assert len(l)>=12,'FarmTools.jsx: TOOLS not readable'
    return 'const FD_TOOLS='+json.dumps(l,ensure_ascii=False)+';\n'
modules=site_data()+farm_data()+rate_rules()+tool_list()+''.join(rd(f)+'\n' for f in ['farm.js','net.js','geo.js','avatar.js','rates.js','birdplan.js','birdguide.js','market.js','more.js','bookread.js','bookbroiler.js','bookart.js','bookpics.js','chat.js','chatask.js','community.js','piccom.js','interest.js','booksoc.js','wanted.js','chicks.js','order.js','medshop.js','shop.js','paidbook.js','videos.js','today.js','quiz.js','directory.js','network.js','people.js','find.js','chatsearch.js','board.js','admin.js','dm.js','weather.js','cloud.js','profile.js','drawer.js','newmark.js','polish.js','rateapp.js','ios.js','locate.js'])
def own_books():
    # ids of the books built into the app (same rule as booksoc.js): likes, comments and the reader count accept them without an admin entry
    out=[]
    for f in sorted(x for x in os.listdir(HERE) if re.match(r'book\w*\.js$',x)):
        src=rd(f);at=[m for m in re.finditer(r'^BKS\.(\w+)=\{',src,flags=re.M)]
        for i,m in enumerate(at):
            k=m[1]
            if k in ('winter','broiler'): continue
            assert re.fullmatch(r'[a-z0-9]{1,12}',k),f'book key {k}: only a-z and 0-9, at most 12'
            t=re.search(r'''[,{]"?t"?:(['"])(.+?)\1''',src[m.end()-1:at[i+1].start() if i+1<len(at) else None])
            assert t,f'book {k} has no title'
            d=re.search(r'''\bat:'(20\d\d-\d\d-\d\dT\d\d:\d\d\+06:00)' '''[:-1],src[m.end()-1:at[i+1].start() if i+1<len(at) else None])
            assert d,f"book {k}: write at:'YYYY-MM-DDTHH:MM+06:00', without it nobody sees that the book is new"
            out.append({'id':f"b-{k.ljust(6,'0')}-000001",'title':t[2],'at':d[1]})
    return out
open(os.path.join(HERE,'..','api','_ownBooks.js'),'w',encoding='utf-8').write('// written by app-src/build.py, do not edit: books built into the app\nexport const OWN_BOOKS = '+json.dumps(own_books(),ensure_ascii=False,indent=2)+';\n')
tpl=open(HERE+'app.tpl.html',encoding='utf-8').read().replace('url(@farm)',f'url({imgs["farm"]})').replace('@IMG',json.dumps(imgs))
def page(mods,t=tpl): return t.replace('@JS',js.replace('//@MODULES',mods))
OUT=os.path.join(HERE,'..','public','app','');os.makedirs(OUT,exist_ok=True)
headx='''<title>FosholNexa খামারি অ্যাপ</title>
<meta name="theme-color" content="#0f5223">
<meta name="robots" content="noindex">
<link rel="manifest" href="/app/manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="/app/icon-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="format-detection" content="telephone=no">
<meta name="apple-mobile-web-app-title" content="FosholNexa">
<script>(function(){var n=navigator,i=/iPad|iPhone|iPod/.test(n.userAgent)||(n.platform==='MacIntel'&&n.maxTouchPoints>1);if(i&&!window.FNApp){document.documentElement.classList.add('ios');document.querySelector('meta[name=viewport]').content='width=device-width, initial-scale=1, viewport-fit=cover'}})()</script>'''
t=tpl.replace('<title>FosholNexa অ্যাপ — টেস্ট ভার্সন</title>',headx);assert t!=tpl
html=page(modules+rd('pwa.js'),t);open(OUT+'index.html','w',encoding='utf-8').write(html)
for n in (180,192,512): logo.resize((n,n),Image.LANCZOS).save(OUT+f'icon-{n}.png')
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
  e.waitUntil((async () => {{
    // the chat is already on the screen: a notification would only repeat it
    // (not on an iPhone: Apple takes the permission away from an app that gets a push without showing it)
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Safari/.test(navigator.userAgent) && !/Chrom|Android|Edg/.test(navigator.userAgent));
    if (!apple && /^fn-chat/.test(d.tag || '') && (await self.clients.matchAll({{ type: 'window' }})).some((c) => c.visibilityState === 'visible')) return;
    await self.registration.showNotification(d.title || 'FosholNexa', {{ body: d.body || '', icon: '/app/icon-192.png', badge: '/app/icon-192.png', tag: d.tag || 'fn-chat', renotify: true, lang: 'bn', data: {{ url: d.url || '/app' }} }});
  }})());
}});
self.addEventListener('notificationclick', (e) => {{
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || '/app', self.location.origin);
  // rate notifications carry the website's address: open the app's own rate screen
  const tab = target.pathname === '/' && /^(doc|ready)$/.exec(target.searchParams.get('tab') || '');
  if (tab) {{ target.pathname = '/app'; target.search = ''; target.hash = `rates-${{tab[1]}}`; }}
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
