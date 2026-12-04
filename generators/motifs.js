// Generador de la biblioteca de motivos originales (coordenadas unitarias, y hacia abajo)
const K = 0.5522847, PI = Math.PI, cos = Math.cos, sin = Math.sin;
const clamp = (v,a,b)=>Math.min(b,Math.max(a,v));
function smooth(P, closed) { const n=P.length, out=[['M',P[0][0],P[0][1]]], g=i=>closed?P[(i%n+n)%n]:P[clamp(i,0,n-1)];
  for (let i=0,m=closed?n:n-1;i<m;i++){ const a=g(i-1),b=g(i),c=g(i+1),e=g(i+2); out.push(['C',b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]]); }
  if (closed) out.push(['Z']); return out; }
function poly(P, closed=true){ const out=[['M',P[0][0],P[0][1]]]; for(let i=1;i<P.length;i++) out.push(['L',P[i][0],P[i][1]]); if(closed) out.push(['Z']); return out; }
function circle(cx,cy,r){ const k=r*K; return [['M',cx+r,cy],['C',cx+r,cy+k,cx+k,cy+r,cx,cy+r],['C',cx-k,cy+r,cx-r,cy+k,cx-r,cy],['C',cx-r,cy-k,cx-k,cy-r,cx,cy-r],['C',cx+k,cy-r,cx+r,cy-k,cx+r,cy],['Z']]; }
function arc(cx,cy,r,a0,a1,move=true){ const n=Math.max(1,Math.ceil(Math.abs(a1-a0)/(PI/2)-1e-9)), d=(a1-a0)/n, k=4/3*Math.tan(d/4), out=[]; if(move) out.push(['M',cx+r*cos(a0),cy+r*sin(a0)]);
  for(let i=0;i<n;i++){ const a=a0+i*d,b=a+d; out.push(['C',cx+r*(cos(a)-k*sin(a)),cy+r*(sin(a)+k*cos(a)),cx+r*(cos(b)+k*sin(b)),cy+r*(sin(b)-k*cos(b)),cx+r*cos(b),cy+r*sin(b)]); } return out; }
function xf(cmds,m){ return cmds.map(c=>{ if(c[0]==='Z') return c; const o=[c[0]]; for(let i=1;i<c.length;i+=2) o.push(m[0]*c[i]+m[2]*c[i+1]+m[4], m[1]*c[i]+m[3]*c[i+1]+m[5]); return o; }); }
const rot=a=>[cos(a),sin(a),-sin(a),cos(a),0,0], tr=(x,y)=>[1,0,0,1,x,y], sc=(x,y=x)=>[x,0,0,y,0,0], FX=[-1,0,0,1,0,0], SWAP=[0,1,1,0,0,0];
function lens(x0,y0,x1,y1,w){ const L=Math.hypot(x1-x0,y1-y0), ux=(x1-x0)/L, uy=(y1-y0)/L, nx=-uy, ny=ux, h=w*1.333, a=L*0.3;
  return [['M',x0,y0],['C',x0+ux*a+nx*h,y0+uy*a+ny*h,x1-ux*a+nx*h,y1-uy*a+ny*h,x1,y1],['C',x1-ux*a-nx*h,y1-uy*a-ny*h,x0+ux*a-nx*h,y0+uy*a-ny*h,x0,y0],['Z']]; }
function parse(d){ const c=[], re=/([MLCZ])([^MLCZ]*)/g; let m; while((m=re.exec(d))){ const v=m[2].trim()?m[2].trim().split(/[\s,]+/).map(Number):[]; if(m[1]==='Z') c.push(['Z']); else if(m[1]==='C') for(let i=0;i+5<v.length;i+=6) c.push(['C',...v.slice(i,i+6)]); else for(let i=0;i+1<v.length;i+=2) c.push([i&&m[1]==='M'?'L':m[1],v[i],v[i+1]]); } return c; }
const ring=(n,fn)=>{ let o=[]; for(let i=0;i<n;i++) o=o.concat(xf(fn(i),rot(i*2*PI/n))); return o; };
const mir=c=>c.concat(xf(c,FX));
function flat(cmds){ const pts=[]; let last=null,start=null; for(const c of cmds){ if(c[0]==='M'){ last=start=[c[1],c[2]]; pts.push(last);} else if(c[0]==='L'){ last=[c[1],c[2]]; pts.push(last);} else if(c[0]==='C'){ const p=last; for(let i=1;i<=12;i++){ const t=i/12,u=1-t; pts.push([u*u*u*p[0]+3*u*u*t*c[1]+3*u*t*t*c[3]+t*t*t*c[5],u*u*u*p[1]+3*u*u*t*c[2]+3*u*t*t*c[4]+t*t*t*c[6]]);} last=[c[5],c[6]]; } } return pts; }
const lib=[]; const add=(id,name,cat,fill,cmds,o={})=>lib.push(Object.assign({id,name,cat,fill,cmds},o));

// ---- Palos
add('corazon','Corazón','Palos',1,parse('M0 .92C-.35 .6-1 .2-1-.36C-1-.72-.74-.95-.47-.95C-.24-.95-.07-.8 0-.58C.07-.8 .24-.95 .47-.95C.74-.95 1-.72 1-.36C1 .2 .35 .6 0 .92Z'.replace(/(\d)-/g,'$1 -').replace(/([MLCZ])-/g,'$1 -')));
add('pica','Pica','Palos',1,parse('M0 -1 C.3 -.62 1 -.26 1 .26 C1 .58 .76 .78 .5 .78 C.3 .78 .15 .68 .07 .52 C.1 .76 .2 .9 .38 .98 L-.38 .98 C-.2 .9 -.1 .76 -.07 .52 C-.15 .68 -.3 .78 -.5 .78 C-.76 .78 -1 .58 -1 .26 C-1 -.26 -.3 -.62 0 -1 Z'));
add('trebol','Trébol','Palos',1,[...circle(0,-.5,.44),...circle(-.52,.14,.44),...circle(.52,.14,.44),...circle(0,-.02,.28),...parse('M.07 .1 C.09 .58 .2 .86 .38 .98 L-.38 .98 C-.2 .86 -.09 .58 -.07 .1 Z')]);
add('diamante','Diamante','Palos',1,parse('M0 -1 C.2 -.6 .45 -.25 .72 0 C.45 .25 .2 .6 0 1 C-.2 .6 -.45 .25 -.72 0 C-.45 -.25 -.2 -.6 0 -1 Z'));

// ---- Rosetas y estrellas
add('roseta8','Roseta de 8','Rosetas',0,[...ring(8,()=>lens(0,-.24,0,-1,.2)),...circle(0,0,.16)]);
add('roseta12','Roseta de 12','Rosetas',0,[...ring(12,()=>parse('M0 -.34 C.17 -.52 .15 -.82 0 -1 C-.15 -.82 -.17 -.52 0 -.34 Z')),...circle(0,0,.26),...circle(0,0,.1)]);
add('estrella8','Estrella de 8','Rosetas',0,[...poly(Array.from({length:16},(_,i)=>{const a=i*PI/8,r=i%2?.52:1;return[r*sin(a),-r*cos(a)];})),...circle(0,0,.2)]);
add('destello','Destello','Rosetas',1,parse('M0 -1 C.07 -.3 .3 -.07 1 0 C.3 .07 .07 .3 0 1 C-.07 .3 -.3 .07 -1 0 C-.3 -.07 -.07 -.3 0 -1 Z'));
add('sol','Sol de rayos','Rosetas',0,[...ring(24,i=>poly([[0,-.42],[0,i%2?-.74:-1]],false)),...circle(0,0,.3)]);
add('rueda','Rueda','Rosetas',0,[...circle(0,0,1),...circle(0,0,.84),...circle(0,0,.2),...ring(8,()=>poly([[0,-.2],[0,-.84]],false))]);
add('estrella5','Estrella de 5','Rosetas',1,poly(Array.from({length:10},(_,i)=>{const a=i*PI/5,r=i%2?.42:1;return[r*sin(a),-r*cos(a)];})));
add('luna','Luna','Rosetas',1,[...arc(0,0,1,-52.4*PI/180,-307.6*PI/180),...arc(.4,0,.82,75.2*PI/180,284.8*PI/180,false),['Z']]);

// ---- Florales
add('hoja','Hoja','Florales',0,[...parse('M0 1 C-.75 .45 -.7 -.5 0 -1 C.7 -.5 .75 .45 0 1 Z M0 .8 L0 -.72'),...mir(parse('M0 .42 L-.36 .1 M0 .02 L-.4 -.28 M0 -.38 L-.27 -.62'))]);
add('hojacurva','Hoja curva','Florales',1,parse('M-.1 1 C-.9 .3 -.5 -.7 .25 -1 C.7 -.3 .6 .5 -.1 1 Z M-.02 .7 C-.1 .2 .05 -.4 .2 -.75 C-.05 -.4 -.25 .2 -.02 .7 Z'));
add('flor5','Flor de 5','Florales',0,[...ring(5,()=>smooth([[0,-.2],[.3,-.52],[.24,-.9],[0,-1],[-.24,-.9],[-.3,-.52]],true)),...circle(0,0,.17)]);
add('margarita','Margarita','Florales',0,[...ring(10,()=>lens(0,-.27,0,-1,.115)),...circle(0,0,.22),...circle(0,0,.08)]);
add('capullo','Capullo','Florales',0,[...parse('M0 -1 C.3 -.62 .3 -.12 0 .14 C-.3 -.12 -.3 -.62 0 -1 Z M0 .14 L0 1'),...mir(parse('M0 .14 C.46 .06 .62 -.38 .56 -.8 C.42 -.6 .32 -.46 .24 -.36 M0 .82 C.3 .64 .5 .42 .56 .16 C.3 .26 .1 .46 0 .82'))]);
add('ramita','Ramita','Florales',0,[...poly([[0,1],[0,-.62]],false),...lens(0,-.62,0,-1,.11),...mir([...lens(0,.55,.5,.18,.1),...lens(0,.1,.46,-.24,.095),...lens(0,-.32,.36,-.6,.085)])]);
add('trifolio','Trifolio','Florales',0,[...ring(3,()=>parse('M0 -.12 C.5 -.3 .52 -.86 0 -1 C-.52 -.86 -.5 -.3 0 -.12 Z')),...parse('M0 .1 C.05 .5 .15 .8 .3 1')]);

// ---- Volutas
const spiral=(cx,cy,r0,r1,turns,a0,N=44)=>Array.from({length:N+1},(_,i)=>{const t=i/N,a=a0+turns*2*PI*t,r=r0+(r1-r0)*t;return[cx+r*cos(a),cy+r*sin(a)];});
add('espiral','Espiral','Volutas',0,smooth(spiral(0,0,1,.1,2.25,PI/2),false));
{ const c=[-.5,.2], R=Math.hypot(c[0],c[1]), ae=Math.atan2(-c[1],-c[0]), s1=Array.from({length:37},(_,i)=>{const t=i/36,a=ae-1.6*2*PI*(1-t),r=.07+(R-.07)*Math.pow(t,.9);return[c[0]+r*cos(a),c[1]+r*sin(a)];});
  add('voluta','Voluta en S','Volutas',0,smooth(s1.concat(s1.slice(0,-1).reverse().map(p=>[-p[0],-p[1]])),false)); }
{ const a=smooth([[-.8,-.8],[-.45,-.9],[0,-.92],...spiral(.55,-.5,.42,.07,1.4,-PI/2,30)],false);
  add('esquina','Voluta de esquina','Volutas',0,[...a,...xf(a,SWAP),...lens(-.62,-.62,-.1,-.1,.12)]); }
add('lazo','Lazo','Volutas',0,smooth(Array.from({length:32},(_,i)=>{const t=i*2*PI/32,d=1+sin(t)*sin(t);return[cos(t)/d,1.25*sin(t)*cos(t)/d];}),true));
{ const s=spiral(.42,-.5,.42,.07,1.5,PI/2,30); add('gancho','Gancho','Volutas',0,smooth([[.0,1],[.02,.5],[.18,.1],...s.slice(1)],false)); }

// ---- Geométricos
add('flecha','Flecha','Geométricos',0,parse('M-1 0 L.94 0 M.56 -.3 L1 0 L.56 .3 M-1 0 L-.78 -.26 M-.78 0 L-.56 -.26 M-1 0 L-.78 .26 M-.78 0 L-.56 .26'));
add('cheuron','Cheurón doble','Geométricos',0,parse('M-.9 .1 L0 -.8 L.9 .1 M-.9 .78 L0 -.12 L.9 .78'));
add('rombos','Rombos anidados','Geométricos',0,[1,.66,.32].flatMap(r=>poly([[0,-r],[r*.72,0],[0,r],[-r*.72,0]])));
add('hexagonos','Hexágonos','Geométricos',0,[...[1,.62].flatMap(r=>poly(Array.from({length:6},(_,i)=>[r*sin(i*PI/3),-r*cos(i*PI/3)]))),...circle(0,0,.12)]);
add('cuadrifolio','Cuadrifolio','Geométricos',0,[...arc(.5,0,.5,-PI/2,PI/2),...arc(0,.5,.5,0,PI,false),...arc(-.5,0,.5,PI/2,3*PI/2,false),...arc(0,-.5,.5,PI,2*PI,false),['Z'],...circle(0,0,.18)]);
add('perla','Perla','Geométricos',0,[...circle(0,0,1),...circle(0,0,.62),...circle(0,0,.2)]);
add('nudo','Nudo cuadrado','Geométricos',0,[...poly([[-1,-.34],[.34,-.34],[.34,1],[-1,1]]),...poly([[-.34,-1],[1,-1],[1,.34],[-.34,.34]])]);

// ---- Cenefas (unidades que encajan al repetirse)
add('greca','Greca','Cenefas',0,parse('M1 .8 L-1 .8 L-1 -.8 L.6 -.8 L.6 .4 L-.2 .4 L-.2 -.2 L.2 -.2'),{raw:1,tw:2,th:0});
add('onda','Onda','Cenefas',0,parse('M-1 0 C-.64 -.9 -.36 -.9 0 0 C.36 .9 .64 .9 1 0'),{raw:1,tw:2,th:0});
add('feston','Festón','Cenefas',0,[...arc(0,0,1,PI,0),...arc(0,0,.62,PI,0)],{raw:1,tw:2,th:1,mode:'brick'});
add('zigzag','Zigzag','Cenefas',0,parse('M-1 .5 L-.5 -.5 L0 .5 L.5 -.5 L1 .5'),{raw:1,tw:2,th:0});
add('cuerda','Cuerda','Cenefas',0,[...lens(-.82,.5,.82,-.5,.3)],{raw:1,tw:1.1,th:0});
add('cadena','Cadena','Cenefas',0,[...arc(-.5,0,.5,PI/2,3*PI/2),['L',.5,-.5],...arc(.5,0,.5,-PI/2,PI/2,false),['Z'],...poly([[-.38,0],[.38,0]],false)],{raw:1,tw:1.5,th:0});

// ---- Marcos y cartelas
add('cinta','Cinta','Marcos',0,[...parse('M-.7 -.25 C-.3 -.38 .3 -.38 .7 -.25 L.7 .17 C.3 .04 -.3 .04 -.7 .17 Z'),...mir(parse('M.7 0 L1 .08 L.86 .27 L1 .46 L.52 .36 L.52 .11 M.52 .36 L.7 .17'))]);
add('cartela','Cartela','Marcos',0,parse('M-.75 -.65 L.75 -.65 C.75 -.512 .862 -.4 1 -.4 L1 .4 C.862 .4 .75 .512 .75 .65 L-.75 .65 C-.75 .512 -.862 .4 -1 .4 L-1 -.4 C-.862 -.4 -.75 -.512 -.75 -.65 Z'));
add('medallon','Medallón de cuentas','Marcos',0,[...circle(0,0,1),...circle(0,0,.8),...ring(24,()=>circle(0,-.9,.055))]);
add('escudo','Escudo','Marcos',0,parse('M-.8 -1 L.8 -1 L.8 -.1 C.8 .5 .4 .85 0 1 C-.4 .85 -.8 .5 -.8 -.1 Z M-.62 -.82 L.62 -.82 L.62 -.1 C.62 .38 .3 .66 0 .8 C-.3 .66 -.62 .38 -.62 -.1 Z'));
add('corona','Corona','Marcos',0,[...parse('M-.9 .62 L-1 -.42 L-.45 .08 L0 -.74 L.45 .08 L1 -.42 L.9 .62 Z M-.92 .36 L.92 .36'),...circle(-1,-.54,.1),...circle(0,-.86,.1),...circle(1,-.54,.1)]);
add('ovalo','Óvalo doble','Marcos',0,[...xf(circle(0,0,1),sc(.72,1)),...xf(circle(0,0,1),sc(.6,.88))]);

// normalizar: centrar y ajustar al cuadro unidad (salvo las unidades de cenefa)
const f4=v=>{ const x=Math.round(v*10000)/10000; return Object.is(x,-0)?'0':String(x); };
for (const m of lib) {
  if (!m.raw) { const p=flat(m.cmds), xs=p.map(q=>q[0]), ys=p.map(q=>q[1]), x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys), s=2/Math.max(x1-x0,y1-y0);
    const keep=Math.abs(x0+x1)<.06&&Math.abs(y0+y1)<.3 && ['Rosetas','Geométricos'].includes(m.cat);
    m.cmds=xf(m.cmds, keep?sc(1/Math.max(x1,-x0,y1,-y0)):[s,0,0,s,-(x0+x1)/2*s,-(y0+y1)/2*s]); }
  m.d=m.cmds.map(c=>c[0]==='Z'?'Z':c[0]+c.slice(1).map(f4).join(' ')).join('');
}
const fs=require('fs');
fs.writeFileSync('lib.json', JSON.stringify(lib.map(({id,name,cat,fill,d,tw,th,mode})=>Object.assign({id,name,cat,fill,d},tw?{tw,th}:{},mode?{mode}:{}))));
const cols=8, cell=150; let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${cols*cell}" height="${Math.ceil(lib.length/cols)*cell}" font-family="sans-serif" font-size="11"><rect width="100%" height="100%" fill="#fff"/>`;
lib.forEach((m,i)=>{ const x=(i%cols)*cell+cell/2, y=Math.floor(i/cols)*cell+cell/2-8;
  svg+=`<rect x="${x-56}" y="${y-56}" width="112" height="112" fill="none" stroke="#ddd"/><g transform="translate(${x} ${y}) scale(50)"><path d="${m.d}" fill="${m.fill?'#1f3a93':'none'}" stroke="${m.fill?'none':'#1f3a93'}" stroke-width=".05" stroke-linecap="round" stroke-linejoin="round"/></g><text x="${x}" y="${y+72}" text-anchor="middle">${m.name} · ${m.cat}</text>`; });
fs.writeFileSync('sheet.svg', svg+'</svg>');
console.log(lib.length,'motivos', fs.statSync('lib.json').size,'bytes');
