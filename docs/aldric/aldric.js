// Aldric, la voix du maître du jeu, calculée sur l'appareil du joueur : Pocket TTS (Kyutai) et onnxruntime.
// Le modèle a été réécrit en un seul graphe à boucle : il rend 12 instants de voix (0,96 s) par appel, sans recopier sa mémoire à chaque pas.
importScripts("../voix/ort.wasm.min.js","mots.js");
const ici=new URL("./",self.location.href).href,BOUT=12,COUCHE=24*16*64,PLACE=560;
ort.env.wasm.wasmPaths=new URL("../voix/",ici).href;ort.env.logLevel="error";
ort.env.wasm.numThreads=self.crossOriginIsolated?Math.max(1,Math.min(4,Math.floor((navigator.hardwareConcurrency||4)/2))):1;
let session=null,mots=null,oublie=0,voixK,voixV,T0=0,k,v,deco=null;const attente=new Map();
const FICHIERS={"cerveau-0.bin":0,"cerveau-1.bin":0,"cerveau-2.bin":0,"cerveau-3.bin":0,"decodeur.onnx":0,"aldric.bin":0};
async function charger(f,dire){ // gardé par le navigateur après la première fois
 const url=ici+f;let c=null;try{c=await caches.open("voix-aldric-1");const r=await c.match(url);if(r){const b=new Uint8Array(await r.arrayBuffer());dire?.(b.length);return b}}catch{}
 const r=await fetch(url);if(!r.ok)throw Error(f);const l=r.body.getReader(),p=[];let n=0;
 for(;;){const{done,value}=await l.read();if(done)break;p.push(value);n+=value.length;dire?.(n)}
 const b=new Uint8Array(n);let i=0;for(const x of p){b.set(x,i);i+=x.length}
 try{await c?.put(url,new Response(b))}catch{}return b}
function demi(u){ // demi-précision vers simple précision
 const t=new Uint32Array(1),f=new Float32Array(t.buffer),r=new Float32Array(u.length);
 for(let i=0;i<u.length;i++){const h=u[i],e=h>>10&31,m=h&1023;if(e===0)r[i]=(h&32768?-1:1)*m*2**-24;else{t[0]=(h&32768)<<16|(e+112)<<23|m<<13;r[i]=f[0]}}return r}
async function preparer(total){
 const recu={};const suivre=f=>n=>{recu[f]=n;postMessage({t:"avance",x:Math.min(1,Object.values(recu).reduce((a,x)=>a+x,0)/total)})};
 const[b0,b1,b2,b3,d,voix]=await Promise.all(Object.keys(FICHIERS).map(f=>charger(f,suivre(f))));
 const[m,etats]=await Promise.all([charger("mots.model"),fetch(ici+"decodeur.json").then(r=>r.json())]);
 mots=SentencePieceTokenizer.fromBytes(m);
 const a=demi(new Uint16Array(voix.buffer)),n=a.length/2;T0=n/COUCHE;voixK=a.subarray(0,n);voixV=a.subarray(n);k=new Float32Array(PLACE*COUCHE);v=new Float32Array(PLACE*COUCHE);k.set(voixK);v.set(voixV);
 deco=new Worker(ici+"decodeur.js");const pret=new Promise((ok,non)=>{deco.onmessage=({data:x})=>{if(x.t==="pret")ok();else if(x.t==="panne")non(Error(x.e));else{const f=attente.get(x.n);attente.delete(x.n);f?.(x)}};deco.onerror=non});
 deco.postMessage({t:"preparer",modele:d,etats},[d.buffer]);
 let tout=new Uint8Array(b0.length+b1.length+b2.length+b3.length),i=0;for(const x of[b0,b1,b2,b3]){tout.set(x,i);i+=x.length}
 session=await ort.InferenceSession.create(tout,{executionProviders:["wasm"],graphOptimizationLevel:"all"});tout=null;await pret}
let numero=0;const decoder=(latents,debut)=>new Promise(ok=>{const n=++numero;attente.set(n,ok);deco.postMessage({t:"latents",n,latents,debut},[latents.buffer])});
const F=(a,d)=>new ort.Tensor("float32",a,d);
const hasard=n=>{const r=new Float32Array(n);for(let i=0;i<n;i++)r[i]=Math.sqrt(-2*Math.log(1-Math.random())*.7)*Math.cos(2*Math.PI*Math.random());return r};
// change la vitesse sans changer la hauteur : recolle des tranches de 40 ms là où elles se ressemblent le plus
class Vitesse{constructor(v){this.v=v;this.r=new Float32Array(0);this.p=0;this.q=null}
 passer(x,fin){if(Math.abs(this.v-1)<.03)return x;const a=new Float32Array(this.r.length+x.length);a.set(this.r);a.set(x,this.r.length);const H=480,out=[];let p=this.p;
  while(p+H*2+240<=a.length){let d=0;if(this.q){let m=-Infinity;for(let j=-Math.min(240,Math.floor(p));j<=240;j+=4){let s=0;for(let i=0;i<H;i+=4)s+=a[Math.floor(p)+j+i]*this.q[i];if(s>m){m=s;d=j}}}
   const o=Math.floor(p)+d,b=new Float32Array(H);for(let i=0;i<H;i++){const w=i/H;b[i]=this.q?this.q[i]*(1-w)+a[o+i]*w:a[o+i]}out.push(b);this.q=a.slice(o+H,o+2*H);p+=H*this.v}
  const g=Math.max(0,Math.floor(p)-240);this.r=a.slice(g);this.p=p-g;if(fin&&this.q)out.push(this.q);
  const n=out.reduce((s,b)=>s+b.length,0),r=new Float32Array(n);let i=0;for(const b of out){r.set(b,i);i+=b.length}return r}}
async function dire({id,texte,vitesse}){
 let t=texte.trim().replace(/\s+/g," ").replace(/;/g,",");if(/[\p{L}\d]$/u.test(t))t+=".";t=t[0].toUpperCase()+t.slice(1);
 const ids=mots.encodeIds("... "+t);if(!ids.length)throw Error("vide");
 let T=T0,avant=new Float32Array(32).fill(NaN),fin=1000n,jetons=BigInt64Array.from(ids,BigInt),premier=true,trames=0,calcul=0;const env=[],rythme=new Vitesse(vitesse||1);let suite=Promise.resolve(),muet=true;
 const couper=x=>{if(!muet)return x;for(let i=0;i<x.length;i+=240){let e=0;for(let j=i;j<Math.min(x.length,i+240);j++)e+=x[j]*x[j];if(e/240>4e-5){muet=false;const d=Math.max(0,i-1200),y=x.slice(d);for(let j=0;j<Math.min(240,y.length);j++)y[j]*=j/240;return y}}return new Float32Array(0)}; // retire le silence du début
 while(fin>0n&&T+jetons.length+BOUT+1<PLACE&&trames<500){
  const d=performance.now(),r=await session.run({jetons:new ort.Tensor("int64",jetons,[1,jetons.length]),avant:F(avant,[1,1,32]),bruit:F(hasard(BOUT*32),[BOUT,32]),fin_i:new ort.Tensor("int64",BigInt64Array.of(fin),[]),passe_k:F(k.subarray(0,T*COUCHE),[T,24,16,64]),passe_v:F(v.subarray(0,T*COUCHE),[T,24,16,64])});
  const l=new Float32Array(r.latents.data),n=l.length/32;fin=r.fin_s.data[0];avant=l.slice(-32);k.set(r.neuf_k.data,T*COUCHE);v.set(r.neuf_v.data,T*COUCHE);T+=r.neuf_k.dims[0];jetons=new BigInt64Array(0);trames+=n;calcul+=performance.now()-d;
  const dernier=fin<=0n||T+BOUT+1>=PLACE||trames>=500,debut=premier;premier=false;const v0=trames*80/calcul,son=decoder(l,debut);
  suite=suite.then(()=>son).then(x=>{if(x.e)throw Error(x.e);if(id>oublie){const s=rythme.passer(couper(x.son),dernier);postMessage({t:"bout",id,son:s,sr:24000,fin:dernier,allure:Math.min(v0,x.allure)/(vitesse||1)},[s.buffer])}});env.push(suite);suite.catch(()=>{});
  await new Promise(ok=>setTimeout(ok));if(id<=oublie)break}
 await suite}
let file=Promise.resolve();
onmessage=({data:m})=>{if(m.t==="oublier"){oublie=m.id;return}file=file.then(async()=>{
 try{if(m.t==="preparer"){await preparer(m.total);postMessage({t:"pret",fils:ort.env.wasm.numThreads})}else if(m.id<=oublie)postMessage({t:"rate",id:m.id});else await dire(m)}
 catch(e){postMessage({t:m.t==="preparer"?"panne":"rate",id:m.id,e:String(e)})}})};
