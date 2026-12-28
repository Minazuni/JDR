// Transforme les instants calculés par aldric.js en son. À part, pour travailler en même temps que lui.
importScripts("../voix/ort.wasm.min.js");
ort.env.wasm.wasmPaths=new URL("../voix/",self.location.href).href;ort.env.logLevel="error";ort.env.wasm.numThreads=1;
let session=null,etats=[],etat={},allure=0;
const neuf=()=>{etat={};for(const[nom,,type,forme,rempli]of etats){const n=forme.reduce((a,x)=>a*x,1),d=type==="int64"?new BigInt64Array(n):type==="bool"?new Uint8Array(n):new Float32Array(n);if(type==="float32"&&rempli==="nan")d.fill(NaN);if(rempli==="ones")d.fill(type==="int64"?1n:1);etat[nom]=new ort.Tensor(type,d,forme)}};
let file=Promise.resolve();
onmessage=({data:m})=>{file=file.then(async()=>{
 try{if(m.t==="preparer"){etats=m.etats;session=await ort.InferenceSession.create(m.modele,{executionProviders:["wasm"]});postMessage({t:"pret"});return}
  if(m.debut)neuf();const t=performance.now(),n=m.latents.length/32,r=await session.run({latent:new ort.Tensor("float32",m.latents,[1,n,32]),...etat}),sorties=new Set(etats.map(e=>e[1]));
  for(const[nom,s]of etats)etat[nom]=r[s];const son=new Float32Array(r[Object.keys(r).find(x=>!sorties.has(x))].data);allure=n*80/(performance.now()-t);postMessage({n:m.n,son,allure},[son.buffer])}
 catch(e){postMessage(m.t==="preparer"?{t:"panne",e:String(e)}:{n:m.n,e:String(e)})}})};
