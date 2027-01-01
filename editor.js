// Editor de niveles. Dibuja sobre un solo lienzo con las piezas del juego (window.MOTOR) y prueba con el mismo motor.
// Una pantalla es { g: épocas (1 a 4), d: 10 filas de 30 letras }: la parte que se ve, sin los bordes. Un nivel son una o dos pantallas. Ver docs/editor.md
{
const M=window.MOTOR,AN=30,AL=10,CLAVE='generaciones-editor';
// ----- El nivel como dato -----
// A a D: dónde arranca cada personaje (A, el más joven); las letras que siguen, varios en el mismo lugar. 1 a 4: la estrella de cada uno. m: bomba que explota sola
const GRUPOS='ABCDEFGHIJKNOPQ',MASC=[1,2,4,8,3,5,6,7,9,10,11,12,13,14,15],quienes=c=>MASC[GRUPOS.indexOf(c)]||0,grupo=m=>m?GRUPOS[MASC.indexOf(m)]:'.';
const LIBRES='.#^zWZLukbmsch1234'+GRUPOS,PISO='.#^zWuL',TRAMOS=M.tramos;
const vacio=()=>({g:1,d:Array.from({length:AL},(_,y)=>y==AL-1?'#'.repeat(AN):y==AL-2?'..A'+'.'.repeat(AN-6)+'1..':'.'.repeat(AN))});
const cara=c=>c>='A'&&c<='D',gi=c=>cara(c)?c.charCodeAt(0)-65:+c-1;// a qué personaje pertenece una pieza de arranque o una estrella
const huella=n=>n.g+'|'+n.d.join('');
const conEstrella=n=>/[1-4]/.test(n.d.join(''));
const huecos=n=>n.d.flatMap((f,y)=>[...f.matchAll(/u+/g)].map(m=>[m.index,y,m[0].length]));
function valido(n){if(!n||typeof n!='object'||![1,2,3,4].includes(n.g)||!Array.isArray(n.d)||n.d.length!=AL)return false;
 for(let y=0;y<AL;y++){const f=n.d[y];if(typeof f!='string'||f.length!=AN)return false;for(const c of f)if(!(y==AL-1?PISO:LIBRES).includes(c))return false}
 const t=n.d.join('');let q=0;for(const c of t){const m=quienes(c);if(q&m)return false;q|=m}if(!(q&1)||q>>n.g)return false;
 for(const c of '1234'){const v=t.split(c).length-1;if(v>1||v&&+c>n.g)return false}
 return huecos(n).length<=TRAMOS}
// lo que recibe el motor: 32 x 18 con bordes. Lo macizo que toca el techo sigue hacia arriba. H: lo que dejó la pantalla anterior
function motor(n,H){const mina=[],A=[];n.d.forEach((f,y)=>[...f].forEach((c,x)=>{for(let i=0;i<4;i++)if(quienes(c)>>i&1)A[i]=[x+1,y+8]}));
 const F=n.d.map((f,y)=>[...f].map((c,x)=>{if(c=='m'){mina.push([x+1,y+8]);return 'b'}return quienes(c)?'.':c>='1'&&c<='4'?String(n.g-gi(c)):c}).join(''));
 const alto='#'+[...F[0]].map(c=>'#ZW'.includes(c)?c:'.').join('')+'#',r=['#'.repeat(32)];while(r.length<8)r.push(alto);for(const f of F)r.push('#'+f+'#');
 const l={id:'propio',n:' ',g:n.g,r,ini:[]};for(let k=1;k<=n.g;k++)l.ini[k]=A[n.g-k]||A[0];if(mina.length)l.mina=mina;if(H){l.h='previa';l.d=H}return l}
// un nivel del juego, como pantalla del editor. Un puente armado se escribe como tabla: el juego lo vuelve a tender
function copia(l){const t=l.r.join('');return{g:l.g,d:l.r.slice(8).map((f,j)=>[...f.slice(1,31)].map((c,x)=>{
 if(c=='S'){let m=0;for(let k=1;k<=l.g;k++)if(!t.includes(4+k))m|=1<<l.g-k;return grupo(m)}
 return c>='5'&&c<='8'?'ABCD'[l.g+4-c]:c>='1'&&c<='4'?String(l.g-c+1):c=='b'&&(l.mina||[]).some(m=>m[0]==x+1&&m[1]==j+8)?'m':c=='='?'z':c}).join(''))}}
const JUEGO=M.niveles.map(copia);
const letra=(n,x,y)=>n.d[y][x];
function escribir(n,cs){const F=n.d.map(f=>[...f]);for(const [x,y,c] of cs)F[y][x]=c;return{g:n.g,d:F.map(f=>f.join(''))}}
// si un puente se corta en más tramos de los que admite el juego, quedan los más largos
function puentes(n){const q=[];for(const [x,y,l] of huecos(n).sort((a,b)=>b[2]-a[2]).slice(TRAMOS))for(let i=0;i<l;i++)q.push([x+i,y,'.']);return q.length?escribir(n,q):n}
// pone una pieza. Devuelve la misma pantalla si ahí no puede ir
function poner(n,c,x,y){const a=letra(n,x,y),m=quienes(c),q=[];if(a==c||!(y==AL-1?PISO:LIBRES).includes(c))return n;
 if(m){if(quienes(a)&m)return n;n.d.forEach((f,j)=>[...f].forEach((e,i)=>{if(quienes(e)&m)q.push([i,j,grupo(quienes(e)&~m)])}));return puentes(escribir(n,[...q,[x,y,grupo(quienes(a)|m)]]))}
 if(quienes(a)&1)return n;
 if(c>='1'&&c<='4')n.d.forEach((f,j)=>{const i=f.indexOf(c);if(i>=0)q.push([i,j,'.'])});
 if(c=='u'){const T=huecos(n),pega=T.some(([X,Y,l])=>Y==y&&(x==X-1||x==X+l));if(!pega&&T.length>=TRAMOS){const [X,Y,l]=T[0];for(let i=0;i<l;i++)q.push([X+i,Y,Y==AL-1?'#':'.'])}}
 return puentes(escribir(n,[...q,[x,y,c]]))}
const borrar=(n,x,y)=>{const a=letra(n,x,y);return '.A'.includes(a)?n:puentes(escribir(n,[[x,y,quienes(a)&1?'A':'.']]))};
function epocas(n,g){const q=[];n.d.forEach((f,y)=>[...f].forEach((c,x)=>{const m=quienes(c);if(m>>g)q.push([x,y,grupo(m&(1<<g)-1)]);else if(c>='1'&&c<='4'&&+c>g)q.push([x,y,'.'])}));return{...escribir(n,q),g}}
// ----- Un área: { x, y, w, h } -----
const recorre=(S,f)=>{for(let j=0;j<S.h;j++)for(let i=0;i<S.w;i++)f(S.x+i,S.y+j,i,j)};
const recorte=(n,S)=>n.d.slice(S.y,S.y+S.h).map(f=>f.slice(S.x,S.x+S.w));
const unica=c=>quienes(c)||c>='1'&&c<='4',suelta=c=>c=='goma'||unica(c);
// lleva lo que hay en S a otro lugar; con copia, deja también el original (los personajes y sus estrellas no se repiten). Lo vacío no tapa nada. Null si ahí no entra
function llevar(n,S,x,y,copia){const R=recorte(n,S),F=n.d.map(f=>[...f]);if(x<0||y<0||x+S.w>AN||y+S.h>AL)return null;if(!copia)recorre(S,(a,b)=>{F[b][a]='.'});let mal=0;
 recorre({...S,x,y},(a,b,i,j)=>{const c=R[j][i],hay=F[b][a];if(c=='.'||copia&&unica(c))return;if(quienes(c)){F[b][a]=grupo(quienes(c)|quienes(hay));return}if(quienes(hay)&1)mal=1;F[b][a]=c});
 const v=mal?null:puentes({g:n.g,d:F.map(f=>f.join(''))});return v&&valido(v)?v:null}
const espejar=(n,S)=>{const R=recorte(n,S),q=[];recorre(S,(a,b,i,j)=>q.push([a,b,R[j][S.w-1-i]]));return puentes(escribir(n,q))};
const llenar=(n,S,c)=>{recorre(S,(a,b)=>{n=poner(n,c,a,b)});return n},vaciar=(n,S)=>{recorre(S,(a,b)=>{n=borrar(n,a,b)});return n};
// ----- Guardado: todo queda en este dispositivo -----
let D={mios:[],otros:[],visto:0,mano:0,guia:0,luz:0},GU=null;// GU: la guía en curso; luz: ya se mostró que el editor se habilitó
const suena=(...a)=>{if(!GU)M.suena(...a)};
// un nivel guardado: { p: una o dos pantallas { g, d, w, r, v }, h: { k, H }, a y r: lo que se puede deshacer y rehacer, u: orden en que se abrió }. w: la pantalla tal como se ganó, r: la partida con la que se ganó y v: la versión del juego que la comprobó. h: lo que quedó de la primera, para la segunda
const PARTIDA=/^([a-p]\d+|[TXN]\d)+$/;
const limpio=v=>{const p=v&&Array.isArray(v.p)?v.p:[v];if(!p.length||p.length>2||!p.every(valido))return null;const n={p:p.map(({g,d,w,r,v})=>({g,d,w:typeof w=='string'?w:'',...typeof r=='string'&&PARTIDA.test(r)?{r,v:+v||0}:{}}))};if(v.h&&typeof v.h.k=='string'&&v.h.H&&['t','s','b','g'].every(q=>Array.isArray(v.h.H[q])))n.h=v.h;for(const q of ['a','r'])n[q]=(Array.isArray(v[q])?v[q]:[]).filter(e=>e&&Array.isArray(e.p)&&e.p.length<3&&e.p[e.J]&&e.p.every(valido));n.u=+v.u||0;return n};
try{const v=JSON.parse(localStorage.getItem(CLAVE));if(v)for(const k of ['mios','otros'])D[k]=(Array.isArray(v[k])?v[k]:[]).map(limpio).filter(Boolean);D.visto=v&&v.visto?1:0;D.luz=v&&v.luz?1:0;D.mano=v&&v.mano?1:0;D.guia=v&&v.guia?1:0}catch(e){}
// los últimos cuatro niveles que se abrieron recuerdan sus pasos aunque se cierre el juego
function guardar(){if(GU)return;const v=D.mios.map(t=>t.u||0).sort((a,b)=>b-a)[3]||0;for(const t of D.mios)if((t.u||0)<v){t.a=[];t.r=[]}try{localStorage.setItem(CLAVE,JSON.stringify(D))}catch(e){}}
// cambiar una pantalla después de ganarla la vuelve a cerrar; la segunda depende también de la primera
const clave=(t,j)=>t.p.slice(0,j+1).map(huella).join('/'),ganado=(t,j)=>t.p[j].w==clave(t,j),entero=t=>t.p.every((n,j)=>ganado(t,j));
const herencia=(t,j)=>j&&t.h&&t.h.k==clave(t,0)?t.h.H:null;
// ----- La partida -----
// Se anota lo que se apretó en cada cuadro: una letra por combinación (a a p) y cuántos cuadros duró; T cambia de época, X la reinicia, N reinicia todo.
// El motor da siempre lo mismo con lo mismo, así que alcanza para verla otra vez y para comprobarla
let P=null;// { n, H: pantalla y herencia, t: la partida, desde, ve: repite una partida, ras: rastros }
const nueva=(n,H,mas)=>({n,H,t:[],c:'',l:0,ras:new WeakMap(),inis:[],usado:new Set(),g:[],...mas});
const cierre=p=>{if(p.l)p.t.push(p.c+p.l);p.l=0;p.c=''};
M.anota=(e,k)=>{if(!P)return;if(P.ve){if(!P.dicta){P.ve=null;P.desde=1}return}cierre(P);P.t.push(e+k)};
M.cuadro=()=>{if(!P)return;const {K,KP}=M;
 if(P.ve){P.dicta=1;for(;;){if(P.quedan){P.quedan--;break}const m=P.ve[P.i++];if(!m){P.c='a';break}if(m[0]=='T')M.setAct(+m[1]);else if(m[0]=='X')M.reiniciar(+m[1]);else if(m[0]=='N')M.reiniciarNivel();else if(m[0]=='U')M.deshacer();else{P.c=m[0];P.quedan=+m.slice(1)}}P.dicta=0;const b=P.c.charCodeAt(0)-97;K.l=b&1;K.r=b>>1&1;K.j=b>>2&1;KP.j=b>>3&1}
 else{const c=String.fromCharCode(97+(K.l?1:0)+(K.r?2:0)+(K.j?4:0)+(KP.j?8:0));if(c!=P.c)cierre(P);P.c=c;P.l++}
 // por dónde anduvo cada uno en su último intento: reiniciar una época empieza otro
 const e=M.E[M.act],b=M.PL[M.act];let r=P.ras.get(e);if(!r)P.ras.set(e,r=[]);const u=r[r.length-1];if(!u||Math.abs(u[0]-b.x)+Math.abs(u[1]-b.y)>=2)r.push([b.x,b.y]);P.ult=[M.E,M.PL];
 // lo que en alguna época dejó de estar como se dibujó, se usó
 M.grids.slice(0,P.n.g+1).forEach((g,k)=>{if(g&&g!=P.g[k]){P.g[k]=g;P.n.d.forEach((f,j)=>{for(let i=0;i<AN;i++)if('kbmscZu'.includes(f[i])&&g[j+8][i+1]!=(f[i]=='m'?'b':f[i]))P.usado.add(i+','+j)})}})};
// lo que se dibujó y nunca se usó. Una reja o un puente usados en parte cuentan enteros
function sobra(p){const q=[],R=p.n.d;R.forEach((f,j)=>[...f].forEach((c,i)=>{if('kbmsc'.includes(c)&&!p.usado.has(i+','+j))q.push([i,j])}));
 for(let i=0;i<AN;i++){const v=[];R.forEach((f,j)=>{if(f[i]=='Z')v.push([i,j])});if(v.length&&!v.some(z=>p.usado.has(z+'')))q.push(...v)}
 for(const [x,y,l] of huecos(p.n)){const v=Array.from({length:l},(_,i)=>[x+i,y]);if(!v.some(z=>p.usado.has(z+'')))q.push(...v)}return q}
// repite una partida sin mostrarla. Devuelve lo que sobró, o null si no se gana
function repetir(n,H,t){const a=P;P=nueva(n,H,{ve:t.match(/[a-zA-Z]\d+/g),i:0,quedan:0,c:'a'});try{return M.callado(()=>{M.cargar(motor(n,H));M.arranca();for(let f=0;f<90000&&M.state=='play'&&(P.i<P.ve.length||P.quedan||f%240);f++)M.update();return M.state=='win'?sobra(P):null})}finally{M.K.l=M.K.r=M.K.j=M.KP.j=0;P=a}}
// si el juego cambió desde que se ganó, la partida se repite: si ya no alcanza, hay que volver a ganarlo
const VERSION=(()=>{let h=7;for(const s of document.scripts||[])if(!s.src)for(const c of s.textContent)h=Math.imul(h,31)+c.charCodeAt(0)|0;return h})();
function comprobar(){for(const s of ['mios','otros'])for(const t of D[s])for(let j=0;j<t.p.length;j++){const n=t.p[j];if(!n.r||n.v==VERSION||!ganado(t,j))continue;if(repetir(n,herencia(t,j),n.r))n.v=VERSION;else{n.w='';delete n.r;delete n.v}guardar();return true}return false}
// ----- Avisos: lo que seguro no anda. Cada uno, dónde y qué le falta -----
function avisos(n,H){const q=[],t=n.d.join(''),gr=M.cargar(motor(n,H)).map(f=>[...f]),hay=c=>t.includes(c),rompe=hay('b')||hay('m');// una reja sin llave ya avisa por sí sola: la estrella de atrás no repite el aviso
 n.d.forEach((f,j)=>[...f].forEach((c,i)=>{const X=i+1,Y=j+8,g=gr[Y][X];
  if(c=='Z'&&g=='Z'&&!hay('k')&&(j==AL-1||n.d[j+1][i]!='Z'))q.push([i,j,'k']);
  if(c=='h'&&!M.solidC(gr[Y+1]&&gr[Y+1][X]))q.push([i,j,'#']);
  if('kbcs'.includes(c)&&g!=c)q.push([i,j,'#']);
  const m=quienes(c);if(m){let y=Y;while(y<17&&!M.solidC(gr[y+1][X])&&gr[y+1][X]!='^'&&gr[y+1][X]!='L')y++;if(y==17||gr[y+1][X]=='^')q.push([i,j,'#'])}}));
 // un puente puede quedar a medias y pasarse de un salto (hasta 4 casilleros)
 const tablas=4*(t.split('c').length-1);for(const [x,y,l] of huecos(n))if(!tablas||l-tablas*n.g>4)q.push([x+(l>>1),y,'c'])
 // la estrella encerrada: ni rompiendo madera, abriendo rejas o esquivando se llega desde donde arranca
 const ini=motor(n).ini;for(let k=1;k<=n.g;k++){const e=String(n.g-k+1),j=n.d.findIndex(f=>f.includes(e));if(j<0)continue;const V=new Set(),C=[ini[k]];while(C.length){const [x,y]=C.pop(),c=(gr[y]||[])[x];if(x<1||x>30||y<1||y>17||V.has(x+','+y)||c=='#'||(c=='W'||c=='z')&&!rompe)continue;V.add(x+','+y);C.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])}
  const i=n.d[j].indexOf(e);if(!V.has((i+1)+','+(j+8)))q.push([i,j,'ABCD'[n.g-k]])}
 return q}
// ----- Archivo -----
const aTexto=t=>JSON.stringify({juego:'generaciones',v:1,p:t.p.map(({g,d})=>({g,d}))},null,1);
function deTexto(t){try{if(typeof t!='string'||t.length>8000)return null;const o=JSON.parse(t);if(!o||o.juego!='generaciones'||o.v!==1||!Array.isArray(o.p))return null;const n=limpio({p:o.p.map(n=>n&&{g:n.g,d:n.d})});return n&&n.p.every(conEstrella)?{p:n.p}:null}catch(e){return null}}
// todos los propios en un archivo. Al traerlo se suman los que falten; vuelven ganados solo si su partida todavía gana
const aRespaldo=()=>JSON.stringify({juego:'generaciones',v:1,todos:D.mios.map(({p,h})=>({p,h}))});
function deRespaldo(t){try{if(t.length>4e6)return null;const o=JSON.parse(t);if(!o||o.juego!='generaciones'||o.v!==1||!Array.isArray(o.todos)||!o.todos.length||o.todos.length>500)return null;const v=o.todos.map(limpio).filter(Boolean);
 for(const n of v){n.a=[];n.r=[];n.u=0;n.p.forEach((q,j)=>{if(ganado(n,j)&&q.r&&repetir(q,herencia(n,j),q.r))q.v=VERSION;else{q.w='';delete q.r;delete q.v}})}return v.length?v:null}catch(e){return null}}
function nombre(n){let h=7;for(const c of clave(n,1))h=Math.imul(h,31)+c.charCodeAt(0)|0;return 'nivel-'+(h>>>0).toString(36)+'.txt'}
// ----- Link -----
// El nivel viaja en la dirección, después de #n=, que el navegador no manda a ningún lado. Una letra de versión, los datos de a 6 bits y dos de control, siempre letra o número: así un mensaje no corta el final.
// Por pantalla: épocas (2 bits) y tramos por filas. Tramo: 0, sigue igual que la fila de arriba (la primera, vacía; la última, piso), o 1 y la pieza (6 bits); después el largo, en Elias gamma.
// Los links mandados tienen que abrir siempre: en ALFA solo se suma al final, y otro formato lleva otra letra
const ALFA='.#^zWZLukbmsch1234ABCDEFGHIJKNOPQ',B64='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const control=t=>{let h=11;for(const c of t)h=Math.imul(h,31)+c.charCodeAt(0)|0;h=(h>>>0)%3844;return B64[h/62|0]+B64[h%62]};
const arriba=(F,i)=>i<AN?'.':i>=AN*(AL-1)?'#':F[i-AN];
function aCodigo(t){let b=String(t.p.length-1);const num=(v,n)=>{b+=v.toString(2).padStart(n,'0')};
 for(const {g,d} of t.p){num(g-1,2);const F=d.join('');for(let i=0;i<F.length;){let a=0,c=0;while(i+a<F.length&&F[i+a]==arriba(F,i+a))a++;while(F[i+c]==F[i])c++;const l=Math.max(a,c);if(a>=c)b+='0';else{b+='1';num(ALFA.indexOf(F[i]),6)}const x=l.toString(2);b+='0'.repeat(x.length-1)+x;i+=l}}
 let s='a';for(let i=0;i<b.length;i+=6)s+=B64[parseInt(b.slice(i,i+6).padEnd(6,'0'),2)];return s+control(s)}
function deCodigo(s){try{if(typeof s!='string'||s.length>1200||s[0]!='a'||control(s.slice(0,-2))!=s.slice(-2))return null;let b='',k=0;for(const c of s.slice(1,-2)){const v=B64.indexOf(c);if(v<0)return null;b+=v.toString(2).padStart(6,'0')}
 const num=n=>{if(k+n>b.length)throw 0;const v=parseInt(b.slice(k,k+n),2);k+=n;return v},p=[];for(let j=num(1);j>=0;j--){const g=num(2)+1,F=[];while(F.length<AN*AL){const c=num(1)?ALFA[num(6)]:'';let z=0;while(!num(1))z++;if(z>8)return null;let l=z?1<<z|num(z):1;if(F.length+l>AN*AL)return null;while(l--)F.push(c||arriba(F,F.length))}p.push({g,d:Array.from({length:AL},(_,y)=>F.slice(y*AN,y*AN+AN).join(''))})}
 const n=limpio({p});return n&&n.p.every(conEstrella)?{p:n.p}:null}catch(e){return null}}
const link=t=>location.href.split(/[?#]/)[0]+'#n='+aCodigo(t);
// el menú del teléfono; donde no hay, queda copiado y el botón lo muestra un momento; si tampoco se puede, un archivo
let COPIADO=0;function compartir(n){const url=link(n),archivo=()=>bajar(new File([aTexto(n)],nombre(n),{type:'text/plain'})),copia=()=>{const c=navigator.clipboard;if(!c||!c.writeText){archivo();return}c.writeText(url).then(()=>{COPIADO=ahora()+2000;pulsar('enviar',2000);suena('llave',1)},archivo)};
 if(navigator.share)navigator.share({url}).catch(e=>{if(!e||e.name!='AbortError')copia()});else copia()}
// abrir uno: entra derecho a jugarlo, también quien no terminó el juego; al salir, si todavía no tiene el editor, va al menú
const enLink=()=>{const m=typeof location=='object'&&/#n=([\w-]+)/.exec(location.hash||'');return m&&deCodigo(m[1])};
function recibido(n){let i=D.otros.findIndex(o=>clave(o,1)==clave(n,1));if(i<0){D.otros.unshift(n);i=0;guardar()}jugar('otros',i,0)}
function mandar(t,como){const f=new File([t],como,{type:'text/plain'});
 if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(e=>{if(e&&e.name!='AbortError')bajar(f)});return}bajar(f)}
function bajar(f){const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),9000)}
const entrada=document.createElement('input');entrada.type='file';entrada.accept='.txt,text/plain';
entrada.addEventListener('change',()=>{const f=entrada.files&&entrada.files[0];entrada.value='';if(!f)return;if(f.size>4e6){rechazo('traer');return}f.text().then(traer,()=>rechazo('traer'))});
function traer(t){const R=deRespaldo(t);if(R){const n=R.filter(a=>!D.mios.some(b=>clave(a,1)==clave(b,1)));D.mios.push(...n);DEJADO=null;guardar();LISTA=0;suena('tabla',1);pedir();return true}
 const n=deTexto(t);if(!n){rechazo('traer');return false}recibido(n);return true}
// ----- Pantalla -----
const lz=document.createElement('canvas');lz.id='edc';lz.setAttribute('aria-label','Editor de niveles');let q=lz.getContext('2d');
{const st=document.createElement('style');st.textContent='#edc{position:fixed;inset:0;width:100%;height:100%;z-index:5;display:none;touch-action:none}body.editor #edc{display:block}body.editor #ov,body.editor #end{display:none}#ov #bed{position:static;min-width:56px}#ov #bed.hid{display:none}';document.head.appendChild(st);document.body.appendChild(lz)}
const IC=M.ICO;Object.assign(IC,{
 lapiz:[11,11,'M1 10L1.8 6.9L7.4 1.3Q8.2 .5 9 1.3L9.7 2Q10.5 2.8 9.7 3.6L4.1 9.2Z','M6.5 2.4L8.6 4.5',.5],
 mas:[11,11,'','M5.5 1.4V9.6M1.4 5.5H9.6',2.2],
 enviar:[11,11,'M5.5 .6L8.6 4H6.6V7H4.4V4H2.4Z','M1 7.6V10H10V7.6',1.2],
 traer:[11,11,'M5.5 7.4L2.4 4H4.4V.8H6.6V4H8.6Z','M1 7.6V10H10V7.6',1.2],
 copiar:[11,10,'M4 3.4H10.4V9.6H4Z','M2 6.6H.7V.6H6.9V1.8',1],
 espejo:[11,11,'M3.9 2.5V8.5L.6 5.5ZM7.1 2.5V8.5L10.4 5.5Z','M5.5 .6V1.6M5.5 3.6V4.6M5.5 6.4V7.4M5.5 9.4V10.4',1],
 area:[11,11,'','M.8 3V.8H3M4.6 .8H6.4M8 .8H10.2V3M10.2 4.6V6.4M10.2 8V10.2H8M6.4 10.2H4.6M3 10.2H.8V8M.8 6.4V4.6',1],
 hoja:[11,11,'','M1.8 .7H7L9.4 3.1V10.3H1.8ZM7 .9V3.1H9.2M3.6 5.2H7.6M3.6 7.8H7.6',.9],
 goma:[11,11,'M.8 7.4L4.4 3.8L7.8 7.2L5.6 9.4H2.8Z','M4.4 3.8L7.4 .8L10.4 3.8L7.8 7.2M5.4 10.4H10.4',.9],
 ver:[11,10,'M5.5 3.4a1.6 1.6 0 1 0 .01 0Z','M.7 5Q3 1.5 5.5 1.5T10.3 5Q8 8.5 5.5 8.5T.7 5Z',1],
 mano:[11,11,'M4.4 .7Q5.6 .2 5.8 1.4V4.6L9.3 5.3Q10.6 5.7 10.3 6.9L9.5 10.4H4L1 7.3Q.5 5.9 1.9 5.8L3.4 7V1.4Q3.5 .7 4.4 .7Z'],
 jugar:[11,11,'M1.4 1L10.2 5.5L1.4 10Z'],
 pausa:[11,11,'M2 1.6H4.4V9.4H2ZM6.6 1.6H9V9.4H6.6Z'],
 adelanta:[11,11,'M1 2L5.4 5.5L1 9ZM5.8 2L10.2 5.5L5.8 9Z'],atrasa:[11,11,'M1 2L5.4 5.5L1 9ZM5.8 2L10.2 5.5L5.8 9Z','',1,1],
 anterior:[11,11,'M1.6 2h1.4v7H1.6Z','M9 2L5 5.5L9 9',1.8],proxima:[11,11,'M1.6 2h1.4v7H1.6Z','M9 2L5 5.5L9 9',1.8,1],
 inicio:[13,11,'M.8 2h1.4v7H.8ZM2.8 5.5L7.4 2V9ZM7.8 5.5L12.4 2V9Z'],
 rehacer:[IC.undo[0],IC.undo[1],IC.undo[2],IC.undo[3],IC.undo[4],1]});
const TINTA='#573187',ORO='#f2b632';
let V='lista',Q='mios',I=0,J=0,N=null,PZ='#',LL='#',SEL=null,ZC=0,SX=0,SY=0,L=null,LISTA=0,DEJADO=null,PULSO={},NOPUEDE={},pide=0,JUEGA=0;
const ahora=()=>GU?GU.now:performance.now(),reloj=(f,ms)=>{if(!GU)return setTimeout(f,ms);const t={f,en:GU.now+ms};GU.relojes.push(t);return t},quita=t=>{if(t&&typeof t=='object')t.muerto=1;else clearTimeout(t)},pedir=()=>{if(!pide){pide=1;requestAnimationFrame(cuadro)}};
const pulsar=(id,ms=1800)=>{PULSO[id]=ahora()+ms;pedir()},rechazo=id=>{NOPUEDE[id]=ahora()+350;suena('cerrada',1);pedir()};
// marcos de pergamino, los mismos de los botones del juego
function marco(t,x,y,w,h,b=10){M.dibMarco(q,t,x,y,w,h,Math.min(b,w/2,h/2)/28*1.1)}
function icono(n,cx,cy,u,c=TINTA){M.dibIcono(q,n,cx,cy,u,c)}
const redondo=(x,y,w,h,r)=>{q.beginPath();q.moveTo(x+r,y);q.arcTo(x+w,y,x+w,y+h,r);q.arcTo(x+w,y+h,x,y+h,r);q.arcTo(x,y+h,x,y,r);q.arcTo(x,y,x+w,y,r);q.closePath()},llena=(x,y,w,h,r,col)=>{redondo(x,y,w,h,r);q.fillStyle=col;q.fill()},borde=(x,y,w,h,r)=>{redondo(x,y,w,h,r);q.stroke()};
const lienzo=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// ----- Las piezas, dibujadas por el juego y guardadas en 60 x 60 -----
const PIEZAS='#^zWZLukbmsch',ESTA={};let SELLOS={};
function sello(c){if(SELLOS[c])return SELLOS[c];const s=lienzo(60,60),x=s.getContext('2d');if(M.listo())SELLOS[c]=s;x.setTransform(3,0,0,3,0,0);
 if(cara(c)||c>='1'&&c<='4'){const i=gi(c);if(cara(c))M.con(x,()=>{x.save();x.translate(-10,-9);M.drawHero({x:7,y:10,vx:0,vy:0,gr:1,fc:1,gi:i},1,'quieto');x.restore()});else estrella(x,i,0,0,1);return s}
 // una muestra mínima: la pieza sola, en el medio de un nivel vacío
 const n=vacio(),m=escribir(n,c=='u'?[[13,5,'#'],[14,5,c],[15,5,c],[16,5,c],[17,5,'#']]:c=='#'?[[14,5,'#'],[15,5,'#'],[16,5,'#'],[14,6,'#'],[15,6,'#'],[16,6,'#']]:'ZL'.includes(c)?[[15,4,c],[15,5,c],[15,6,c]]:c=='W'?[[15,5,c]]:c=='z'?[[13,5,'#'],[14,5,c],[15,5,c],[16,5,c],[17,5,'#']]:[[15,5,c],[15,6,'#']]);
 const X=16,Y=13,AT=M.AT;if('kbmsc'.includes(c)){M.cargar(motor(c=='m'?escribir(vacio(),[[15,5,'b'],[15,6,'#']]):m));const u=.8;x.translate(2,'bm'.includes(c)?4:0);x.scale(u,u);x.translate(-X*AT,-Y*AT);M.con(x,()=>M.muestraLimpia(()=>c=='m'?M.bombaReloj(X*AT,Y*AT-3,.3):M.drawTile(c,X,Y)));return s}
 const e=lienzo(1920,600),x0=X*60,y0=5*60;pintar(e,m,0);const [i,j,w]=c=='h'?[30,60,120]:c=='u'?[60,60,180]:c=='Z'?[60,30,180]:c=='z'?[6,18,72]:c=='#'?[6,12,72]:[6,6,72];x.drawImage(e,x0-i,y0-j,w,w,0,0,20,20);return s}
function cabeza(x,gi,X,Y,u){const c=lienzo(120,114),z=c.getContext('2d');z.setTransform(3,0,0,3,0,0);M.con(z,()=>M.drawHero({x:7,y:9,vx:0,vy:0,gr:1,fc:1,gi},1,'quieto'));x.drawImage(c,18,6,78,57,X,Y,26*u,19*u)}
function estrella(x,gi,X,Y,g){M.con(x,()=>M.pon('estrella',X-1,Y-2));if(g)cabeza(x,gi,X+8,Y+11,.5)}
// ----- El nivel dibujado: 32 x 10 casilleros de 60 -----
let CIELO=null;
function cielo(){if(CIELO)return CIELO;const c=lienzo(1920,600),x=c.getContext('2d');x.setTransform(3,0,0,3,0,0);x.imageSmoothingEnabled=false;M.con(x,()=>M.fondoEntero(()=>M.bg(1,0)));if(M.listo())CIELO=c;return c}
function pintar(c,n,fondo=1,H=null){const de1=M.cargar(motor(n)).map(f=>[...f]),gr=H?M.cargar(motor(n,H)):de1,x=c.getContext('2d'),AT=M.AT;x.setTransform(3,0,0,3,0,0);x.clearRect(0,0,640,200);x.imageSmoothingEnabled=false;if(fondo)x.drawImage(cielo(),0,0,640,200);
 const suave=(a,f)=>{x.save();x.globalAlpha=a;f();x.restore()};
 x.save();x.translate(0,-8*AT);M.con(x,()=>{const piso=g=>{const t=M.terreno(g,8);x.drawImage(t,0,M.TY*AT,640,(M.H-M.TY)*AT);t.width=0};piso(de1);M.sogas();for(let y=8;y<M.H;y++)for(let i=1;i<31;i++)if('kbcsZ'.includes(de1[y][i]))suave(gr[y][i]==de1[y][i]?1:.35,()=>M.drawTile(de1[y][i],i,y));
  // lo que llega de la pantalla anterior, apenas marcado: árboles, tumbas y estatuas
  if(H)suave(.6,()=>{piso(gr.map((f,y)=>f.map((e,i)=>e=='T'&&de1[y][i]!='T'?e:'.')));gr.forEach((f,y)=>{if(y>7)f.forEach((e,i)=>{if((e=='X'||e=='H')&&de1[y][i]!=e)M.drawTile(e,i,y)})})});
  n.d.forEach((f,j)=>[...f].forEach((ch,i)=>{const X=i+1,Y=j+8;
   if(ch=='h')suave(.6,()=>{M.pon('pedestal',X*AT-1,(Y+1)*AT-13);if(gr[Y][X]!='H')M.drawHero({x:X*M.T+2,y:(Y-1)*M.T+8,vx:0,vy:0,gr:1,fc:1,gi:0},1,'piedra')});
   if(ch>='1'&&ch<='4')estrella(x,gi(ch),X*AT,Y*AT,n.g>1)}));
  // los que comparten el lugar van uno detrás del otro. Quien no tiene lugar propio arranca con el más joven
  let ya=0;for(const f of n.d)for(const e of f)ya|=quienes(e);const sin=(1<<n.g)-1&~ya;
  n.d.forEach((f,j)=>[...f].forEach((ch,i)=>{let m=quienes(ch);if(!m)return;if(m&1)m|=sin;const v=[0,1,2,3].filter(a=>m>>a&1);for(let a=v.length-1;a>=0;a--)M.drawHero({x:(i+1)*M.T+2-4*a,y:(j+8)*M.T+2,vx:0,vy:0,gr:1,fc:1,gi:v[a]},1,'quieto')}))});x.restore()}
const LAM=lienzo(1920,600);let LAMDE='';
function lamina(){const H=herencia(D[Q][I],J),k=huella(N)+(H?JSON.stringify(H):'')+M.listo();if(LAMDE!=k){AVISA=avisos(N,H);pintar(LAM,N,1,H);LAMDE=k}return LAM}
let AVISA=[],RASTRO=null,SOBRA={k:'',q:[]};
// vistas chicas: se dibuja una nueva por cuadro, así la lista no se traba al correrla
const MINI=new Map();let HECHAS=0;
function mini(n){const k=huella(n);let c=MINI.get(k);if(c){MINI.delete(k);MINI.set(k,c);return c}if(HECHAS++){pedir();return null}pintar(LAM,n);LAMDE='';c=lienzo(480,150);const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(LAM,0,0,480,150);if(M.listo()){if(MINI.size>90)MINI.delete(MINI.keys().next().value);MINI.set(k,c)}return c}
// ----- Disposición -----
// de ver el nivel entero a casilleros de 72
const zoom=c=>ZC?Math.max(Math.min(innerWidth/32,c),Math.min(72,ZC)):c;
function medir(){const w=innerWidth,h=GU&&!GU.ayuda?Math.max(innerHeight-REPR,Math.min(innerHeight,620)):innerHeight/* en la guía se arma más bajo y se achica; nunca tanto que se encime */,port=h>w,B=[],m=12,ar=14/* los de arriba, a la misma distancia del borde que los de abajo */,p={w,h,port,B};const b=(id,x,y,w,h)=>{const r={id,x,y,w,h};B.push(r);return r};
 if(V=='lista'){b('volver',m,ar,44,44);b('guia',w-m-44,ar,44,44);const cw=Math.min(300,(w-m*3)/2),ch=cw*10/32+12,cols=Math.max(2,Math.floor((w-m)/(cw+m))),x0=(w-cols*(cw+m)+m)/2;let y=74-LISTA;
  for(const s of ['mios','otros','juego']){const el=s=='juego'?JUEGO.map((n,i)=>[i]):[...s=='mios'?D.mios.length?['nuevo','respaldo']:['nuevo']:['traer'],...D[s].map((n,i)=>n.p.map((_,j)=>[i,j]))].flat();if(DEJADO&&DEJADO.s==s){const k=el.findIndex(e=>e[0]===DEJADO.i);el.splice(k<0?el.length:k,0,'deshacer')}let j=0;
   for(const e of el){if(e[1]===0&&j%cols==cols-1&&D[s][e[0]].p.length>1)j++;const solo=typeof e=='string',r=b(solo?e:'nivel',x0+(j%cols)*(cw+m),y+Math.floor(j/cols)*(ch+m),cw,ch);r.s=s;if(!solo){r.i=e[0];r.j=e[1]||0;if(s=='mios'&&r.j==D.mios[r.i].p.length-1)b('doble',r.x+cw-44,r.y+ch-40,44,40).i=r.i}j++}y+=Math.ceil(j/cols)*(ch+m)+20}
  p.fin=Math.max(0,y+LISTA-h);return p}
 // lo que va entre compartir y jugar: las dos pantallas, o lo que se le puede hacer al área elegida
 const medio=(a,z,y)=>{const ids=SEL?['copiar','espejo','llenar']:['pantalla','pantalla',...N.r&&ganado(D[Q][I],J)?['ver']:[]],n=ids.length,l=n>2?44:Math.min(72,(z-a-32)/2),x=(a+z-n*l-(n-1)*8)/2;ids.forEach((id,i)=>{b(id,x+i*(l+8),y,l,44).j=i})};
 const todas=PIEZAS.length+11,ps0=41;let y,ps,cols;
 b('volver',m,ar,44,44);
 if(port){const hw=38,x=(56+w-104)/2-2*hw;for(let i=0;i<4;i++)b('epoca',x+i*hw,ar,hw,44).gi=3-i;b('atras',w-m-92,ar,44,44);b('rehacer',w-m-44,ar,44,44);
  cols=Math.min(8,Math.floor((w-m*2)/ps0));ps=(w-m*2-12)/cols;const filas=Math.ceil(todas/cols),hp=filas*Math.min(ps,48)+12;ps=Math.min(ps,48);
  const yb=h-14-60;b('enviar',m,yb,64,60);b('jugar',w-m-104,yb,104,60);medio(m+64,w-m-104,yb+8);const yp=yb-12-hp;const libre=yp-12-70,mh=Math.min((w-m*2)*10/32,libre-252),mw=mh*3.2,c=zoom(Math.max(24,Math.min(44,Math.floor((libre-mh-12)/10))));
  const chico=c*32>w+1,tope=libre-(chico?mh+12:0),lh=Math.min(c*10,tope),alto=lh+(chico?mh+12:0),y0=70+Math.max(0,(libre-alto)/2);p.c=c;p.lx=Math.max(0,(w-c*32)/2);p.ly=y0;p.lw=Math.min(w,c*32);p.lh=lh;if(chico)p.mapa={x:(w-mw)/2,y:y0+lh+12,w:mw,h:mh};p.pal={x:m,y:yp,w:w-m*2,h:hp}}
 else{let x=w-m;const d=(id,a)=>{x-=a;b(id,x,ar,a,44);x-=8};d('jugar',84);d('enviar',52);d('rehacer',44);d('atras',44);medio(m+44,m+196,ar);const hw=38,x1=Math.max(m+194,(w-4*hw)/2);for(let i=0;i<4;i++)b('epoca',Math.min(x1,x-4*hw-8)+i*hw,ar,hw,44).gi=3-i;
  cols=(w-m*2-12)/todas>=34?todas:Math.ceil(todas/2);ps=Math.min(48,(w-m*2-12)/cols);const filas=Math.ceil(todas/cols),hp=filas*ps+12,yp=h-14-hp,libre=yp-8-66,c=zoom(Math.max(16,Math.min(44,Math.floor(Math.min(libre/10,(w-8)/32)))));
  p.c=c;p.lx=Math.max(0,(w-c*32)/2);p.ly=66+Math.max(0,(libre-c*10)/2);p.lw=Math.min(w,c*32);p.lh=Math.min(c*10,libre);const pw=cols*ps+12;p.pal={x:(w-pw)/2,y:yp,w:pw,h:hp}}
 const cs=['area','goma',...PIEZAS];for(let gi=N.g-1;gi>=0;gi--)cs.push('ABCD'[gi]);for(let gi=N.g-1;gi>=0;gi--)cs.push(String(gi+1));
 const px=p.pal.x+(p.pal.w-cols*ps)/2;cs.forEach((c,i)=>{b('pieza',px+(i%cols)*ps,p.pal.y+6+Math.floor(i/cols)*ps,ps,ps).c=c});{const i=todas-1;b('guia',px+(i%cols)*ps+2,p.pal.y+8+Math.floor(i/cols)*ps,ps-4,ps-4)}
 p.max=32-p.lw/p.c;p.maxY=10-p.lh/p.c;SX=Math.max(0,Math.min(p.max,SX));SY=Math.max(0,Math.min(p.maxY,SY));return p}
// ----- Dibujo de la pantalla -----
// la guía muestra el editor achicado adentro de una pantalla, como la ayuda: es para mirar; salir queda afuera
const enPantalla=()=>{const w=innerWidth,he=L.h,A=hueco(),s=Math.min((A.w-16)/w,(A.h-16)/he),W=w*s,H=he*s;return{s,x:(w-W)/2,y:A.y+(A.h-H)/2,w:W,h:H}};
function cuadro(){pide=0;if(JUEGA||!document.body.classList.contains('editor'))return;if(GU)avanza();const w=innerWidth,h=innerHeight,r=window.devicePixelRatio||1;if(lz.width!=Math.round(w*r)||lz.height!=Math.round(h*r)){lz.width=Math.round(w*r);lz.height=Math.round(h*r)}
 q.setTransform(r,0,0,r,0,0);q.clearRect(0,0,w,h);if(GU&&GU.ayuda){pintaAyuda(w,h);pintaPista();pedir();return}HECHAS=0;L=medir();
 const E=GU&&enPantalla();if(E){q.fillStyle='rgba(43,31,63,.72)';q.fillRect(0,0,w,h);llena(E.x-8,E.y-8,E.w+16,E.h+16,18,'#140e24');llena(E.x-2,E.y-2,E.w+4,E.h+4,12,'#8fa6dd');q.save();q.beginPath();q.rect(E.x,E.y,E.w,E.h);q.clip();q.translate(E.x,E.y);q.scale(E.s,E.s)}const t=ahora();let vivo=!M.listo()||!D.guia;
 for(const o of [PULSO,NOPUEDE])for(const k in o)if(o[k]<t)delete o[k];else vivo=true;
 if(V=='lista'){verLista();if(comprobar())vivo=true}else verDibujo();if(GU){pintaGuia();q.restore();marco(0,12,14,44,44);icono('back',34,36,2);pintaPista();vivo=true}if(G&&G.vivo){G.vivo();vivo=true}if(vivo)pedir()}
const tiembla=id=>NOPUEDE[id]?Math.sin((NOPUEDE[id]-ahora())/18)*3:0;
function boton(b,n,u,t=0,apagado=0){const x=b.x+tiembla(b.id),on=G&&G.b&&G.b.id==b.id&&G.b.x==b.x&&G.b.y==b.y,y=b.y+(on?2:0),late=PULSO[b.id]&&Math.sin(ahora()/140)>0;marco(apagado?'no':on?'on':late?'hecho':t,x,y,b.w,b.h,b.h>50?13:10);if(n)icono(n,x+b.w/2,y+b.h/2,u,apagado?'#8d81a6':t=='vio'&&!on&&!late?'#fff7e4':TINTA);return[x,y]}
function verLista(){for(const b of L.B){if(b.y>L.h||b.y+b.h<0)continue;if(b.id=='volver'||b.id=='doble'||b.id=='guia')continue;
  if(b.id!='nivel'){boton(b,{nuevo:'mas',traer:'traer',respaldo:'enviar'}[b.id]||'undo',3);continue}
  if(b.s=='juego'){ficha(b,0,JUEGO[b.i]);const n=String(M.numero(b.i));q.font='19px Fell,serif';q.textAlign='left';q.textBaseline='alphabetic';q.lineWidth=4;q.lineJoin='round';q.strokeStyle='#fff7e4';q.fillStyle=TINTA;q.strokeText(n,b.x+11,b.y+23);q.fillText(n,b.x+11,b.y+23);continue}
  const t=D[b.s][b.i],w=ganado(t,b.j);ficha(b,w||PULSO['doble'+b.i]&&Math.sin(ahora()/140)>0?'hecho':0,t.p[b.j],cerrada(b)?.45:1);if(w)dibEstrella(b.x+b.w-13,b.y-5,20);if(b.j)eslabon(b.x-6,b.y+b.h/2)}
 for(const b of L.B)if(b.id=='doble'&&b.y<L.h&&b.y+b.h>0)boton({...b,x:b.x+13,y:b.y+9,w:28,h:28},'copiar',1);
 const v=L.B[0];if(LISTA)q.clearRect(0,0,L.w,60);boton(v,'back',2);boton(L.B[1],'ask',2,D.guia||Math.sin(ahora()/220)<0?0:'hecho')}
// en un nivel recibido, la segunda pantalla se abre al ganar la primera, como en el juego
const cerrada=b=>b.s=='otros'&&b.j>0&&!ganado(D.otros[b.i],0);
function ficha(b,t,n,a=1){const x=b.x+tiembla(b.id+b.s+b.i+b.j);marco(t,x,b.y,b.w,b.h,8);const im=n===N?lamina():mini(n);if(!im)return;q.globalAlpha=a;q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(im,x+6,b.y+6,b.w-12,b.h-12);q.globalAlpha=1}
// dos pantallas vinculadas van unidas por una cadena
function eslabon(x,y){for(const [c,g] of [['#2b1f3f',6],['#f2b632',2.5]]){q.strokeStyle=c;q.lineWidth=g;for(const d of [-5,5]){q.beginPath();q.ellipse(x+d,y,7,4.5,0,0,7);q.stroke()}}}
function dibEstrella(x,y,l){const s=EST||(EST=(()=>{const c=lienzo(72,72),x=c.getContext('2d');x.setTransform(3,0,0,3,0,0);M.con(x,()=>M.pon('estrella',0,0));return c})());if(!M.listo())EST=null;q.imageSmoothingEnabled=true;q.drawImage(s,x,y,l,l)}let EST=null;
const CAB={};function dibCabeza(gi,x,y,w,a){let c=CAB[gi];if(!c){c=lienzo(78,57);const z=c.getContext('2d');cabeza(z,gi,0,0,3);if(M.listo())CAB[gi]=c}q.globalAlpha=a;q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(c,x,y,w,w*57/78);q.globalAlpha=1}
function verDibujo(){const {c,lx,ly,lw,lh}=L,im=lamina(),s=60;q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(im,SX*s,SY*s,lw/c*s,lh/c*s,lx,ly,lw,lh);
 // cuadrícula apenas marcada
 q.fillStyle='rgba(43,31,63,.13)';for(let i=Math.ceil(SX);i<=SX+lw/c;i++)q.fillRect(Math.round(lx+(i-SX)*c),ly,1,lh);for(let j=Math.floor(SY)+1;j<SY+lh/c;j++)q.fillRect(lx,Math.round(ly+(j-SY)*c),lw,1);
 q.fillStyle='#2b1f3f';q.fillRect(lx,ly-3,lw,3);q.fillRect(lx,ly+lh,lw,3);if(lw<L.w){q.fillRect(lx-3,ly-3,3,lh+6);q.fillRect(lx+lw,ly-3,3,lh+6)}
 const mp=L.mapa;if(mp){q.drawImage(im,0,0,1920,600,mp.x,mp.y,mp.w,mp.h);const k=mp.w/32,x=mp.x+SX*k,w=L.w/c*k;y=mp.y+SY*k,h=lh/c*k;q.fillStyle='rgba(43,31,63,.42)';q.beginPath();q.rect(mp.x,mp.y,mp.w,mp.h);q.rect(x,y,w,h);q.fill('evenodd');q.strokeStyle='#fff7e4';q.lineWidth=3;q.strokeRect(x+1.5,y+1.5,w-3,h-3)}
 q.save();q.beginPath();q.rect(lx,ly,lw,lh);q.clip();marcas();q.restore();
 if(SEL){q.save();q.beginPath();q.rect(lx,ly,lw,lh);q.clip();q.lineWidth=3;const [x,y]=lugar(SEL.x,SEL.y);for(const [t,o] of [['#fff7e4',0],[TINTA,6]]){q.strokeStyle=t;q.setLineDash([6,6]);q.lineDashOffset=o;q.strokeRect(x+1.5,y+1.5,SEL.w*c-3,SEL.h*c-3)}q.restore()}
 const p=L.pal,T=D[Q][I];marco(0,p.x,p.y,p.w,p.h,12);
 for(const b of L.B){
  if(b.id=='volver')boton(b,'back',2);
  else if(b.id=='atras'||b.id=='rehacer'){boton(b,b.id=='atras'?'undo':b.id,2,0,!(b.id=='atras'?T.a:T.r).length)}
  else if(b.id=='copiar'||b.id=='espejo'||b.id=='ver')boton(b,b.id,2);
  else if(b.id=='llenar'){const [x,y]=boton(b,null,0);q.imageSmoothingEnabled=true;q.drawImage(sello(LL),x+8,y+8,28,28)}
  else if(b.id=='pantalla'){const t=T,n=t.p[b.j];if(n)ficha(b,b.j==J?'on':PULSO.pantalla&&!ganado(t,b.j)&&Math.sin(ahora()/140)>0?'hecho':0,n,b.j==J?1:.75);else boton(b,'mas',2);if(n&&ganado(t,b.j)&&t.p.length>1)dibEstrella(b.x+b.w-11,b.y-6,17);if(b.j)eslabon(b.x-4,b.y+b.h/2)}
  else if(b.id=='epoca')dibCabeza(b.gi,b.x+2,b.y+9,b.w-4,b.gi<N.g?1:.3);
  else if(b.id=='guia')boton(b,'ask',2,D.guia||Math.sin(ahora()/220)<0?0:'hecho');
  else if(b.id=='jugar'){boton(b,'jugar',b.h>50?3:2,'vio',!conEstrella(N))}
  else if(b.id=='enviar'){const w=entero(D[Q][I]);const [x,y]=boton(b,COPIADO>ahora()?'copiar':'enviar',b.h>50?3:2,0,!w);if(w)dibEstrella(x+b.w-15,y-6,22)}
  else{const x=b.x+tiembla('p'+b.c),m=3;if(b.c==PZ||PULSO['p'+b.c]&&Math.sin(ahora()/140)>0){llena(x+m,b.y+m,b.w-m*2,b.h-m*2,9,TINTA);llena(x+m+2,b.y+m+2,b.w-m*2-4,b.h-m*2-4,7,'#dccbfa')}q.imageSmoothingEnabled=true;const u=b.w-m*2-8;if(IC[b.c])icono(b.c,x+b.w/2,b.y+b.h/2,2);else q.drawImage(sello(b.c),x+m+4,b.y+m+4,u,u)}}
 if(CURSOR){const [x,y]=lugar(...CURSOR);q.lineWidth=5;q.strokeStyle='#2b1f3f';borde(x+2,y+2,c-4,c-4,6);q.lineWidth=2;q.strokeStyle='#fff7e4';borde(x+2,y+2,c-4,c-4,6)}
 if(!D.mano)mano()}
// el color de cada personaje en su rastro
const COLOR=['#c9803f','#ff7448','#ffd84d','#a884ff'];
// sobre el dibujo: lo que sobró al ganar, el rastro del último intento y los avisos
function marcas(){const {c,lx,ly}=L,t=D[Q][I];
 if(N.r&&ganado(t,J)){const k=clave(t,J);if(SOBRA.k!=k){SOBRA={k,q:repetir(N,herencia(t,J),N.r)||[]};LAMDE=''}for(const [i,j] of SOBRA.q){const [x,y]=lugar(i,j);q.fillStyle='rgba(224,216,236,.62)';q.fillRect(x,y,c,c)}}
 if(RASTRO){const a=Math.max(.4,1-Math.max(0,ahora()-RASTRO.t-2500)/1500);if(a>.4)pedir();q.globalAlpha=a;const s=Math.max(3,Math.round(c/9));for(const {gi,r,m} of RASTRO.v){let l=null;for(const [px,py] of r){const x=lx+((px+3)/10-SX)*c,y=ly+((py+5)/10-8-SY)*c;if(l&&Math.hypot(x-l[0],y-l[1])<s*2.6)continue;l=[x,y];q.fillStyle='#2b1f3f';q.fillRect(x-s/2-1.5,y-s/2-1.5,s+3,s+3);q.fillStyle=COLOR[gi];q.fillRect(x-s/2,y-s/2,s,s)}
   if(l)dibCabeza(gi,l[0]-9,l[1]-c*.5-15,18,a);q.globalAlpha=a;
   if(m&&l){const [px,py]=r[r.length-1],x=lx+((px+3)/10-SX)*c,y=ly+((py+5)/10-8-SY)*c,h=c/5;for(const [o,g] of [['#2b1f3f',7],['#e5484d',4]]){q.strokeStyle=o;q.lineWidth=g;q.beginPath();q.moveTo(x-h,y-h);q.lineTo(x+h,y+h);q.moveTo(x+h,y-h);q.lineTo(x-h,y+h);q.stroke()}}}q.globalAlpha=1}
 for(const [i,j,f] of AVISA){const l=Math.max(22,Math.min(34,c*.8)),[x,y]=lugar(i,j),X=x+(c-l)/2,Y=Math.max(ly+2,y-l*.72);q.strokeStyle='#e5484d';q.lineWidth=2.5;borde(x+1,y+1,c-2,c-2,6);marco('no',X,Y,l,l,7);q.imageSmoothingEnabled=true;q.drawImage(sello(f),X+4,Y+4,l-8,l-8)}}
// la primera vez, una mano muestra poner, borrar y probar. Con el primer toque se va y no vuelve
function mano(){const t=(ahora()-(MANO||(MANO=ahora())))/1000%9,P=b=>[b.x+b.w/2,b.y+b.h/2],a=P(L.B.find(b=>b.c=='#')),x0=Math.ceil(SX)+Math.min(6,Math.floor(L.lw/L.c/2)),[X,Y]=lugar(x0,5),c=[X+L.c/2,Y+L.c/2],j=P(L.B.find(b=>b.id=='jugar')),va=(p,q,u)=>{u=Math.max(0,Math.min(1,u));u=u*u*(3-2*u);return[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]};
 // a la pieza, al casillero, un toque; después apretado hasta que se cierra el aro; al final, a jugar
 const p=t<2?va(a,c,t-.8):t<5.6?c:va(c,j,t-5.6),baja=t<.6||t>2&&t<2.35||t>3.6&&t<4.9||t>6.9&&t<7.4;
 if(t>2.15&&t<4.6){q.imageSmoothingEnabled=true;q.drawImage(sello('#'),X,Y,L.c,L.c)}
 if(t>3.8&&t<4.6){const k=(4.6-t)/.8/2;for(const [f,g] of [['#fff7e4',5],['#e5484d',3]]){q.strokeStyle=f;q.lineWidth=g;q.strokeRect(X+L.c*(.5-k),Y+L.c*(.5-k),L.c*2*k,L.c*2*k)}}
 dibMano(p,baja,t>8.5?(9-t)*2:1);pedir()}
function dibMano(p,baja,a=1){const u=3,x=p[0]-15,y=p[1]-2+(baja?0:8);q.globalAlpha=a;const d=IC.mano[2];if(typeof Path2D=='function'){const f=new Path2D(d);q.save();q.translate(x,y);q.scale(u,u);q.lineJoin='round';q.strokeStyle='#2b1f3f';q.lineWidth=1.3;q.stroke(f);q.fillStyle='#fff7e4';q.fill(f);q.restore()}q.globalAlpha=1}
let MANO=0,CURSOR=null;
// ----- Gestos: tocar pone o abre; mantener apretado borra. En el dibujo y en la lista por igual -----
const DEDOS=new Map();let G=null;// G: el gesto en curso
const toca=(x,y)=>{if(V=='lista'&&y<60&&LISTA)return x<62?L.B[0]:x>L.w-62?L.B[1]:null;let r=null;for(const b of L.B)if(x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)r=b;return r};
const casilla=(x,y)=>{const i=Math.floor((x-L.lx)/L.c+SX)-1,j=Math.floor((y-L.ly)/L.c+SY);return y>=L.ly&&y<L.ly+L.lh&&i>=0&&i<AN&&j>=0&&j<AL?[i,j]:null};
const lugar=(i,j)=>[L.lx+(i+1-SX)*L.c,L.ly+(j-SY)*L.c],dentro=([i,j])=>SEL&&i>=SEL.x&&i<SEL.x+SEL.w&&j>=SEL.y&&j<SEL.y+SEL.h;
const entra=([i,j])=>!'#zWZu'.includes(letra(N,i,j));
function cambiar(n){if(n===N)return false;N=D[Q][I].p[J]={...N,g:n.g,d:n.d};pedir();return true}
const estado=()=>({J,p:D[Q][I].p.map(({g,d,w})=>({g,d,w}))}),igual=(a,b)=>a.p.length==b.p.length&&a.p.every((n,j)=>huella(n)==huella(b.p[j]));
function anotar(antes){if(igual(antes,estado()))return;const t=D[Q][I];t.a.push(antes);if(t.a.length>60)t.a.shift();t.r=[];guardar()}
// un paso para atrás o para adelante
function paso(de,a){const t=D[Q][I];if(!t[de].length)return false;t[a].push(estado());const e=t[de].pop();t.p=e.p.map((n,j)=>({...t.p[j]||n,g:n.g,d:n.d}));ir(e.J);guardar();suena('deshacer');return true}
// mantener apretado un segundo algo entero lo borra, con las chispas del juego
const SINLUZ={soltar(){},estallar(){}};
function consumir(b,f){G.luz=GU&&GU.ff?SINLUZ:M.chispas({radio:10.6,getBoundingClientRect:()=>({left:b.x,top:b.y,width:b.w,height:b.h})});G.reloj=reloj(()=>{const g=G;if(!g)return;g.luz.estallar();g.hecho=1;f()},1000)}
// el medio y la distancia entre los dos dedos
const pinza=()=>{const [a,b]=[...DEDOS.values()];return[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1]))]};
function acercar(c,u,v,x,y){ZC=c;L=medir();SX=u-(x-L.lx)/L.c;SY=v-(y-L.ly)/L.c;pedir()}
function bajo(e){if(e.preventDefault)e.preventDefault();if(GU&&GU.ayuda){const x=e.clientX,y=e.clientY;if(x<62&&y<64)cierraAyuda();else if(!tocaPista(x,y))orden('sigue');return}if(!L)return;const x=e.clientX,y=e.clientY;if(GU&&!e.guia&&tocaPista(x,y))return;if(GU&&!e.guia){if(x<62&&y<64){M.suena('epoca',1);cierraGuia()}else orden('sigue');return}DEDOS.set(e.pointerId,[x,y]);
 if(DEDOS.size==2&&V=='dibujo'){if(G){quita(G.reloj);if(G.luz)G.luz.soltar();if(G.antes){cambiar(G.antes.p[J]);SEL=G.sel}}const [x,y,d]=pinza();G={dos:1,d,c:L.c,u:(x-L.lx)/L.c+SX,v:(y-L.ly)/L.c+SY};pedir();return}
 if(DEDOS.size>1)return;const b=toca(x,y);if(!D.mano&&V=='dibujo'){D.mano=1;guardar()}CURSOR=null;G={id:e.pointerId,b,x0:x,y0:y,x,y,t0:ahora()};
 if(V=='lista'){G.l0=LISTA;if(b&&b.id=='nivel'&&b.s!='juego')consumir(b,()=>quitar(b.s,b.i));pedir();return}
 if(b){if(b.id=='pantalla'&&b.j&&D[Q][I].p[1])consumir(b,()=>{const a=estado();D[Q][I].p.length=1;ir(0);anotar(a);suena('todo',3)});if(b.id=='pieza'){PZ=b.c;if(PZ!='area'){SEL=null;if(!suelta(PZ))LL=PZ}suena('epoca',1)}pedir();return}
 const mp=L.mapa;if(mp&&x>=mp.x-6&&x<=mp.x+mp.w+6&&y>=mp.y-4&&y<=mp.y+mp.h+4){G.mapa=1;correr(x,y);return}
 const c=casilla(x,y);if(!c)return;G.c=G.u=c;G.antes=estado();G.sel=SEL;G.modo='';G.area=PZ=='area'?SEL&&dentro(c)?'mueve':'marca':'';
 // al rato de no moverse, un aro se cierra sobre el casillero y lo borra
 const S=G.area=='mueve'?SEL:{x:c[0],y:c[1],w:1,h:1};if(vaciar(N,S)!==N)G.vivo=()=>{const u=(ahora()-G.t0-120)/300;if(G.modo||u<=0)return;const [X,Y]=lugar(S.x,S.y),k=Math.max(0,1-u)/2,a=S.w*L.c,h=S.h*L.c;for(const [t,g] of [['#fff7e4',5],['#e5484d',3]]){q.strokeStyle=t;q.lineWidth=g;q.strokeRect(X+a*(.5-k),Y+h*(.5-k),a*2*k,h*2*k)}};
 const saca=()=>{if(!G||G.modo)return;G.modo='borra';G.vivo=null;if(G.area=='mueve'){if(cambiar(vaciar(N,S)))suena('caer',1);else rechazo('nada')}else{G.area='';trazo(G.c,G.c)}if(!GU&&navigator.vibrate)try{navigator.vibrate(15)}catch(_){}pedir()};if(e.button==2)saca();else G.reloj=reloj(saca,420);pedir()}
lz.addEventListener('contextmenu',e=>e.preventDefault());
function correr(x,y){SX=Math.max(0,Math.min(L.max,(x-L.mapa.x)/L.mapa.w*32-L.w/L.c/2));SY=Math.max(0,Math.min(L.maxY,(y-L.mapa.y)/L.mapa.h*10-L.lh/L.c/2));pedir()}
// con el área: marcarla de una punta a la otra, o llevarla de un lugar a otro
// lo elegido se corre siempre desde donde salió: lo que quedó debajo vuelve al seguir de largo
function correrlo(n,S,x,y){const d=S.de&&S.de.h==huella(n)?S.de:{n,S:{x:S.x,y:S.y,w:S.w,h:S.h}},m=llevar(d.n,d.S,x,y,d.c);return m&&[m,{...S,x,y,de:{...d,h:huella(m)}}]}
function area(c){if(G.area=='marca'){const [a,b]=G.c;SEL={x:Math.min(a,c[0]),y:Math.min(b,c[1]),w:Math.abs(a-c[0])+1,h:Math.abs(b-c[1])+1};pedir();return}
 if(G.modo=='borra')return;const S=G.sel,x=Math.max(0,Math.min(AN-S.w,S.x+c[0]-G.c[0])),y=Math.max(0,Math.min(AL-S.h,S.y+c[1]-G.c[1])),m=correrlo(G.antes.p[J],S,x,y);if(m){SEL=m[1];cambiar(m[0])}}
const sigue=c=>{if(G.area)area(c);else if(G.pz){const a=G.antes.p[J],n=poner(a,G.pz,...c);if(n!==a&&cambiar(n))suena('tabla',1)}else trazo(G.u,c);G.u=c};
// arrastrar una estrella o un personaje lo lleva, con cualquier pieza elegida; de varios parados juntos, sale el elegido o el de adelante
const agarra=c=>quienes(c)?quienes(PZ)&quienes(c)?PZ:'ABCD'[[0,1,2,3].find(i=>quienes(c)>>i&1)]:unica(c)?c:unica(PZ)?PZ:0;
// recorre los casilleros entre dos puntos, para no saltear ninguno si el dedo va rápido
function trazo(a,b){const n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]),1);let m=N,no=0;for(let i=0;i<=n;i++){const x=Math.round(a[0]+(b[0]-a[0])*i/n);let y=Math.round(a[1]+(b[1]-a[1])*i/n);if(PZ=='u'&&G.modo=='pinta')y=G.c[1];const v=G.modo=='borra'?borrar(m,x,y):poner(m,PZ,x,y);if(v===m&&(G.modo=='borra'?letra(m,x,y)=='A':letra(m,x,y)!=PZ&&!(quienes(PZ)&quienes(letra(m,x,y)))))no=1;m=v}
 if(cambiar(m))suena(G.modo=='borra'?'caer':'tabla',1);else if(no&&G.c===a&&a===b)rechazo('nada')}
function mueve(e){if(GU&&GU.arr&&!e.guia){const R=riel();GU.quiere=Math.max(0,Math.min(1,(e.clientX-R.x)/R.w));pedir();return}if(GU&&!e.guia||!DEDOS.has(e.pointerId))return;const x=e.clientX,y=e.clientY;DEDOS.set(e.pointerId,[x,y]);if(!G)return;
 if(G.dos){if(DEDOS.size<2)return;const [x,y,d]=pinza();if(Math.abs(d-G.d)>24)G.abre=1;acercar(G.abre?G.c*d/G.d:G.c,G.u,G.v,x,y);return}
 if(e.pointerId!=G.id)return;G.x=x;G.y=y;const lejos=Math.hypot(x-G.x0,y-G.y0)>10;
 // una cara llevada al dibujo prueba el nivel desde ahí, con ese personaje
 if(G.b&&G.b.id=='epoca'&&G.b.gi<N.g&&lejos&&!G.lleva){G.lleva=1;G.vivo=()=>{const k=casilla(G.x,G.y);if(k){const [X,Y]=lugar(...k),p=entra(k);q.lineWidth=3;q.strokeStyle=p?'#fff7e4':'#e5484d';q.strokeRect(X+1.5,Y+1.5,L.c-3,L.c-3)}dibCabeza(G.b.gi,G.x-26,G.y-50,52,1)}}
 if(V=='lista'){if(lejos&&!G.hecho){quita(G.reloj);if(G.luz){G.luz.soltar();G.luz=null}G.arrastra=1;G.b=null}if(G.arrastra){LISTA=Math.max(0,Math.min(L.fin,G.l0-(y-G.y0)));pedir()}return}
 if(G.mapa){correr(x,y);return}if(!G.c)return;
 const c=casilla(x,y);if(!c||c[0]==G.u[0]&&c[1]==G.u[1])return;if(!G.modo){if(!lejos)return;quita(G.reloj);G.modo=PZ=='goma'?'borra':'pinta';G.vivo=null;if(!G.area&&!(G.pz=PZ=='goma'?0:agarra(letra(N,...G.c))))trazo(G.c,G.c)}sigue(c);
 // al llegar al borde, el nivel sigue
 if((L.max>.01||L.maxY>.01)&&!G.borde){G.borde=1;const anda=()=>{if(!G||!G.modo)return;const d=G.x<24?-1:G.x>L.w-24?1:0,f=L.maxY<.01?0:G.y<L.ly+14?-1:G.y>L.ly+L.lh-14?1:0;if(d||f){SX=Math.max(0,Math.min(L.max,SX+d*.12));SY=Math.max(0,Math.min(L.maxY,SY+f*.08));const k=casilla(G.x,G.y);if(k&&(k[0]!=G.u[0]||k[1]!=G.u[1]))sigue(k);pedir()}requestAnimationFrame(anda)};anda()}}
function sube(e){if(GU&&GU.arr&&!e.guia){GU.arr=0;pedir();return}if(GU&&!e.guia)return;const fin=e.type=='pointercancel';if(!DEDOS.delete(e.pointerId)||!G)return;if(G.dos){if(!DEDOS.size)G=null;return}if(e.pointerId!=G.id)return;const g=G;quita(g.reloj);if(g.luz&&!g.hecho)g.luz.soltar();
 if(g.c){if(!g.modo&&!fin){g.modo=PZ=='goma'?'borra':'pinta';if(!g.area)trazo(g.c,g.c);else if(g.area=='marca')SEL=SEL?null:{x:g.c[0],y:g.c[1],w:1,h:1}}G=null;anotar(g.antes);pedir();return}
 if(g.lleva){G=null;pedir();const k=casilla(e.clientX,e.clientY);if(k&&!fin){if(entra(k))jugar(Q,I,J,{gi:g.b.gi,c:k});else suena('cerrada',1)}return}
 G=null;pedir();if(fin||g.hecho||g.mapa||!g.b||g.luz&&ahora()-g.t0>350)return;const b=toca(e.clientX,e.clientY);if(b&&b.id==g.b.id&&b.x==g.b.x&&b.y==g.b.y)accion(b)}
function accion(b){const s=()=>suena('epoca',1);
 if(b.id=='deshacer'){D[DEJADO.s].splice(DEJADO.i,0,DEJADO.n);DEJADO=null;guardar();suena('deshacer');pedir();return}
 if(b.id=='volver'){s();atras();return}
 if(b.id=='guia'){s();guia();return}
 if(b.id=='respaldo'){s();mandar(aRespaldo(),'niveles.txt');return}
 if(b.id=='traer'){DEJADO=null;entrada.click();return}
 // duplicar: la copia queda al lado, igual en todo, también en si está ganada
 if(b.id=='doble'){DEJADO=null;const t=D.mios[b.i];D.mios.splice(b.i+1,0,{...JSON.parse(JSON.stringify({p:t.p,h:t.h})),a:[],r:[],u:0});guardar();suena('tabla',1);pulsar('doble'+(b.i+1),1500);return}
 if(b.id=='nuevo'){s();D.mios.unshift({p:[{...vacio(),w:''}]});guardar();abrir(0,0);return}
 if(b.id=='nivel'){if(b.s=='juego'){s();const [p,j]=M.copiar(b.i);D.mios.unshift({p:p.map(l=>({...copia(l),w:''}))});guardar();LISTA=0;abrir(0,j);return}
  if(b.s=='mios'){s();abrir(b.i,b.j);return}if(cerrada(b)){rechazo('nivel'+b.s+b.i+b.j);return}s();jugar('otros',b.i,b.j);return}
 if(b.id=='pantalla'){const t=D[Q][I];s();if(!t.p[b.j]){const a=estado();t.p.push({...vacio(),g:N.g,w:''});ir(1);anotar(a)}else ir(b.j);return}
 if(b.id=='epoca'){const g=b.gi+1;if(g==N.g)return;s();const a=estado();cambiar(epocas(N,g));pieza();anotar(a);return}
 if(b.id=='atras'){if(!paso('a','r'))rechazo('atras');return}
 if(b.id=='rehacer'){if(!paso('r','a'))rechazo('rehacer');return}
 if(b.id=='espejo'||b.id=='llenar'){const a=estado();if(cambiar(b.id=='espejo'?espejar(N,SEL):llenar(N,SEL,LL)))suena('tabla',1);anotar(a);return}
 // la copia queda al lado y elegida, lista para llevarla
 if(b.id=='copiar'){const a=estado(),{x,y,w,h}=SEL;for(const [i,j] of [[x+w,y],[x-w,y],[x,y-h],[x,y+h],[x+1,y],[x-1,y],[x,y-1]]){const n=llevar(N,SEL,i,j,1);if(!n||huella(n)==huella(N))continue;cambiar(n);SEL={x:i,y:j,w,h,de:{n:a.p[J],S:{x,y,w,h},c:1,h:huella(n)}};mirar(SEL);anotar(a);suena('tabla',1);return}rechazo('copiar');return}
 if(b.id=='ver'){s();jugar(Q,I,J,null,N.r);return}
 if(b.id=='jugar'){if(!conEstrella(N)){rechazo('jugar');for(let i=1;i<=N.g;i++)pulsar('p'+i);return}jugar(Q,I,J);return}
 if(b.id=='enviar'){const t=D[Q][I];if(!entero(t)){rechazo('enviar');const j=t.p.findIndex((n,j)=>!ganado(t,j));if(j!=J)ir(j);pulsar('jugar');return}s();compartir(t)}}
function quitar(s,i){DEJADO={s,i,n:D[s].splice(i,1)[0]};guardar();suena('todo',3);pedir()}
// ----- Ir y volver -----
const pieza=()=>{if((cara(PZ)||PZ>='1'&&PZ<='4')&&gi(PZ)>=N.g)PZ='#'};
// corre la vista lo justo para que el área entre
function mirar(S){const a=L.lw/L.c,h=L.lh/L.c;SX=Math.min(S.x+1,Math.max(SX,S.x+1+S.w-a));SY=Math.min(S.y,Math.max(SY,S.y+S.h-h))}
function ir(j){J=j;SEL=null;N=D[Q][I].p[J];pieza();pedir()}
// el último que se abrió queda primero en la lista
function abrir(i,j){Q='mios';I=0;const t=D.mios.splice(i,1)[0];D.mios.unshift(t);t.a=t.a||[];t.r=t.r||[];t.u=Math.max(0,...D.mios.map(t=>t.u||0))+1;SX=SY=0;RASTRO=null;CURSOR=null;V='dibujo';DEJADO=null;ir(j)}
function atras(){if(V=='dibujo'){V='lista';N=null;pedir();return}DEJADO=null;document.body.classList.remove('editor');M.salir()}
function jugar(s,i,j,desde,ve){Q=s;I=i;J=j;const n=D[s][i].p[j],H=herencia(D[s][i],j),l=motor(n,H);if(desde)l.ini[n.g-desde.gi]=[desde.c[0]+1,desde.c[1]+8];P=nueva(n,H,{desde,...ve&&{ve:ve.match(/[a-zA-Z]\d+/g),i:0,quedan:0}});RASTRO=null;DEJADO=null;JUEGA=1;DEDOS.clear();G=null;document.body.classList.remove('editor');M.cargar(l);M.jugar(desde?n.g-desde.gi:0)}
function mostrar(){JUEGA=0;M.editar();document.body.classList.add('editor');M.cargar(motor(V=='dibujo'?N:vacio()));pedir()}
// el juego llama acá al salir de un nivel del jugador (o con Escape)
M.volver=gano=>{if(GU){cierraGuia();return}if(!JUEGA){atras();return}const t=D[Q][I],k=clave(t,0),p=P;P=null;M.K.l=M.K.r=M.K.j=0;cierre(p);
 if(p.ult&&Q=='mios')RASTRO={t:ahora(),v:M.E.map((e,k)=>e&&{gi:p.n.g-k,r:p.ras.get(e)||[],m:e.dead}).filter(Boolean)};
 // probar desde un punto o ver la partida ganada no cuenta
 if(p.desde||p.ve){mostrar();return}
 const sale=()=>{if(M.abierto())mostrar();else{JUEGA=0;M.salir()}};
 // una visita en la que no quedó nada no borra lo anterior, igual que en el juego
 if(!J&&t.p[1]){const H=M.historia();if(H.t.length||H.s.length||H.b.length||H.g.length||!t.h||t.h.k!=k)t.h={k,H};guardar()}
 if(gano&&!ganado(t,J)&&(!J||herencia(t,1)&&ganado(t,0))){t.p[J].w=clave(t,J);const r=p.t.join('');delete t.p[J].r;if(r.length<30000&&repetir(p.n,p.H,r)){t.p[J].r=r;t.p[J].v=VERSION}guardar();if(Q=='mios')pulsar(entero(t)?'enviar':'pantalla',2600)}
 if(gano&&Q=='otros'&&!J&&t.p[1]){jugar(Q,I,1);return}sale()};
{const n=enLink();if(n)M.alTocar(()=>{history.replaceState(null,'',location.href.split('#')[0]);V='lista';recibido(n)})}
addEventListener('hashchange',()=>{if(enLink())location.reload()});
// ----- Guía -----
// Una mano usa el editor de verdad sobre niveles de muestra, y cada pieza se ve funcionando en el motor. Sin textos. Tocar algo muestra lo suyo; tocar el dibujo pasa a lo que sigue; la flecha o el signo de pregunta salen.
// Cada paso: i, lo que explica (lo primero, lo que lo abre al tocarlo); n, las épocas y las filas 5 a 8 hasta la columna 11 (el resto es piedra); mas, piezas que ya están; f, lo que pasa:
// "# 6,8 7,8" elige la pieza y la pone; toca, mantiene, lleva (de un casillero a otro), boton, apreta, cara, juega (como las soluciones: t época, x reinicia, r l w j cuadros), espera
const LLANO='.........../.........../.........../.A.......1.',ALTO='.........1./.........##/.........##/.A.......##',GUIAS=[
 {i:['nuevo','volver'],l:1,f:'boton nuevo;espera 900;boton volver;espera 700'},
 {i:['juego','nivel'],l:1,f:'boton juego;espera 1200;boton volver;espera 600'},
 {i:['doble'],l:1,f:'boton doble 0;espera 1500'},
 {i:['mios','deshacer'],l:1,f:'apreta nivel;espera 900;boton deshacer;espera 900'},
 {i:['respaldo'],l:1,f:'amaga respaldo;hojas 1;espera 500'},
 {i:['traer'],l:1,f:'amaga traer;hojas 0;espera 500'},
 {i:['#'],n:[1,ALTO],f:'# 6,8 7,8;# 7,7;juega w20 r38 rj20 r10 rj24 r10 rj24 r20'},
 {i:['goma'],n:[1,LLANO],mas:'# 4,8;# 6,7 8,7;^ 5,8 6,8',f:'goma 4,8;goma 8,7 6,7;espera 500;elige #;mantiene 5,8;espera 300;mantiene 6,8;espera 700'},
 {i:['atras','rehacer'],n:[1,LLANO],f:'# 4,8;# 5,8;W 6,8;boton atras;boton atras;espera 400;boton rehacer;espera 700'},
 {i:['^'],n:[1,LLANO],f:'^ 4,8 5,8;juega w20 r60 w70 x1 w30 r11 rj56 r56 rj14 r33'},
 {i:['z'],n:[1,ALTO],f:'z 5,7 6,7;juega w20 r5 rj13 r14 rj19 r11 rj21 r18'},
 {i:['W','b'],n:[1,LLANO],f:'W 6,0 6,8;b 0,8;juega w20 l30 w8 r70 l45 w70 r120'},
 {i:['Z','k'],n:[1,LLANO],f:'Z 6,0 6,8;k 0,8;juega w20 l30 w8 r140'},
 {i:['L'],n:[1,'.........##/.........##/.........##/.A.......##'],mas:'# 9,4 10,4;1 9,3',f:'L 8,3 8,8;juega w20 r80 wj90 rj30 r40'},
 {i:['u','c'],n:[1,LLANO],f:'u 3,9 7,9;c 0,8;juega w20 l30 w6 r24 w13 r12 rj55 r67'},
 {i:['m'],n:[1,LLANO],mas:'W 6,0 6,8',f:'m 5,8;juega w20 r5 w740 r140'},
 {i:['epoca','B','A','D','C','1','2','3','4'],n:[1,LLANO],f:'boton epoca 1;B 0,8;2 7,8;juega t1 w20 r110 w20 t2 w20 r130;lleva 7,8 5,8;lleva 1,8 3,8;espera 700'},
 {i:['s'],n:[2,'.........1./.........##/.........##/.E......2##'],f:'s 5,8;juega t1 w20 r110 w20 t2 w30 r11 rj12 r11 rj8 r12 rj24 r32'},
 {i:['h'],n:[2,'.........1./.........##/.........##/.E.bW..2.##'],f:'h 6,8;juega t1 w20 r40 l30 w80 r100 w20 t2 w30 r18 rj29 r4 rj11 r4 rj29 r27'},
 {i:['area','copiar','espejo','llenar'],n:[1,LLANO],mas:'# 3,8;# 4,7 4,8',f:'elige area;lleva 3,7 4,8;espera 300;lleva 4,8 6,6;espera 300;boton copiar;espera 600;boton espejo;espera 600;boton llenar;espera 600;mantiene 9,6;espera 600'},
 {i:['mapa'],n:[1,LLANO],f:'mapa',si:()=>innerHeight>innerWidth&&innerWidth<768},
 {i:['cara'],n:[1,LLANO],mas:'Z 5,0 5,8',f:'cara 0 7,7;espera 200',ju:'w20 r60'},
 {i:['pantalla'],n:[1,LLANO],mas:'s 5,8',f:'boton pantalla 1;espera 700;boton pantalla 0;juega w20 r130;boton pantalla 1;espera 1500;apreta pantalla;espera 700'},
 {i:['jugar','ver'],n:[1,LLANO],mas:'# 5,8',f:'juega w20 r24 rj30 r70;espera 500;amaga ver;repite 2'},
 {i:['enviar'],n:[1,LLANO],mas:'# 5,8',f:'gana;espera 600;amaga enviar;telefono w20 r24 rj30 r70'}];
// el nivel de muestra
function muestra([g,t],mas=''){const F=t.split('/');let n={g,d:Array.from({length:AL},(_,y)=>(y==9?'#'.repeat(11):F[y-5]||'.'.repeat(11)).padEnd(AN,'#'))};for(const s of mas.split(';'))if(s)n=pone(n,...s.split(' '));return n}
const xy=t=>t.split(',').map(Number),pone=(n,c,a,z=a)=>{const [x,y]=xy(a),[X,Y]=xy(z);for(let i=x;i<=X;i++)for(let j=y;j<=Y;j++)n=poner(n,c,i,j);return n};
const situacion=()=>({D,Q,I,J,N,PZ,LL,SEL,ZC,SX,SY,V,LISTA,DEJADO,RASTRO});
function guia(){const antes=situacion();MANO=0;const l=V=='lista';GU={antes,k:-1,H:[innerWidth/2,innerHeight*.6],l,...pista()};GU.segs=GUIAS.map((e,i)=>i).filter(i=>!GUIAS[i].si||GUIAS[i].si());abre(GU.segs.findIndex(i=>!!GUIAS[i].l==l));pedir()}
function larga(){if(G){quita(G.reloj);if(G.luz&&!G.hecho)G.luz.soltar()}G=null;DEDOS.clear();const K=M.K;K.l=K.r=K.j=M.KP.j=0;if(GU){GU.cine=GU.tel=GU.hojas=0;GU.baja=0;GU.lleva=null}M.frena()}
function va(k,fija){larga();const e=GUIAS[k];GU.k=k;GU.e=e;GU.fija=fija;GU.seg=GU.segs.indexOf(k);GU.t=0;GU.fin=0;GU.relojes=[];GU.H=[innerWidth/2,innerHeight*.6];D={mios:[{p:[{...e.n?muestra(e.n,e.mas):muestra([1,ALTO],'# 6,8 7,8;# 7,7'),w:''}],a:[],r:[],u:1}],otros:[],visto:1,mano:1,guia:1};
 if(e.l)D.mios.push({p:[{...muestra([1,LLANO],'^ 4,8 5,8'),w:''}],a:[],r:[],u:0});Q='mios';I=0;PZ='#';LL='#';RASTRO=DEJADO=CURSOR=null;PULSO={};NOPUEDE={};LISTA=0;ZC=innerHeight>innerWidth?innerWidth/12.6:0;SX=SY=0;V=e.l?'lista':'dibujo';if(e.l){N=null;SEL=null}else ir(0);L=medir();
 // que lo que explica quede a la vista
 if(e.l){const b=L.B.find(b=>e.i.includes(llave(b))),de=b?b.y+b.h+12-L.h:0;if(de>0){LISTA=Math.min(L.fin,de);L=medir()}}else if(ZC&&L.lh<L.c*AL){ZC=L.lh/AL;L=medir()}
 GU.gen=obra(e);pedir()}
function sigueGuia(){if(GU.seg<GU.segs.length-1)abre(GU.seg+1);else{GU.pausa=1;GU.fin=1}}
function cierraGuia(){if(GU.ayuda)return cierraAyuda();larga();const a=GU.antes;GU=null;({D,Q,I,J,N,PZ,LL,SEL,ZC,SX,SY,V,LISTA,DEJADO,RASTRO}=a);PULSO={};NOPUEDE={};D.guia=1;D.mano=1;guardar();M.cargar(motor(V=='dibujo'?N:vacio()));M.frena();pedir()}
// ----- La pista: las explicaciones, una tras otra, como un audio con marcas -----
// se pausa, salta de marca en marca, adelanta, retrocede y se arrastra. Ir a un punto es rehacer su explicación sin dibujar hasta ahí
const REPR=110,PASO=16,SALTO=3000,DUR=new Map();
const pista=()=>({now:performance.now(),real:0,acum:0,dt:PASO,t:0,seg:0,pausa:0,relojes:[]});
const abre=i=>{if(GU.ayuda){if(GU.luz){GU.luz.soltar();GU.luz=null}GU.seg=i;GU.t=0;GU.fin=0;GU.relojes=[];GU.H=reposo();GU.onda=null;GU.baja=0;GU.mov=0;GU.tecla=null;GU.gen=obraAyuda(i)}else va(GU.segs[i])};
function latido(){GU.now+=PASO;GU.t+=PASO;GU.dt=PASO;for(const r of GU.relojes.splice(0)){if(r.muerto)continue;if(r.en<=GU.now)r.f();else GU.relojes.push(r)}if(!GU.ayuda)L=medir();return GU.gen.next().done}
// cuánto dura una explicación: se la recorre entera una vez, sin mostrarla
function dura(i){const k=(GU.ayuda?'a':'g'+GU.segs[i])+innerWidth+'x'+innerHeight;let d=DUR.get(k+':'+i);if(d==null){const f=GU.fija,s=GU.seg;GU.ff=1;abre(i);for(let n=0;n<6000&&!latido();n++);d=GU.t;DUR.set(k+':'+i,d);abre(i);GU.fija=f;GU.ff=0}return d}
function ir_a(i,ms){const n=GU.segs.length;i=Math.max(0,Math.min(n-1,i));const d=dura(i);ms=Math.max(0,Math.min(d,ms));GU.ff=1;abre(i);while(GU.t+PASO<=ms&&!latido());GU.ff=0;if(GU.t+PASO>d&&i==n-1){GU.fin=1;GU.pausa=1}GU.acum=0}
function salta(ms){let i=GU.seg,t=GU.t+ms;if(t<0){if(!i)t=0;else{i--;t=Math.max(0,dura(i)+t)}}else if(t>=dura(i)){if(i<GU.segs.length-1){i++;t=0}else t=dura(i)}ir_a(i,t)}
// dónde va, de 0 a 1: cada explicación ocupa el mismo tramo de la barra
const donde=()=>GU.fin?1:(GU.seg+Math.min(1,GU.t/(DUR.get((GU.ayuda?'a':'g'+GU.segs[GU.seg])+innerWidth+'x'+innerHeight+':'+GU.seg)||GU.t+1)))/GU.segs.length;
function avanza(){const r=performance.now(),el=Math.min(100,GU.real?r-GU.real:PASO);GU.real=r;if(!M.listo())return;dura(GU.seg);
 if(GU.quiere!=null){const f=GU.quiere*GU.segs.length,i=Math.min(GU.segs.length-1,Math.floor(f));GU.quiere=null;GU.fija=0;ir_a(i,(f-i)*dura(i));return}
 if(GU.pausa||GU.arr)return;GU.acum+=el;while(GU.acum>=PASO){GU.acum-=PASO;if(latido()){if(GU.fija)abre(GU.seg),GU.fija=1;else sigueGuia();break}}}
const CONTROLES=['inicio','anterior','atrasa','sigue','adelanta','proxima'];
const controles=()=>{const w=innerWidth,h=innerHeight,g=6,bw=Math.min(72,(w-24-g*5)/6),x0=(w-6*bw-5*g)/2;return CONTROLES.map((id,i)=>({id,x:x0+i*(bw+g),y:h-60,w:bw,h:46}))},riel=()=>({x:28,y:innerHeight-82,w:innerWidth-56});
function pintaPista(){const w=innerWidth,h=innerHeight,R=riel(),f=donde(),n=GU.segs.length;marco('pista',0,h-106,w,116,14);
 llena(R.x,R.y-4,R.w,8,4,'#6d5c9e');if(f>0)llena(R.x,R.y-4,Math.max(8,R.w*f),8,4,'#ffd35a');q.fillStyle='#140e24';for(let i=1;i<n;i++)q.fillRect(R.x+R.w*i/n-1,R.y-4,2,8);
 q.beginPath();q.arc(R.x+R.w*f,R.y,9,0,7);q.fillStyle='#ffd35a';q.fill();q.lineWidth=2;q.strokeStyle='#140e24';q.stroke();
 for(const b of controles()){const p=b.id=='sigue';marco(p?'hecho':'vio',b.x,b.y,b.w,b.h);icono(p?(GU.pausa?'jugar':'pausa'):b.id,b.x+b.w/2,b.y+b.h/2-1,2,p?TINTA:'#fff7e4')}}
// un toque en los controles; devuelve si era ahí
function tocaPista(x,y){const h=innerHeight;if(y<h-106)return false;const R=riel();
 if(y<h-64){GU.arr=1;GU.quiere=Math.max(0,Math.min(1,(x-R.x)/R.w));pedir();return true}
 const b=controles().find(b=>x>=b.x-3&&x<b.x+b.w+3);if(b)orden(b.id);return true}
function orden(id){GU.fija=0;const i=GU.seg;
 if(id=='sigue'){if(GU.fin){ir_a(0,0);GU.pausa=0}else GU.pausa=!GU.pausa;GU.acum=0}
 else{if(id=='inicio')ir_a(0,0);else if(id=='anterior')ir_a(GU.t>1200||GU.fin?i:i-1,0);else if(id=='proxima'){if(i<GU.segs.length-1)ir_a(i+1,0)}else salta(id=='atrasa'?-SALTO:SALTO)}
 suena('epoca',1);M.suena('epoca',1);pedir()}
// ----- la mano -----
const medio=b=>[b.x+b.w/2,b.y+b.h/2],cual=(id,j)=>L.B.find(b=>id=='juego'?b.id=='nivel'&&b.s=='juego':b.id==id&&(j==null||[b.gi,b.id=='nivel'||b.id=='doble'?b.i:b.j].includes(+j))),celda=c=>{const [x,y]=lugar(...xy(c));return[x+L.c/2,y+L.c/2]};
const evento=(f,[x,y])=>f({guia:1,pointerId:-9,clientX:x,clientY:y,type:'g'});
function*espera(ms){for(let t=0;t<ms;t+=GU.dt)yield}
function*mano2(p,ms=0){const a=GU.H.slice(),d=ms||250+Math.min(450,Math.hypot(p[0]-a[0],p[1]-a[1])*1.6);for(let t=0;t<d;t+=GU.dt){const u=t/d,v=u*u*(3-2*u);GU.H=[a[0]+(p[0]-a[0])*v,a[1]+(p[1]-a[1])*v];yield}GU.H=p}
function*toque(p,ms=140){yield*mano2(p);GU.baja=1;evento(bajo,p);yield*espera(ms);evento(sube,p);GU.baja=0;yield*espera(260)}
function*lleva(p,z){yield*mano2(p);GU.baja=1;evento(bajo,p);yield*espera(90);const a=p,d=280+Math.hypot(z[0]-p[0],z[1]-p[1])*3;for(let t=0;t<d;t+=GU.dt){GU.H=[a[0]+(z[0]-a[0])*t/d,a[1]+(z[1]-a[1])*t/d];evento(mueve,GU.H);yield}GU.H=z;evento(mueve,z);yield*espera(120);evento(sube,z);GU.baja=0;yield*espera(260)}
function*amaga(id,j){const b=cual(id,j);if(!b)return;yield*mano2(medio(b));GU.baja=1;G={b};yield*espera(200);GU.baja=0;G=null;yield*espera(120)}
function*elige(c){const b=L.B.find(b=>b.c==c);if(b&&PZ!=c)yield*toque(medio(b))}
// el motor, a su paso; lo largo de esperar, más rápido
function*cine(dsl,l=motor(N,herencia(D[Q][I],J)),v=1,sigue){if(!sigue){M.cargar(l);M.arranca()}let e=sigue?'play':M.frena();const K=M.K,paso=f=>{M.sigue(e);M.callado(f);e=M.frena()};let r=0;GU.cine=1;
 for(const a of (dsl+' w70').split(' ')){const m=/^([tx]|[rlw]?j?)(\d+)$/.exec(a),c=m[1],n=+m[2];if(c=='t'){paso(()=>M.setAct(n));continue}if(c=='x'){paso(()=>M.reiniciar(n));continue}
  // en la ayuda la mano aprieta el botón de cada movimiento: correr es mantenerlo, saltar es un toque
  const boton=GU.ayuda&&{l:'bl',r:'br',j:'bj'}[c];if(boton){const m=mandos()[boton];yield*mano2([m.x+m.w*.6,m.y+m.h*.72]);/* la yema abajo a la derecha: la flecha se sigue viendo */GU.baja=GU.mov=1;GU.tecla=[c=='l',c=='r',c=='j'];yield*espera(140)}
  if(c.endsWith('j'))M.KP.j=1;for(let i=0;i<n;){const toco=c=='j'&&i>=14;if(toco)GU.baja=0;r+=GU.dt*60/1000*v*(n>200?4:1);while(r>=1&&i<n){r--;i++;if(e=='win'&&++GU.cine>70)break;const y=e=='play';K.l=+(y&&c[0]=='l');K.r=+(y&&c[0]=='r');K.j=+(y&&c.endsWith('j'));GU.tecla=boton&&!toco?[K.l,K.r,K.j]:null;if(!y)M.KP.j=0;paso(()=>M.update())}K.l=K.r=K.j=0;if(GU.cine>70)break;yield}if(boton){GU.baja=GU.mov=0;GU.tecla=null}if(GU.cine>70)break}
 K.l=K.r=K.j=M.KP.j=0;GU.tecla=null;if(e=='win')D[Q][I].p[J].w=clave(D[Q][I],J);GU.gano=e=='win'}
function*obra(e){yield*espera(e.l?500:350);for(const s of e.f.split(';')){const [o,a,z]=s.split(' '),resto=s.slice(o.length+1);
  if(o=='espera')yield*espera(+a);
  else if(o=='elige')yield*elige(a);
  else if(o=='boton'){const b=cual(a,z);if(b)yield*toque(medio(b))}
  else if(o=='amaga')yield*amaga(a,z);
  else if(o=='apreta'){const b=cual(a,a=='pantalla'?1:0);if(b)yield*toque(medio(b),1150)}
  else if(o=='mantiene')yield*toque(celda(a),700);
  else if(o=='lleva')yield*lleva(celda(a),celda(z));
  else if(o=='mapa'){const p=L.mapa;yield*lleva([p.x+p.w*.12,p.y+p.h/2],[p.x+p.w*.85,p.y+p.h/2]);yield*lleva([p.x+p.w*.85,p.y+p.h/2],[p.x+p.w*.12,p.y+p.h/2])}
  else if(o=='cara'){const p=medio(cual('epoca',a)),f=celda(z);yield*mano2(p);GU.baja=1;for(let t=0;t<900;t+=GU.dt){GU.H=[p[0]+(f[0]-p[0])*t/900,p[1]+(f[1]-p[1])*t/900];GU.lleva=+a;yield}GU.lleva=null;GU.baja=0;const l=motor(N),c=xy(z);l.ini[1]=[c[0]+1,c[1]+8];yield*cine(e.ju,l);GU.cine=0}
  else if(o=='juega'){yield*amaga('jugar');yield*cine(resto);const t=D[Q][I];if(!J&&t.p[1])t.h={k:clave(t,0),H:M.historia()};GU.cine=0;M.cargar(motor(N));M.frena();GU.ju=resto}
  else if(o=='repite'){yield*cine(GU.ju,undefined,+a);GU.cine=0;D[Q][I].p[J].r='w1'}
  else if(o=='gana'){const t=D[Q][I];t.p[0].w=clave(t,0)}
  else if(o=='telefono'||o=='hojas'){GU[o=='hojas'?'hojas':'tel']={u:0,a:+a,b:medio(cual(e.i[0]))};const q=o=='hojas'?GU.hojas:GU.tel;for(let t=0;t<1100;t+=GU.dt){q.u=t/1100;yield}q.u=1;if(o=='telefono'){yield*espera(300);yield*cine(resto);GU.cine=0;GU.tel=0}else{yield*espera(500);GU.hojas=0}}
  else{yield*elige(o);if(z)yield*lleva(celda(a),celda(z));else yield*toque(celda(a))}}
 yield*espera(500)}
// ----- La ayuda del juego -----
// La misma mano y el mismo motor: tocar la franja de otra época cambia a ella; un toque reinicia la activa y aparece deshacer arriba; apretado, todo el nivel
// lo que queda entre el botón de salir y la pista
const hueco=()=>({x:12,y:64,w:innerWidth-24,h:innerHeight-REPR-66}),
 pantalla=()=>{if(!GU.pant)encuadre(innerWidth,innerHeight);return GU.pant},
 mandos=()=>{const p=pantalla(),bw=Math.min(56,(p.w-48)/4.7),y=p.y+p.h-66,x=p.x+14,d=p.x+p.w-14-bw,ba=bw*1.34;return{bl:{x,y,w:bw,h:52},br:{x:x+bw+8,y,w:bw,h:52},ba:{x:d-8-ba,y,w:ba,h:52},bj:{x:d,y,w:bw,h:52}}},
 botonAyuda=()=>mandos().ba,deshacerAyuda=()=>{pantalla();const P=GU.peli;return{x:P.x+P.w-46,y:P.y+8,w:40,h:36}},reposo=()=>[innerWidth*.72,mandos().ba.y-34];
function ayuda(){const volver=M.aparte();GU={ayuda:1,volver,undo:0,segs:[0,1,2,3],...pista()};DEDOS.clear();G=null;document.body.classList.add('editor');lz.setAttribute('aria-label','Ayuda');abre(0);pedir()}
function cierraAyuda(){if(GU.luz)GU.luz.soltar();const v=GU.volver;GU=null;document.body.classList.remove('editor');lz.setAttribute('aria-label','Editor de niveles');M.K.l=M.K.r=M.K.j=M.KP.j=0;v()}
function*obraAyuda(parte){const n=muestra([2,'.........1./.........##/.........##/.E......2##'],'s 5,8'),dedo=()=>medio(botonAyuda());
 const hace=(f)=>{M.sigue('play');M.callado(f);M.frena()},pasa=d=>cine(d,null,1,1);
 function*toca(){yield*mano2(dedo());GU.baja=1;yield*espera(160);hace(()=>M.reiniciar(M.act));GU.baja=0;GU.undo=1;yield*espera(250);yield*mano2(reposo());yield*pasa('w1')}
 function*vuelve(){yield*espera(300);yield*mano2(medio(deshacerAyuda()));GU.baja=2;yield*espera(200);hace(()=>M.deshacer());GU.baja=0;GU.undo=0;yield*espera(250);yield*mano2(reposo());yield*pasa('w1')}
 function*cambia(k){encuadre(innerWidth,innerHeight);const P=GU.peli,[y,h]=M.franja(k),p=[P.x+P.w*.62,P.y+P.h*(y+h*.55)];yield*mano2(p,700);GU.baja=1;GU.onda=p;GU.t0=ahora();yield*espera(220);hace(()=>M.setAct(k));GU.baja=0;yield*pasa('w1');GU.onda=null;yield*mano2(reposo())}
 // lo que ya pasó antes de esta explicación, de un tirón
 const ya=dsl=>{for(const t of dsl.split(' ')){const c=t.replace(/\d+$/,''),m=+t.slice(c.length);if(c=='t'){hace(()=>M.setAct(m));continue}for(let i=0;i<m;i++){M.K.l=+(c=='l');M.K.r=+(c=='r');hace(()=>M.update())}M.K.l=M.K.r=0}};
 const sparks=()=>GU.ff?{soltar(){},estallar(){}}:M.chispas({radio:11.7,getBoundingClientRect:()=>{const b=botonAyuda();return{left:b.x,top:b.y,width:b.w,height:b.h}}});
 GU.undo=0;GU.cine=0;M.cargar(motor(n));M.arranca();M.frena();
 if(parte==0){yield*espera(500);yield*pasa('w10 j30 w30 r60');yield*cambia(2);yield*pasa('r35');yield*cambia(1);yield*pasa('l20');yield*cambia(2)}
 else{ya('w10 r60 t2 r35');
  if(parte==1){yield*espera(500);yield*toca();yield*espera(700)}
  else if(parte==2){hace(()=>M.reiniciar(M.act));GU.undo=1;yield*espera(400);yield*vuelve()}
  else{yield*espera(400);yield*mano2(dedo());GU.baja=1;GU.luz=sparks();yield*espera(1000);GU.luz.estallar();GU.luz=null;hace(()=>M.reiniciarNivel());GU.baja=0;GU.undo=1;yield*espera(250);yield*mano2(reposo());yield*pasa('w1');yield*vuelve()}}
 yield*espera(900)}
// dónde va la película en la ayuda (la mano la necesita aunque no se esté dibujando)
function encuadre(w,h){const c=M.pinta(),A=hueco(),k=Math.min((A.w-28)/c.width,(A.h-84)/c.height),W=c.width*k,H=c.height*k,t=H+84,y=A.y+(A.h-t)/2;GU.pant={x:A.x,y,w:A.w,h:t};GU.peli={x:(w-W)/2,y:y+14,w:W,h:H};return c}
// todo lo que se ve va adentro de una pantalla de video, así se entiende que es para mirar; afuera quedan salir y la pista
function pintaAyuda(w,h){const c=encuadre(w,h),{x,y:py,w:W,h:H}=GU.peli,p=pantalla(),m=mandos(),t=GU.tecla||[];
 q.fillStyle='rgba(43,31,63,.72)';q.fillRect(0,0,w,h);llena(p.x,p.y,p.w,p.h,18,'#140e24');llena(p.x+6,p.y+6,p.w-12,p.h-12,12,'#8fa6dd');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(c,x,py,W,H);
 marco(0,12,14,44,44);icono('back',34,36,2);
 // los controles del juego: se hunden y se encienden cuando el personaje se mueve
 const tecla=(b,on,dibujo)=>{const v=b.y+(on?3:0);marco(on?'vio':0,b.x,v,b.w,b.h,11);dibujo(b.x+b.w/2,v+b.h/2,on?'#fff7e4':TINTA)};
 tecla(m.bl,t[0],(a,b,c)=>icono('left',a,b,1.7,c));tecla(m.br,t[1],(a,b,c)=>icono('right',a,b,1.7,c));tecla(m.bj,t[2],(a,b,c)=>icono('up',a,b,1.7,c));
 tecla(m.ba,GU.baja==1&&!GU.onda&&!GU.mov,(a,b,c)=>{icono('reset',a-m.ba.w*.2,b,1.9,c);dibCabeza(2-M.act,a,b-12,32,1)});
 if(GU.undo){const d=deshacerAyuda(),v=d.y+(GU.baja==2?2:0);marco(GU.baja==2?'on':0,d.x,v,d.w,d.h);icono('undo',d.x+d.w/2,v+d.h/2,2,'#7a6652')}
 if(GU.onda){const u=Math.min(1,(ahora()-GU.t0)/600);for(const [f,g] of [['#2b1f3f',7],['#fff7e4',3]]){q.strokeStyle=f;q.lineWidth=g;q.globalAlpha=1-u;q.beginPath();q.arc(...GU.onda,10+34*u,0,7);q.stroke()}q.globalAlpha=1}dibMano(GU.H,GU.baja)}
M.ayuda=ayuda;
// ----- lo que se ve de más -----
const llave=b=>b.id=='pieza'?b.c:b.id=='nivel'?b.s=='juego'?'juego':'mios':b.id;
function pintaGuia(){const e=GU.e,es=[L.lx||0,L.ly||0,L.lw||L.w,(L.mapa?L.mapa.y+L.mapa.h:(L.ly||0)+(L.lh||0))-(L.ly||0)],dib=V=='dibujo';
 const pelicula=(x,y,w,h)=>{const c=M.pinta(),k=Math.min(w/c.width,h/c.height),W=c.width*k,H=c.height*k;q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(c,x+(w-W)/2,y+(h-H)/2,W,H)};
 if(dib&&(GU.cine||GU.tel)){q.clearRect(es[0]-3,es[1]-3,es[2]+6,es[3]+6);if(!GU.tel)pelicula(...es)}
 // lo demás, en sombra
 q.fillStyle='rgba(43,31,63,.55)';const hueco=(x,y,w,h,r)=>{q.moveTo(x+r,y);q.arcTo(x+w,y,x+w,y+h,r);q.arcTo(x+w,y+h,x,y+h,r);q.arcTo(x,y+h,x,y,r);q.arcTo(x,y,x+w,y,r);q.closePath()};q.beginPath();q.rect(0,0,L.w,innerHeight);if(dib){q.rect(es[0],es[1]-3,es[2],(L.lh||0)+6);const m=L.mapa;if(m)hueco(m.x-3,m.y-3,m.w+6,m.h+6,3)}const luz=[],otras=[],P=L.B.filter(b=>b.id=='pieza');let primero=0;
 if(P.length){const p=L.pal;otras.push(p);hueco(p.x,p.y,p.w,p.h,11)}for(const b of L.B){const c=llave(b);if(b.id=='guia'||b.id=='volver'||e.i.includes(c)&&!(c=='juego'&&primero++)&&!(GU.e.l&&c=='mios'&&b.i)){if(b.id!='pieza'&&!(b.id=='guia'&&P.length))hueco(b.x,b.y,b.w,b.h,b.id=='epoca'?6:11);if(b.id!='guia'&&(b.id!='volver'||e.i.includes('volver')))luz.push(b)}else if(b.id!='doble'&&b.id!='pieza'&&!(b.id=='nivel'&&e.i.includes('doble'))&&GUIAS.some(e=>e.i.includes(c))){if(b.id!='epoca'){hueco(b.x,b.y,b.w,b.h,11);otras.push(b)}}}q.fill('evenodd');
 // lo que también se puede tocar, apenas en sombra
 q.fillStyle='rgba(43,31,63,.3)';q.beginPath();for(const b of otras)hueco(b.x,b.y,b.w,b.h,11);if(P.length)for(const b of [...luz,...L.B.filter(b=>b.id=='guia')])if(b.id=='pieza'||b.id=='guia')hueco(b.x,b.y,b.w,b.h,8);q.fill('evenodd');
 const u=.5+.5*Math.sin(ahora()/200);q.lineWidth=3;q.strokeStyle='rgba(242,182,50,'+(.45+.55*u)+')';for(const b of luz)if(!(GU.e.l&&V!='lista'))borde(b.x+1.5,b.y+1.5,b.w-3,b.h-3,9);
 const T=GU.tel;if(T){const h=es[3]*.92,w=Math.min(es[2]*.9,h*.62),x=es[0]+(es[2]-w)/2,y=es[1]+(es[3]-h)/2,f=Math.min(1,T.u*1.6);q.globalAlpha=Math.min(1,T.u*4);llena(x,y,w,h,18,'#2b1f3f');llena(x+9,y+16,w-18,h-40,8,'#8fb7ee');q.fillStyle='#fff7e4';q.fillRect(x+w/2-12,y+h-15,24,5);q.globalAlpha=1;
  if(GU.cine)pelicula(x+9,y+16,w-18,h-40);else{const X=T.b[0]+(x+w/2-T.b[0])*f,Y=T.b[1]+(y+h/2-T.b[1])*f;q.save();q.translate(X,Y);q.scale(2.4,2.4);eslabon(0,0);q.restore()}}
 const O=GU.hojas;if(O){const X=L.w/2,Y=L.h*.62,a=O.a,v=O.u;llena(X-48,Y-44,96,88,14,'#fff7e4');icono('hoja',X,Y,7);D.mios.forEach((t,i)=>{const b=L.B.find(b=>b.id=='nivel'&&b.s=='mios'&&b.i==i);if(!b)return;const im=mini(t.p[0]);if(!im)return;const k=Math.max(0,Math.min(1,v*1.5-i*.4)),w=a?1-k:k,f=.25+.75*w;q.globalAlpha=a?1-k*.9:.1+k*.9;const x=X+(b.x+b.w/2-X)*w,y=Y+(b.y+b.h/2-Y)*w;q.imageSmoothingEnabled=true;q.drawImage(im,x-b.w*f/2,y-b.h*f/2,b.w*f,b.h*f);q.globalAlpha=1})}
 if(GU.lleva!=null)dibCabeza(GU.lleva,GU.H[0]-26,GU.H[1]-50,52,1);
 if(!GU.cine&&!GU.tel&&!GU.hojas)dibMano(GU.H,GU.baja)}
const bed=document.createElement('button');bed.className='top hid';bed.id='bed';bed.setAttribute('aria-label','Crear niveles');
bed.innerHTML=M.ico('lapiz',2);
document.getElementById('bo').after(bed);
bed.addEventListener('click',()=>{D.visto=1;guardar();V='lista';LISTA=0;mostrar();M.alMenu()});
{
M.alMenu=()=>{bed.classList.toggle('hid',!M.abierto());bed.classList.toggle('pulse',!D.visto);estrena()};
// ----- Se habilita el editor -----
// Al volver de los créditos, el lápiz dibuja un nivel, el nivel se achica y se vuelve el botón del menú. Una sola vez; un toque lo adelanta.
const ov=document.getElementById('ov'),CALMA=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches,
 // lo que dibuja, en orden: dónde va, cuántos casilleros, cuánto tarda, cómo suena y qué pieza es
 TRAZOS=[[4,8,1,1,.3,'tabla','#'],[5,7,1,2,.3,'tabla','#'],[9,7,5,2,.3,'tabla','#'],[11,6,3,1,.3,'tabla','#'],[6,8,3,1,.3,'tabla','^'],[11,5,1,1,.42,'estrella','1'],[2,8,1,1,.42,'epoca','A']],T1=.5;
let fila=T1;for(const t of TRAZOS){t.t=fila;fila+=t[4]}
const T2=fila,T3=T2+.4,T4=T3+.7,T5=T4+2.4;
let ES=null,LAPIZ=null;
// el lápiz grande, con la misma grilla de píxeles que los objetos; la punta queda abajo a la izquierda
function lapizGrande(){if(LAPIZ)return LAPIZ;const n=32,u=4,c=lienzo(n*u,n*u),x=c.getContext('2d'),P={},col=(i,j)=>{const s=(i+j-2)/1.414,d=(i-j)/1.414,l=s<8?s*.47:3.8;if(s<0||s>37||Math.abs(d)>l)return'';
  const k=d<-1.3?0:d<1.4?1:2;return s<2.8?'#3b2147':s<8?['#ffe7bd','#f0c78c','#cf9a63'][k]:s<30?['#a88be6','#7c5fc4','#57409a'][k]:s<32.5?['#ffe08a','#e9b13c','#b57a24'][k]:['#f9b9c0','#e88a98','#b95f74'][k]};
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=col(i-1,j-1);if(v)P[i+','+j]=v}
 for(const k in P){const [i,j]=k.split(',').map(Number);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(!P[(i+a)+','+(j+b)]){x.fillStyle='#2b1830';x.fillRect((i+a)*u,(n-1-j-b)*u,u,u)}}
 for(const k in P){const [i,j]=k.split(',').map(Number);x.fillStyle=P[k];x.fillRect(i*u,(n-1-j)*u,u,u)}return LAPIZ=c}
// el nivel con las primeras k piezas; el personaje y la estrella que todavía no están quedan fuera del recorte
function etapa(k){const d=vacio().d.map((f,y)=>[...f].map(()=>y==9?'#':'.')),vuelve=M.aparte(),f=lienzo(1920,600),c=lienzo(960,600);TRAZOS.slice(0,k).forEach(([x,y,a,b,,,p])=>{for(let i=x;i<x+a;i++)for(let j=y;j<y+b;j++)d[j][i-1]=p});
 for(const [p,x] of [['A',20],['1',25]])if(!d.some(f=>f.includes(p)))d[8][x]=p;pintar(f,{g:1,d:d.map(f=>f.join('')),w:''});vuelve();c.getContext('2d').drawImage(f,0,0);return c}
function estrena(){if(ES||!M.listo()||ov.classList.contains('portada')||ov.classList.contains('hid')||document.body.classList.contains('editor')||!M.recien(D.luz||D.visto))return;
 const c=lienzo(1,1);c.id='edl';c.setAttribute('aria-hidden','true');c.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:25;touch-action:none';document.body.appendChild(c);
 ES={c,f:[],t:CALMA?T4:0,de:0,n:0,polvo:[],cae:0};bed.style.visibility='hidden';c.addEventListener('click',e=>{const m=bed.getBoundingClientRect();if(ES.t<T4){ES.t=T4;ES.polvo=[]}else{const dentro=e.clientX>=m.left-8&&e.clientX<=m.right+8&&e.clientY>=m.top-8&&e.clientY<=m.bottom+8;fin();if(dentro)bed.click()}});
 if(M.recien(0)!=2){D.luz=1;guardar()}requestAnimationFrame(estrenando)}
const fin=()=>{bed.style.visibility='';ES.c.remove();ES=null},suave=u=>u<=0?0:u>=1?1:u*u*(3-2*u),rebota=u=>u<=0?0:u>=1?1:1+2.2*(u-1)**3+1.2*(u-1)**2;
function estrenando(t){if(!ES)return;ES.t+=ES.de?Math.min(100,t-ES.de)/1000:0;ES.de=t;if(!CALMA&&ES.f.length<=TRAZOS.length)ES.f.push(etapa(ES.f.length));if(ES.t>=T5||ov.classList.contains('hid')){fin();return}const qq=q;q=ES.c.getContext('2d');try{verEstreno(ES.t)}finally{q=qq}requestAnimationFrame(estrenando)}
// el panel va centrado, sin rozar los botones del menú: al lado del de jugar si están en fila, debajo de las opciones si están en columna
function panel(w,h){const g=document.getElementById('go').getBoundingClientRect(),o=document.getElementById('bo').getBoundingClientRect(),fila=g.right<w/2,cel=Math.max(12,Math.min((w-(fila?2*(g.right+14):24)-20)/16,(h-40)/10,34)),P={cel,w:cel*16+20,h:cel*10+20};P.x=(w-P.w)/2;P.y=(h-P.h)/2;if(!fila)P.y=Math.max(P.y,Math.min(o.bottom+14,h-P.h-14));return P}
function verEstreno(t){const w=innerWidth,h=innerHeight,dp=Math.min(2,window.devicePixelRatio||1),c=ES.c;if(c.width!=Math.round(w*dp)||c.height!=Math.round(h*dp)){c.width=Math.round(w*dp);c.height=Math.round(h*dp)}
 q.setTransform(dp,0,0,dp,0,0);q.clearRect(0,0,w,h);const m=bed.getBoundingClientRect(),B={x:m.left,y:m.top,w:m.width,h:m.height},ub=B.h/18,X=B.x+B.w/2,Y=B.y+B.h/2;
 q.fillStyle='rgba(43,31,63,'+.8*Math.min(1,t/.3)*(1-suave((t-T5+.5)/.5))+')';q.fillRect(0,0,w,h);
 if(t<T4&&ES.f.length){const P=panel(w,h),v=suave((t-T3)/(T4-T3)),en=suave(t/.3),L2=(a,b,k=v)=>a+(b-a)*k,R={w:L2(P.w,B.w)*en,h:L2(P.h,B.h)*en},mx=L2(P.x+P.w/2,X),my=L2(P.y+P.h/2,Y)-Math.sin(v*Math.PI)*Math.min(50,h*.05);R.x=mx-R.w/2;R.y=my-R.h/2;
  if(en>.02){marco(0,R.x,R.y,R.w,R.h,12);const k=R.w/P.w,ix=R.x+10*k,iy=R.y+10*k,iw=R.w-20*k,ih=R.h-20*k,S=iw/960,V=ih/600;q.save();q.globalAlpha=1-suave((v-.3)/.6);q.beginPath();q.rect(ix,iy,iw,ih);q.clip();q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';const hay=TRAZOS.filter(T=>t>=T.t+T[4]*.55).length,u=hay?(t-TRAZOS[hay-1].t)/TRAZOS[hay-1][4]-.55:1,ya=u<.45&&ES.f[hay];q.drawImage(ES.f[Math.min(ES.f.length-1,ya?hay-1:hay)],ix,iy,iw,ih);
   if(ya){const [x,y,a,b]=TRAZOS[hay-1],g=.6+.4*rebota(u/.45),ab=y+b>8?28:0,A=b*60+34+ab;q.drawImage(ya,x*60-10,y*60-34,a*60+20,A,ix+(x+a/2)*60*S-(a*30+10)*S*g,iy+(y+b)*60*V-(b*60+34)*V*g,(a*60+20)*S*g,A*V*g)}q.restore();
   // la punta llega a cada lugar y recién ahí aparece la pieza; al final, el lápiz se acomoda y es el dibujo del botón
   const en2=T=>[ix+(T[0]+T[2]*.55)*60*S,iy+(T[1]+T[3]*.5)*60*V],medio=[ix+iw*.44,iy+ih*.58];let p0=medio,p1=medio,f=1;for(const T of TRAZOS)if(t>=T.t){p0=p1;p1=en2(T);f=suave((t-T.t)/T[4]/.55)}if(t>=T2){p0=p1;p1=medio;f=suave((t-T2)/.35)}
   TRAZOS.forEach((T,i)=>{if(ES.cae==i&&t>=T.t+T[4]*.55){ES.cae++;suena(T[5],1);const [x,y]=en2(T);polvo(x,y,8,P.cel*3)}});
   const tiembla=t>T1&&t<T2&&f>=1?Math.sin(t*50)*P.cel*.07:0,k2=suave(v*1.5),l=L2(P.cel*1.9,ub*11,k2)*rebota((t-.15)/.3),x=L2(p0[0]+(p1[0]-p0[0])*f+tiembla,mx-4.5*ub,k2),y=L2(p0[1]+(p1[1]-p0[1])*f-tiembla,my+4.5*ub,k2),z=suave((v-.75)/.25);
   if(l>0){q.globalAlpha=1-z;q.drawImage(lapizGrande(),x-l*.06,y-l*.94,l,l);q.globalAlpha=z;if(z)icono('lapiz',x+4.5*ub,y-4.5*ub,ub);q.globalAlpha=1}}}
 else if(t>=T4){const u=t-T4,g=CALMA?1:u<.4?1+.1*Math.sin(u/.4*Math.PI*2)*(1-u/.4):1+.07*Math.max(0,Math.sin((u-.5)/.6*Math.PI*2))*(u>.5&&u<1.7?1:0);if(!ES.llego){ES.llego=1;suena('llave',1);if(!CALMA)polvo(X,Y,22,150,B.w/2+6,B.h/2+6)}
  // brillo en escalones, sin llegar al botón de al lado
  q.save();q.translate(X,Y);q.scale(g,g);q.translate(-X,-Y);const al=Math.min(1,u/.15)*(1-suave((t-T5+.5)/.5));for(const [d,a] of [[10,.28],[6,.5],[3,.95]]){q.fillStyle='rgba(255,224,138,'+a*al+')';const x=B.x-d,y=B.y-d,W=B.w+2*d,H=B.h+2*d,r=4+d;q.beginPath();q.moveTo(x+r,y);q.arcTo(x+W,y,x+W,y+H,r);q.arcTo(x+W,y+H,x,y+H,r);q.arcTo(x,y+H,x,y,r);q.arcTo(x,y,x+W,y,r);q.closePath();q.fill()}
  marco(0,B.x,B.y,B.w,B.h,10);icono('lapiz',X,Y,ub);q.restore()}
 const dt=1/60;ES.polvo=ES.polvo.filter(o=>(o.v-=dt*1.25)>0);for(const o of ES.polvo){o.x+=o.a*dt;o.y+=o.b*dt;o.b+=160*dt;q.globalAlpha=Math.min(1,o.v*2);q.fillStyle=o.c;const l=Math.round(o.l*(.5+o.v/2));q.fillRect(Math.round(o.x-l/2),Math.round(o.y-l/2),l,l)}q.globalAlpha=1}
function polvo(x,y,n,f,rx=0,ry=0){for(let i=0;i<n;i++){const k=++ES.n,a=rx?i/n*Math.PI*2:i/n*Math.PI*2+k,v=f*(.5+.5*((k*7)%10)/10),C=Math.cos(a),S=Math.sin(a);ES.polvo.push({x:x+C*rx,y:y+S*ry,a:C*v,b:S*v-f*.3,v:1,l:3+(k*5)%4,c:['#fff7e4',ORO,'#b79ae8','#ffe9a0'][k%4]})}}
ov.addEventListener('click',()=>setTimeout(M.alMenu));M.alMenu();}
lz.addEventListener('pointerdown',bajo);addEventListener('pointermove',mueve);for(const t of ['pointerup','pointercancel'])addEventListener(t,sube);lz.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
lz.addEventListener('wheel',e=>{if(GU)return;if(V=='lista')LISTA=Math.max(0,Math.min(L.fin,LISTA+e.deltaY));else if(e.ctrlKey){if(e.preventDefault)e.preventDefault();acercar(L.c*Math.exp(-e.deltaY/200),(e.clientX-L.lx)/L.c+SX,(e.clientY-L.ly)/L.c+SY,e.clientX,e.clientY)}else SX=Math.max(0,Math.min(L.max,SX+(e.deltaX||e.deltaY)/60));pedir()},{passive:false});
addEventListener('resize',pedir);
// con teclado: flechas mueven el casillero (o el área), Enter o espacio pone, Suprimir borra, , y . cambian de pieza, + y - acercan, P prueba, ? abre la guía
addEventListener('keydown',e=>{if(GU){const o={' ':'sigue',ArrowLeft:'atrasa',ArrowRight:'adelanta'}[e.key];if(o){if(e.preventDefault)e.preventDefault();orden(o);return}if(!/^(Shift|Control|Alt|Meta)/.test(e.key))cierraGuia();return}if(e.key=='?'&&!JUEGA&&document.body.classList.contains('editor')){e.preventDefault();guia();return}if(JUEGA||V!='dibujo'||!L||!document.body.classList.contains('editor'))return;const k=e.key.length>1?e.key:e.key.toLowerCase(),usa=f=>{e.preventDefault();if(!D.mano){D.mano=1;guardar()}f();pedir()};
 if(e.ctrlKey||e.metaKey){if(k=='z'||k=='y')usa(()=>accion({id:e.shiftKey||k=='y'?'rehacer':'atras'}));return}
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k],hace=f=>usa(()=>{const a=estado();if(cambiar(f()))suena('tabla',1);else suena('cerrada',1);anotar(a)});
 if(d&&SEL&&!CURSOR){usa(()=>{const a=estado(),m=correrlo(N,SEL,SEL.x+d[0],SEL.y+d[1]);if(m){SEL=m[1];mirar(SEL);cambiar(m[0]);anotar(a)}});return}
 if(d){usa(()=>{CURSOR=CURSOR?[Math.max(0,Math.min(AN-1,CURSOR[0]+d[0])),Math.max(0,Math.min(AL-1,CURSOR[1]+d[1]))]:[Math.ceil(SX)+2,AL-2];mirar({x:CURSOR[0],y:CURSOR[1],w:1,h:1})});return}
 if((k=='Enter'||k==' ')&&CURSOR&&PZ!='area')hace(()=>PZ=='goma'?borrar(N,...CURSOR):poner(N,PZ,...CURSOR));
 else if((k=='Delete'||k=='Backspace')&&(CURSOR||SEL))hace(()=>SEL&&!CURSOR?vaciar(N,SEL):borrar(N,...CURSOR));
 else if(k==','||k=='.')usa(()=>{const v=L.B.filter(b=>b.id=='pieza').map(b=>b.c);PZ=v[(v.indexOf(PZ)+(k=='.'?1:v.length-1))%v.length];if(PZ!='area'){SEL=null;if(!suelta(PZ))LL=PZ}});
 else if(k=='+'||k=='-')usa(()=>{const x=L.lx+L.lw/2,y=L.ly+L.lh/2;acercar(L.c*(k=='+'?1.2:1/1.2),(x-L.lx)/L.c+SX,(y-L.ly)/L.c+SY,x,y)});
 else if(k=='p')usa(()=>accion({id:'jugar'}))});
M.editor={GUIAS,guiando:()=>GU,valido,motor,copia,poner,borrar,avisos,repetir,comprobar,anotar(n,H,f){P=nueva(n,H);const g=f(),p=P;P=null;cierre(p);return g?p.t.join(''):''},llevar,espejar,llenar,vaciar,epocas,vacio,huella,ganado,entero,herencia,deTexto,aTexto,aCodigo,deCodigo,link,recibido,JUEGO,aRespaldo,deRespaldo,traer,ver:()=>({V,Q,I,J,N,T:D[Q]&&D[Q][I],D,SX,SY,PZ,SEL,CURSOR,AVISA,RASTRO,SOBRA,HIS:D[Q]&&D[Q][I]?D[Q][I].a||[]:[],JUEGA,L})};// para las pruebas
}
