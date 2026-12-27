// Voix française du maître du jeu, calculée sur l'appareil du joueur : Piper (voix UPMC), espeak-ng et onnxruntime.
importScripts("ort.wasm.min.js","piper_phonemize.js");
ort.env.wasm.wasmPaths=new URL("./",self.location.href).href;ort.env.wasm.numThreads=1;
let session=null,moteur=null,oublie=0;
async function charger(f,dire){ // gardé par le navigateur après la première fois
 const url=new URL(f,self.location.href).href;let c=null;try{c=await caches.open("voix-mj-1");const r=await c.match(url);if(r)return new Uint8Array(await r.arrayBuffer())}catch{}
 const r=await fetch(url);if(!r.ok)throw Error(f);const total=Number(r.headers.get("content-length"))||0,l=r.body.getReader(),p=[];let n=0;
 for(;;){const{done,value}=await l.read();if(done)break;p.push(value);n+=value.length;if(total)dire?.(Math.min(1,n/total))}
 const b=new Uint8Array(n);let i=0;for(const x of p){b.set(x,i);i+=x.length}
 try{await c?.put(url,new Response(b))}catch{}return b}
async function preparer(f="modele.onnx"){
 const[m,w,d]=await Promise.all([charger(f,x=>postMessage({t:"avance",x})),charger("piper_phonemize.wasm"),charger("piper_phonemize.data")]);
 moteur={module:await WebAssembly.compile(w),data:d};
 session=await ort.InferenceSession.create(m,{executionProviders:["wasm"],graphOptimizationLevel:"all"})}
async function phonemes(texte){ // espeak-ng repart à neuf à chaque appel : c'est rapide et sans fuite
 let sortie="";const M=await createPiperPhonemize({print:x=>sortie+=x+"\n",printErr(){},getPreloadedPackage:()=>moteur.data.slice().buffer,instantiateWasm(i,ok){WebAssembly.instantiate(moteur.module,i).then(x=>ok(x,moteur.module));return{}}});
 try{M.callMain(["-l","fr","--input",JSON.stringify([{text:texte}]),"--espeak_data","/espeak-ng-data"])}catch{}
 return sortie.trim().split("\n").flatMap(x=>{try{return[JSON.parse(x).phoneme_ids]}catch{return[]}})}
async function dire({texte,qui,vitesse}){
 const morceaux=[];
 for(const ids of await phonemes(texte)){
  const r=await session.run({input:new ort.Tensor("int64",BigInt64Array.from(ids,BigInt),[1,ids.length]),input_lengths:new ort.Tensor("int64",BigInt64Array.of(BigInt(ids.length)),[1]),scales:new ort.Tensor("float32",Float32Array.of(.6,1/vitesse,.75),[3]),sid:new ort.Tensor("int64",BigInt64Array.of(BigInt(qui)),[1])});
  morceaux.push(Object.values(r)[0].data)}
 const n=morceaux.reduce((a,x)=>a+x.length,0),son=new Float32Array(n);let i=0;for(const x of morceaux){son.set(x,i);i+=x.length}return son}
let file=Promise.resolve();
onmessage=({data:m})=>{if(m.t==="oublier"){oublie=m.id;return}file=file.then(async()=>{
 try{if(m.t==="preparer"){await preparer();postMessage({t:"pret"})}else if(m.id<=oublie)postMessage({t:"rate",id:m.id});else{const son=await dire(m);postMessage({t:"son",id:m.id,son},[son.buffer])}}
 catch(e){postMessage({t:m.t==="preparer"?"panne":"rate",id:m.id,e:String(e)})}})};
