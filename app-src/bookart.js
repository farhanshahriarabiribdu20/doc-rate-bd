// ---------- বইয়ের আঁকা ছবি (SVG) ----------
// Own drawings for the books (owner, 27 Dec 2026: pictures wherever a farmer understands faster with one). No writing inside a drawing: the label is real text under it.
// Tile = 160 x 110. BA.<name>() returns the inside of the svg; block {pics:[[name,label,'y'|'n'|'']],h} in bookread.js shows them two in a row.
const BA=(()=>{
const K='#3f3a34',f1=n=>Math.round(n*10)/10;
const P=(d,f='none',s=K,w=1.6,x='')=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const E=(x,y,a,b,f,s=K,w=1.6)=>`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${a}" ry="${b}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const C=(x,y,r,f,s=K,w=1.6)=>E(x,y,r,r,f,s,w);
const R=(x,y,w,h,f,r=2,s=K,t=1.6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${t}"/>`;
const G=(x,y,s,b,flip)=>`<g transform="translate(${x} ${y}) scale(${flip?-s:s} ${s})">${b}</g>`;
const bg=c=>`<rect width="160" height="110" fill="${c}"/>`,B='#e8f2fb',W='#fdf3e3',N='#eaf7ee',D='#fdeeec';
const floor=(y=92,c='#d9b27a')=>`<rect y="${y}" width="160" height="${110-y}" fill="${c}"/>`+[8,31,52,77,99,121,146].map((x,i)=>P(`M${x} ${y+5+i%3*3}l7 -2`,'none','#a9803f',1.2)).join('');
const eye=(x,y,shut)=>shut?P(`M${x-2.5} ${y}q2.5 2 5 0`,'none',K,1.5):C(x,y,1.7,K,K,0);
// chick, feet at 0,0, looks right
const chick=(x,y,s=1,o={})=>G(x,y,s,P('M-4 -5V0h4M5 -5V0h4','none','#d98317',2)+''+E(-2,-13,14,10,o.pale?'#f3dc8b':'#ffd23f','#c98f10')+(o.navel?C(-1,-5,3.4,'#d9362b','#8e1d16',1.2):'')+P('M-9 -14q5 7 11 1','none','#c98f10',1.4)+(o.vent?E(-16,-11,5.5,5,'#efe9dc','#9a7b4a',1.2)+E(-17,-8,3,2.4,'#8a5a2b','none',0):'')+(o.down?C(11,-14,7.5,'#ffd23f','#c98f10')+P('M18 -15l6 5l-7 2z','#f08a24','#b95f0c',1.2)+eye(13,-15,1):C(9,-25,8.5,'#ffd23f','#c98f10')+P('M17 -27l7 3l-7 3z','#f08a24','#b95f0c',1.2)+eye(12,-26,o.shut))+(o.tear?P('M13 -21q3 4 0 6q-3 -2 0 -6','#5dade2','#1f6ba0',1)+P('M20 -20q2 3 0 4q-2 -1 0 -4','#5dade2','#1f6ba0',1):''),o.flip);
const lie=(x,y,s=1)=>G(x,y,s,E(0,-6,14,7,'#e9d58f','#a98a3c')+C(15,-5,6.5,'#e9d58f','#a98a3c')+P('M21 -5l6 1l-6 3z','#d9954a','#9a6224',1.2)+P('M13 -8l4 4M17 -8l-4 4','none',K,1.3)+P('M-12 -4l-8 2M-11 -2l-7 4','none','#c98317',1.8));
// hen, feet at 0,0, looks right. o: sick (fluffed, head low), open beak, twist neck, swell eye, belly, blue comb, foot, wings, tear
const hen=(x,y,s=1,o={})=>{const c=o.col||'#fff',L='#8b8b86',cb=o.blue?'#7a5fa8':'#e0342b';
 const legs=P('M-6 -14V-1M7 -14V-1M-11 0h9M2 0h9','none','#e08a1e',2.4)+(o.foot?C(-6,-5,4.5,'#f0a08c','#b83227',1.3)+C(7,-5,4.5,'#f0a08c','#b83227',1.3):'');
 const body=o.sick?[[-20,-24],[-14,-34],[-3,-38],[9,-35],[18,-26],[17,-16],[6,-11],[-8,-11],[-18,-15]].map(q=>C(q[0],q[1],8,'#e4e0d3','#8f8a78',1.4)).join('')+E(0,-24,19,14,'#e4e0d3','none',0):P('M-16 -30L-36 -48L-34 -22Z',c,L)+E(0,-26,23,o.belly?17:16,c,L)+(o.belly?E(3,-15,17,12,'#f2c9b4','#b8735a',1.4):'')+(o.wings?P('M-10 -34Q-32 -30 -38 -8Q-20 -9 -6 -20Z',c,L)+P('M12 -34Q34 -28 38 -6Q20 -9 8 -20Z',c,L):P('M-14 -28Q-4 -10 12 -24','none',L));
 let head;const H=(hx,hy)=>P(`M${hx-6} ${hy-6}q-1 -8 3 -5q1 -6 4 0q4 -5 4 4z`,cb,'#8e1d16',1.2)+C(hx,hy,8,o.sick?'#e4e0d3':c,L)+(o.open?P(`M${hx+7} ${hy-3}l9 -5l-5 6l5 6l-9 -3z`,'#f0a024','#a86a0c',1.2):P(`M${hx+7} ${hy-3}l9 3l-9 3z`,'#f0a024','#a86a0c',1.2))+P(`M${hx+6} ${hy+5}q5 3 1 7q-4 -2 -1 -7`,cb,'#8e1d16',1)+(o.swell?C(hx+1,hy-1,5,'#f2a08e','#b83227',1.3):'')+eye(hx+2,hy-1,o.sick||o.shut)+(o.tear?P(`M${hx+3} ${hy+4}q3 4 0 6q-3 -2 0 -6`,'#5dade2','#1f6ba0',1)+P(`M${hx+13} ${hy+4}q3 4 0 6q-3 -2 0 -6`,'#5dade2','#1f6ba0',1):'');
 if(o.twist)head=P('M12 -34Q30 -52 14 -58',"none",L,13)+P('M12 -34Q30 -52 14 -58','none',c,10)+G(4,-58,1,H(0,0),1);
 else if(o.sick)head=H(20,-20);
 else head=P('M8 -38L18 -54L28 -48L20 -28Z',c,'none',0)+P('M8 -39L15 -53M21 -26L29 -47','none',L)+H(22,-54);
 return G(x,y,s,legs+body+head,o.flip)};
const drop=(x,y,c='#5dade2',s=1)=>G(x,y,s,P('M0 -8Q7 1 0 5Q-7 1 0 -8',c,'#1f6ba0',1.2));
const poo=(x,y,c,e=K)=>E(x,y,11,4,c,e,1.2)+E(x+3,y-3,5,2.6,c,e,1);
const gas=(x,y,c='#8aa336')=>[0,10,20].map(d=>P(`M${x+d} ${y}q5 -6 0 -12q-5 -6 0 -12`,'none',c,2.6)).join('');
const ban=(x,y,r)=>C(x,y,r,'none','#d32f2f',4)+P(`M${x-r*.7} ${y-r*.7}L${x+r*.7} ${y+r*.7}`,'none','#d32f2f',4);
const sun=(x,y,r=11)=>[0,45,90,135,180,225,270,315].map(a=>{const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);return P(`M${f1(x+c*(r+3))} ${f1(y+s*(r+3))}L${f1(x+c*(r+8))} ${f1(y+s*(r+8))}`,'none','#f0a024',2.6)}).join('')+C(x,y,r,'#ffd23f','#e09a12');
const arr=(x,y,l,c='#1f6ba0')=>P(`M${x} ${y}h${l}m${l>0?-6:6} -5l${l>0?6:-6} 5l${l>0?-6:6} 5`,'none',c,2.6);
const thermo=(x,y,hot)=>R(x-4,y-34,8,30,'#fff',4)+P(`M${x} ${y-3}V${hot?y-28:y-12}`,'none',hot?'#d32f2f':'#1f6ba0',3)+C(x,y,7,hot?'#e2574c':'#5dade2');
const bulb=(x,y,on=1)=>(on?C(x,y,17,'#fff3b0','none',0):'')+R(x-4,y-14,8,7,'#8a8f98',1)+C(x,y,8.5,on?'#ffe14d':'#c9ccd1')+(on?P(`M${x-3} ${y}l3 -3l3 3`,'none','#c98f10',1.3):'');
const dome=(x,y,w=30)=>P(`M${x-w} ${y}Q${x-w*.7} ${y-22} ${x} ${y-22}Q${x+w*.7} ${y-22} ${x+w} ${y}Z`,'#c94f3d','#7d2418')+E(x,y,w*.45,3,'#ffd23f','#e09a12',1);
const heat=(x,y)=>[-14,0,14].map(d=>P(`M${x+d} ${y}q4 4 0 8q-4 4 0 8`,'none','#f08a24',2)).join('');
const shed=(x,y,w,h,o={})=>R(x,y-h,w,h,o.shut?'#a9b6bd':'#fffaf0',0)+(o.shut?[1,2,3,4].map(i=>P(`M${x+w*i/5} ${y-h}V${y}`,'none','#84939b',1.2)).join(''):o.cur?R(x+3,y-h*o.cur,w-6,h*o.cur-2,'#4a90c4',1,'#2b628c',1.2):'')+P(`M${x-10} ${y-h}L${x+w/2} ${y-h-24}L${x+w+10} ${y-h}Z`,'#a5674a','#5f3521')+P(`M${x} ${y}V${y-h}M${x+w} ${y}V${y-h}`,'none','#5f3521',3.4);
const vial=(x,y,c='#d6ecfa',cap='#1f6ba0',s=1)=>G(x,y,s,R(-7,-22,14,22,c,3)+R(-5,-28,10,6,cap,1)+R(-7,-15,14,8,'#fff',0,K,1));
const bellD=(x,y,s=1)=>G(x,y,s,P('M0 -44V-30','none','#7a7f87',2)+P('M-13 -8Q-11 -30 0 -30Q11 -30 13 -8Z','#e2574c','#8e1d16')+P('M-20 -8h40l-4 8h-32z','#5dade2','#1f6ba0'));
const feeder=(x,y,s=1)=>G(x,y,s,P('M-11 -30h22l3 20h-28z','#f0a024','#a86a0c')+P('M-20 -10h40l-4 9h-32z','#e08a1e','#a86a0c')+P('M-15 -9q5 -5 10 0q5 -5 10 0q5 -5 9 0','none','#8a5a2b',2));
const hf=(x,rim,s=1)=>P(`M${x} 0V${rim-20*s}`,'none','#7a7f87',2)+feeder(x,rim+10*s,s);
const sack=(x,y,s=1,c='#dcb878')=>G(x,y,s,P('M-15 0Q-19 -20 -11 -34L11 -34Q19 -20 15 0Z',c,'#7d5a28')+P('M-11 -34l-4 -7h30l-4 7z',c,'#7d5a28')+C(0,-16,6,'#a8772e','#7d5a28',1.2));
const man=(x,y,s=1,o={})=>G(x,y,s,P('M-5 -28L-6 -2M5 -28L6 -2','none','#2f4858',6)+P('M-11 -1h9M3 -1h9','none',o.boot||'#3b3b3b',5)+P('M-10 -54Q0 -60 10 -54L9 -26H-9Z',o.coat||'#2e8b57',K)+P('M-9 -52L-15 -34M9 -52L'+(o.arm||'16 -36'),'none',o.coat||'#2e8b57',5)+C(0,-66,8.5,'#c98d62')+P('M-8.5 -68Q-7 -77 0 -77Q7 -77 8.5 -68Q0 -72 -8.5 -68','#2b211b','#2b211b',1)+eye(-3,-66)+eye(3,-66)+P('M-3 -62q3 2 6 0','none',K,1.2)+(o.med?P('M0 -46v10M-5 -41h10','none','#d32f2f',3):''),o.flip);
const tree=(x,y)=>R(x-3,y-22,6,22,'#8a5a2b',1)+C(x,y-32,15,'#4f9d55','#2d6a35');
const box=(x,y,s=1)=>G(x,y,s,R(-22,-24,44,24,'#d2a06a',2,'#7d5328')+[-13,-4,5,14].map(d=>C(d,-9,2.4,'#7d5328','none',0)).join('')+C(-9,-28,6,'#ffd23f','#c98f10',1.3)+C(8,-28,6,'#ffd23f','#c98f10',1.3)+eye(-8,-29)+eye(9,-29)+P('M-3 -28l4 1l-4 2zM14 -28l4 1l-4 2z','#f08a24','#b95f0c',1));
const book=(x,y,s=1)=>G(x,y,s,R(-16,-40,32,40,'#fff',2)+[-31,-24,-17,-10].map(q=>P(`M-10 ${q}h20`,'none','#8aa0b0',2)).join(''));
const pen=(x,y)=>P(`M${x} ${y}l16 -18l5 4l-16 18l-6 2z`,'#f0a024','#a86a0c',1.3);
const ice=(x,y,s=1)=>G(x,y,s,R(-26,-26,52,26,'#bfe0f2',3,'#1f6ba0')+R(-29,-33,58,8,'#5dade2',2,'#1f6ba0')+P('M0 -20v14M-6 -17l12 8M6 -17l-12 8','none','#fff',2.4));
const ring=(x,y,a,b)=>E(x,y,a,b,'#f6e6c4','#8b5a2b',4)+C(x,y,5,'#f08a24','#b95f0c');
const dots=(l,s)=>l.map(q=>chick(q[0],q[1],s,{flip:q[2]})).join('');
const crate=(x,y,s=1)=>G(x,y,s,R(-30,-34,60,34,'#fff7e6',2,'#7d5328')+hen(-13,-2,.42)+hen(12,-2,.42)+[-20,-10,0,10,20].map(d=>P(`M${d} -34V0`,'none','#b07a3f',1.6)).join('')+P('M-30 -17h60','none','#b07a3f',1.6));
const truck=(x,y,s=1)=>G(x,y,s,P('M22 -34h16l12 14v14H22z','#f0a024','#a86a0c')+P('M27 -30h9l8 10H27z','#cfe8f7','#1f6ba0',1.2)+C(-26,-3,7,K,K)+C(34,-3,7,K,K)+C(-26,-3,2.6,'#ccc','none',0)+C(34,-3,2.6,'#ccc','none',0));
const A={
huddle:()=>bg(B)+floor()+thermo(142,60)+dots([[38,90],[60,92],[84,92,1],[104,90,1],[50,78],[72,76],[92,78,1],[72,64]],.95),
wet:()=>bg(W)+floor(76)+E(84,92,56,12,'#8a5f2c','#5f3f1a')+E(78,91,24,4.5,'#7db8dc','#1f6ba0',1.2)+bellD(78,82,1)+gas(118,76)+drop(48,70)+drop(104,76,'#5dade2',.8),
shut:()=>bg(D)+floor()+shed(28,92,104,50,{shut:1})+gas(58,86,'#d6e36a')+gas(88,86,'#d6e36a'),
gap:()=>bg(N)+floor()+shed(28,92,104,50,{cur:.66})+arr(22,50,-18)+arr(138,50,18)+dots([[60,91],[84,91],[106,91,1]],.6),
bulb:()=>bg(W)+floor()+P('M80 0V26','none',K,2)+bulb(80,40)+heat(80,54)+dots([[44,92],[72,95],[98,93,1],[122,94,1]],.9),
gasb:()=>bg(W)+floor()+P('M72 0V16','none',K,2)+dome(72,40,34)+heat(72,46)+R(126,50,22,42,'#d94f3f',7,'#8e1d16')+R(132,43,10,7,'#8a8f98',1)+P('M137 43Q136 20 100 26','none','#3b3b3b',2)+dots([[42,94],[68,96],[94,94,1]],.85),
stove:()=>bg(D)+floor()+P('M42 92Q44 66 58 64H92Q106 66 108 92Z','#a8643c','#5f3521')+P('M62 92Q64 76 75 76Q86 76 88 92Z','#3b2a20','#5f3521')+P('M66 92Q66 80 75 72Q74 82 80 80Q86 86 84 92Z','#ff8a1f','#d6471b')+P('M64 62q-7 -9 0 -18q7 -9 0 -18M84 62q-7 -9 0 -18q7 -9 0 -18','none','#7b7f85',4)+lie(134,92,.8),
hang:()=>bg(W)+floor()+P('M58 0V28M102 0V28','none','#7a7f87',2.4)+R(48,28,64,10,'#7a7f87',3)+bulb(80,48)+P('M80 66V88M75 71l5 -6l5 6M75 83l5 6l5 -6','none','#b83227',2.4)+chick(30,94,.8)+chick(130,94,.8,{flip:1}),
wire:()=>bg(D)+floor(84)+E(78,96,50,8,'#7db8dc','#1f6ba0')+P('M10 30Q50 34 58 60T100 88','none',K,3.4)+P('M96 66l12 10l-8 3l12 13l-22 -11l8 -3z','#ffd23f','#c98f10')+drop(66,52)+drop(130,72),
warmw:()=>bg(W)+floor()+bellD(66,92,1.25)+chick(112,93,1.15,{flip:1})+thermo(142,62,1)+P('M50 72q4 -5 0 -10M66 48','none','#f08a24',2),
coldw:()=>bg(B)+floor()+bellD(60,92,1.25)+R(78,78,10,10,'#e4f5ff',2,'#5dade2')+R(34,74,10,10,'#e4f5ff',2,'#5dade2')+chick(112,93,1.1,{shut:1,flip:1})+thermo(142,62),
tray:()=>bg(W)+floor(70)+P('M18 104L34 78H132L148 104Z','#fff','#9aa3a8')+[[48,86],[64,98],[82,90],[98,100],[112,86],[74,82],[126,96],[42,98]].map(q=>C(q[0],q[1],1.8,'#a8772e','none',0)).join('')+dots([[56,92],[88,98],[116,93,1]],1),
near:()=>bg(W)+floor()+P('M80 0V14','none',K,2)+dome(80,38,34)+heat(80,44)+feeder(34,94,.85)+bellD(128,94,.85)+dots([[68,95],[96,95,1]],.8),
eyed:()=>bg(N)+chick(66,100,2.6)+P('M112 22l22 -16l5 7l-22 16z','#5dade2','#1f6ba0')+P('M112 22l5 7l-11 7z','#d6ecfa','#1f6ba0')+drop(100,38,'#5dade2',.8)+E(142,6,9,7,'#e2574c','#8e1d16'),
vwat:()=>bg(N)+floor()+P('M50 50h60l-7 42H57z','#cfd8dc','#5b6b73')+E(80,50,30,6,'#8fd0ef','#1f6ba0')+G(112,34,1,`<g transform="rotate(-115)">${vial(0,0)}</g>`)+drop(84,38,'#5dade2',.8)+P('M52 50Q80 14 108 50','none','#5b6b73',2),
syr:()=>bg(N)+floor()+chick(58,94,1.9)+P('M96 70l30 -30l9 9l-30 30z','#d6ecfa','#1f6ba0')+P('M96 78L82 86M130 40l12 -12M136 22l12 12','none','#5b6b73',3),
cool:()=>bg(B)+floor()+vial(56,58,'#fff','#d32f2f',1)+vial(80,58,'#fff','#1f6ba0',1)+vial(104,58)+ice(80,92,1.35)+thermo(146,64),
note:()=>bg(N)+floor()+book(72,94,1.7)+pen(104,80)+vial(134,92),
snuf:()=>bg(D)+floor()+chick(72,96,2.4,{tear:1,shut:1})+thermo(142,62)+P('M28 36q-6 6 0 12M20 32q-8 10 0 20','none','#1f6ba0',2),
crd:()=>bg(D)+floor()+hen(66,96,1.3,{swell:1,tear:1,open:1})+P('M126 22q7 4 14 0M126 32q8 4 16 0','none','#7b7f85',2.4),
blood:()=>bg(D)+floor()+hen(88,94,1.4,{sick:1})+poo(38,97,'#c22a20','#7d1510')+poo(24,88,'#c22a20','#7d1510'),
gape:()=>bg(D)+floor()+chick(72,96,2.3,{shut:1})+P('M118 38l18 -9l-8 10l8 10z','#f08a24','#b95f0c')+[[30,30],[42,20],[22,46],[146,66]].map(q=>C(q[0],q[1],3,'#b9c7a0','#7c8a5e',1)).join(''),
vent:()=>bg(D)+floor()+chick(90,96,2.4,{vent:1,shut:1}),
dead:()=>bg(D)+floor()+lie(38,94,1.1)+lie(86,98,1.1)+lie(118,84,.95)+lie(52,80,.9),
ring1:()=>bg(W)+R(8,10,144,90,'#fbe9cd',3,'#c9a56b')+ring(80,56,28,22)+dots([[66,52],[94,54,1],[70,72],[92,74,1]],.5),
ring2:()=>bg(W)+R(8,10,144,90,'#fbe9cd',3,'#c9a56b')+ring(80,56,50,34)+dots([[52,50],[106,50,1],[56,72],[104,74,1],[80,40],[80,86]],.55),
ring3:()=>bg(N)+R(8,10,144,90,'#f6e6c4',3,'#8b5a2b',4)+C(80,56,5,'#f08a24','#b95f0c')+dots([[28,38],[58,34],[104,36,1],[136,40,1],[30,66],[126,66,1],[34,92],[66,94],[98,92,1],[132,94,1]],.62),
g1:()=>bg(W)+floor()+chick(76,96,1.3),
g2:()=>bg(W)+floor()+chick(76,96,1.8),
g3:()=>bg(W)+floor()+G(76,96,2.1,chick(0,0,1)+P('M-14 -16q8 8 17 1l-3 -7q-8 -2 -14 6','#fff','#8b8b86',1)),
g4:()=>bg(W)+floor()+hen(74,96,1.15),
off:()=>bg('#d5dbe6')+floor()+P('M80 0V20','none',K,2)+bulb(80,34,0)+ring(80,80,44,18)+dots([[62,80],[74,90],[88,82,1],[100,90,1],[80,74]],.6),
spare:()=>bg(N)+floor()+bulb(40,58)+R(78,56,56,36,'#4d5b66',4)+R(84,62,22,12,'#a7e08a',1)+C(120,68,5,'#e2574c')+P('M88 56v-6M124 56v-6','none',K,4)+P('M40 72Q44 92 78 84','none',K,2),
fog:()=>bg('#dfe6ea')+floor()+shed(36,92,88,46,{cur:.7})+[[4,40,60],[84,30,70],[0,60,44],[110,58,48],[20,20,54]].map(q=>P(`M${q[0]} ${q[1]}q${q[2]/4} -6 ${q[2]/2} 0t${q[2]/2} 0`,'none','#fff',5)).join(''),
sunc:()=>bg(N)+sun(134,24)+floor()+shed(20,92,92,48,{cur:.3})+arr(142,62,-22)+dots([[48,91],[74,91]],.5),
foot:()=>bg(N)+floor()+R(8,14,38,78,'#a5674a',1,'#5f3521')+C(39,56,2.4,'#ffd23f')+R(56,84,62,12,'#2f7fb5',3,'#174f75')+E(87,85,26,3.5,'#8fd0ef','#1f6ba0',1)+man(88,88,.98,{boot:'#2b6b3f'}),
nov:()=>bg(D)+floor()+R(8,14,38,78,'#a5674a',1,'#5f3521')+man(100,93,1,{coat:'#7b8794'})+ban(100,48,36),
iso:()=>bg(N)+floor()+hen(30,92,.75)+hen(60,96,.75,{flip:1})+[88,96].map(x=>P(`M${x} 34V98`,'none','#8b5a2b',3)).join('')+[44,58,72,86].map(y=>P(`M88 ${y}h8`,'none','#8b5a2b',2.4)).join('')+hen(126,95,1,{sick:1}),
twist:()=>bg(D)+floor()+hen(78,96,1.2,{twist:1,shut:1})+poo(28,96,'#4f9d55','#2d6a35'),
clean:()=>bg(B)+floor(92,'#c9d6dc')+shed(62,92,84,48)+man(24,94,.92,{arm:'18 -44'})+P('M42 54Q66 44 88 64M42 54Q64 52 82 76M42 54Q70 38 100 56','none','#5dade2',2.4),
lock:()=>bg(N)+floor()+shed(26,92,108,50,{shut:1})+R(66,62,28,24,'#ffc928',3,'#a87608')+P('M71 62v-7q0 -9 9 -9q9 0 9 9v7','none','#5b6b73',4)+C(80,74,3,K),
kit:()=>bg(N)+floor()+vial(50,64,'#fde3b8','#e08a1e',1.35)+vial(74,64,'#d6ecfa','#1f6ba0',1.35)+vial(98,64,'#dff2d8','#2e8b57',1.35)+vial(120,64,'#f9d9d6','#b83227',1.2)+R(34,56,96,38,'#fff',4,'#b83227',2)+P('M82 64v22M71 75h22','none','#d32f2f',6),
site:()=>bg('#dff0fb')+sun(18,20,8)+`<rect y="86" width="160" height="24" fill="#9ccc7a"/>`+P('M30 88L42 74H122L134 88Z','#c79a62','#7d5a28')+shed(50,74,64,32,{cur:.4})+tree(20,88)+arr(152,58,-24)+P('M134 104Q146 96 160 96','none','#e8dcc0',8),
trans:()=>bg('#dff0fb')+floor(94,'#9aa3a8')+truck(78,94,1.2)+box(38,82,.62)+box(76,82,.62)+P('M12 86V50Q56 36 101 50V56Q56 44 14 58','#3f7fb0','#1f4f73')+P('M18 82h84','none','#a86a0c',4),
sunbox:()=>bg(D)+sun(26,24)+floor()+box(70,94,1.2)+P('M118 14q-10 0 -9 9q0 8 9 8h22q9 0 9 -8q0 -8 -9 -8q-3 -7 -12 -6q-7 0 -10 5','#b8c6d0','#6d7f8b')+drop(118,46)+drop(132,54)+drop(144,46),
nip:()=>bg(B)+floor()+R(6,26,148,8,'#dfe6ea',3,'#5b6b73')+[34,80,126].map(x=>R(x-2.5,34,5,10,'#e2574c',1)).join('')+drop(80,54,'#5dade2',.7)+hen(52,95,.84)+hen(108,95,.84,{flip:1}),
bell:()=>bg(B)+floor()+bellD(80,88,1.4)+hen(32,95,.82)+hen(128,95,.82,{flip:1}),
pant:()=>bg(D)+sun(138,22)+floor()+hen(66,96,1.25,{wings:1,open:1})+P('M116 34q6 3 12 0M116 44q6 3 12 0','none','#e2574c',2.4),
fanh:()=>bg(N)+floor()+P('M34 92V54','none','#5b6b73',4)+C(34,40,23,'#fff','#5b6b73',2.6)+[0,120,240].map(a=>`<g transform="rotate(${a} 34 40)">${P('M34 40Q24 24 34 20Q44 24 34 40','#5dade2','#1f6ba0',1.2)}</g>`).join('')+arr(62,32,18)+arr(62,44,18)+hen(122,95,.95),
roof:()=>bg('#dff0fb')+sun(18,18,8)+floor()+shed(36,92,88,40)+P('M80 28V12M62 12h36','none','#5b6b73',3)+[[56,24],[66,32],[94,32],[104,24],[46,38],[114,38]].map(q=>drop(q[0],q[1],'#5dade2',.65)).join('')+hen(66,91,.5)+hen(96,91,.5),
feedc:()=>bg(W)+floor()+P('M0 60Q80 40 160 60V92H0Z','#f7c98a','none',0)+sun(130,54,12)+floor()+feeder(74,95,1.3)+hen(28,96,.85),
under:()=>bg(W)+floor(78)+E(80,92,40,11,'#8a5f2c','#5f3f1a')+bellD(80,86,1.4)+drop(52,82)+drop(110,84),
pick:()=>bg(W)+floor(80)+E(52,94,26,9,'#7a4f22','#5f3f1a')+P('M150 14L92 76','none','#8b5a2b',5)+P('M96 68L78 96L54 86Q60 70 84 60Z','#9aa3a8','#5b6b73')+E(66,80,12,6,'#7a4f22','#5f3f1a'),
rake:()=>bg(W)+floor(80)+P('M146 10L78 84','none','#8b5a2b',5)+P('M58 72L94 100M58 72l-8 10M67 79l-8 10M76 86l-8 10M85 93l-8 10','none','#5b6b73',3.4)+P('M20 96q10 -10 20 0M104 100q8 -8 16 0','none','#a9803f',2.4),
newl:()=>bg(N)+floor(88)+G(118,54,1,`<g transform="rotate(-70)">${sack(0,10,1.05)}</g>`)+P('M76 42Q66 60 62 88H88Q86 62 82 48Z','#e8c98e','#a9803f')+E(74,92,34,8,'#e8c98e','#a9803f'),
high:()=>bg(N)+floor()+P('M96 0V20','none','#7a7f87',2)+bellD(96,72,1.25)+hen(40,95,1.05)+P('M54 64H140','none','#b83227',2,'stroke-dasharray="5 4"'),
count:()=>bg(W)+floor()+P('M22 58h52l-6 34H28z','#8fa3ad','#4d5b66')+P('M34 58q4 -14 16 -10q10 -4 14 10','#fff','#8b8b86')+P('M22 58Q48 24 74 58','none','#4d5b66',2.4)+book(114,94,1.4)+pen(134,72),
bury:()=>bg('#e4f1dc')+shed(8,56,34,20)+arr(56,48,28,'#b83227')+arr(80,48,-28,'#b83227')+`<rect y="72" width="160" height="38" fill="#b98b52"/>`+P('M84 72Q86 104 108 104Q130 104 132 72Z','#6b4725','#4a2f16')+E(108,92,13,6,'#fff','#8b8b86')+P('M150 26L134 66','none','#8b5a2b',4)+P('M137 58l-12 6l3 14l13 -9z','#9aa3a8','#5b6b73'),
pond:()=>bg(D)+`<rect y="60" width="160" height="50" fill="#9ccc7a"/>`+E(80,84,60,18,'#7db8dc','#1f6ba0')+E(80,80,15,7,'#fff','#8b8b86')+C(96,78,5,'#fff','#8b8b86')+ban(80,56,34),
hand:()=>bg(B)+P('M0 24h66q10 0 10 10v8h-14v-6H0z','#9aa3a8','#5b6b73')+P('M66 48q-4 14 0 26M72 48q4 14 0 26','none','#5dade2',3)+P('M0 104Q30 104 44 84Q52 74 66 78L104 82Q112 84 110 90Q108 95 98 94L78 92Q88 98 80 104Q70 110 40 110H0Z','#d9a077','#8a5a3a')+P('M160 84Q134 82 118 72Q104 64 88 70L64 78Q58 82 64 86Q70 88 84 84L96 84Q104 98 128 104L160 106Z','#c98d62','#8a5a3a')+[[92,60],[104,68],[112,58],[56,64]].map(q=>C(q[0],q[1],5,'#fff','#5dade2',1.2)).join(''),
vetb:()=>bg(N)+floor()+man(118,95,1.08,{coat:'#fff',med:1,flip:1})+ice(48,94,1.15)+E(48,54,17,7,'#fff','#8b8b86')+C(66,52,5,'#fff','#8b8b86'),
vet:()=>bg(N)+floor()+man(112,95,1.08,{coat:'#fff',med:1,flip:1,arm:'18 -46'})+hen(46,95,1,{sick:1}),
navel:()=>bg(D)+floor()+chick(76,98,2.6,{navel:1,shut:1}),
weak:()=>bg(D)+floor()+hen(56,95,1.15,{sick:1})+chick(116,97,1.3,{down:1,pale:1}),
gumb:()=>bg(D)+floor()+hen(46,92,.95,{sick:1})+hen(98,95,1.05,{sick:1})+poo(142,99,'#fbfbf4','#9a9a86')+poo(16,99,'#fbfbf4','#9a9a86'),
cough:()=>bg(D)+floor()+hen(56,96,1.28,{open:1})+P('M110 18q8 5 0 12M120 14q12 9 0 20M130 10q16 13 0 28','none','#7b7f85',2.4)+drop(116,42,'#5dade2',.6)+drop(128,36,'#5dade2',.6),
asc:()=>bg(D)+floor()+hen(74,96,1.28,{belly:1,blue:1,shut:1}),
gout:()=>bg(D)+floor()+hen(82,96,1.28,{foot:1,shut:1})+poo(26,98,'#fbfbf4','#9a9a86'),
box:()=>bg(W)+floor()+box(80,94,1.7),
feed:()=>bg(W)+floor()+sack(56,94,1.4)+sack(104,94,1.4,'#c9d99a'),
night:()=>bg('#24344d')+C(134,22,11,'#f6eab8','none',0)+C(129,19,10,'#24344d','none',0)+[[20,18],[52,10],[88,24]].map(q=>C(q[0],q[1],1.4,'#fff','none',0)).join('')+floor(94,'#4d5b66')+truck(74,94,1.2)+R(8,82,92,5,'#a86a0c',1)+crate(32,82,.72)+crate(76,82,.72),
crate:()=>bg(N)+floor()+crate(80,94,1.7),
weigh:()=>bg(N)+floor()+R(26,84,84,8,'#5b6b73',2)+crate(66,84,1.05)+P('M112 90V38','none','#5b6b73',4)+C(112,30,16,'#fff','#5b6b73',2.4)+P('M112 30l7 -8','none','#d32f2f',2.4)+man(142,95,.8,{flip:1}),
// hanging feeders (book `feeder`): the rim height is the point of the picture, so hf() takes the rim's y
fdtray:()=>bg(W)+floor(66)+E(80,88,46,13,'#e2574c','#8e1d16',2)+E(80,86,38,9,'#d9b27a','#8a5a2b',1.2)+dots([[24,96],[50,78],[112,80,1],[138,98,1]],.95)+chick(80,106,.95),
fd7:()=>bg(W)+floor()+hf(80,76,1)+dots([[30,96],[54,99],[106,99,1],[132,95,1]],1),
fd14:()=>bg(W)+floor()+hf(48,72,.9)+hf(114,72,.9)+dots([[20,97],[80,98],[142,97,1]],1.25),
fdmore:()=>bg(N)+floor()+hf(28,64,.72)+hf(80,64,.72)+hf(132,64,.72)+hen(54,95,.62)+hen(106,95,.62,{flip:1}),
fdfew:()=>bg(D)+floor()+hf(80,62,.8)+hen(42,90,.72)+hen(118,90,.72,{flip:1})+hen(22,99,.72)+hen(56,102,.72)+hen(104,102,.72,{flip:1})+hen(138,99,.72,{flip:1}),
fdeven:()=>bg(N)+floor()+hf(44,60,.85)+hf(116,60,.85)+hen(18,96,.82)+hen(80,97,.82)+hen(142,96,.82,{flip:1}),
fdpush:()=>bg(D)+floor()+hf(40,60,.9)+hen(76,97,1.15,{flip:1,open:1})+hen(130,95,.62)+arr(108,34,24,'#b83227'),
fdh:()=>bg(N)+floor()+hf(114,54,1.15)+hen(48,95,1.12)+P('M10 54H92','none','#1b7a40',2.2,'stroke-dasharray="5 4"'),
fdl:()=>bg(D)+floor()+hf(112,86,1.15)+hen(46,95,1.12)+E(82,99,20,4,'#a8772e','#7d5a28',1)+[[68,104],[94,105],[106,102],[76,106]].map(q=>C(q[0],q[1],1.8,'#a8772e','none',0)).join(''),
low:()=>bg(W)+floor()+hen(48,95,1.1)+hen(118,95,.65),
};
return A})();
const bkPics=p=>`<div class="bkpics">${p.pics.map(([n,t,m])=>`<div class="${m==='n'?'bkno':m==='y'?'bkok':''}"><svg viewBox="0 0 160 110" aria-hidden="true">${BA[n]()}</svg>${m?`<em>${m==='y'?'✔':'✘'}</em>`:''}<b>${bkTx(t)}</b></div>`).join('')}</div>`;
