// Version web : remplace ce que claude.ai fournissait (données partagées, identité, IA).
// Le navigateur du meneur garde la partie. Les joueurs s'y relient directement (WebRTC, via PeerJS).
// L'IA est gratuite : un modèle installé sur le PC du meneur (Ollama), ou son propre Claude par copier-coller. Aucune clé nulle part.
{
window.JDR_WEB=true;window.JDR_VOIX="voix/voix.js";
let avantLiaison=Promise.resolve(); // on ne se relie pas à la table juste avant de recharger
// isoler.js donne plusieurs cœurs à la voix d'Aldric : la page se recharge une fois, tout au début. Sans lui, tout marche, en plus lent.
if(navigator.serviceWorker&&!crossOriginIsolated&&isSecureContext&&!matchMedia("(pointer:coarse)").matches){const debut=performance.now(),cle="jdr-isole";let vu=0,partir;try{vu=Number(sessionStorage.getItem(cle))||0}catch{}
 if(Date.now()-vu>15000){avantLiaison=new Promise(ok=>{partir=ok;setTimeout(ok,4200)});navigator.serviceWorker.register("isoler.js").then(()=>navigator.serviceWorker.ready).then(()=>{if(performance.now()-debut<4000){try{sessionStorage.setItem(cle,String(Date.now()))}catch{return}location.reload()}else partir()}).catch(()=>partir())}}
const lire=k=>{try{return localStorage.getItem("jdrweb:"+k)}catch{return null}},ecrire=(k,v)=>{try{v==null?localStorage.removeItem("jdrweb:"+k):localStorage.setItem("jdrweb:"+k,v);return true}catch{return false}};
const hasard=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>"abcdefghjkmnpqrstuvwxyz23456789"[x%31]).join("");
const invite=/^#table=([a-z0-9]{12})$/.exec(location.hash)?.[1];
const code=lire("code")||hasard(12);
const hote=!invite||invite===code;
if(hote)ecrire("code",code);
let jeton=lire("jeton");if(!/^[a-z0-9]{32}$/.test(jeton||"")){jeton=hasard(32);ecrire("jeton",jeton)}
const empreinte=async t=>"j"+[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)))].slice(0,12).map(x=>x.toString(16).padStart(2,"0")).join("");
const moi=empreinte(jeton);

/* ---------- Données ---------- */
let docs=new Map,synchro=hote,abos=new Set,timer=0;
const verrous=new Map;
if(hote)try{docs=new Map(Object.entries(JSON.parse(lire("partie")||"{}")));docs.forEach(d=>{if(d?.ecrit)d.ecrit=null;if(d?.idees===null)d.idees=[]})}catch{} // un tour interrompu par la fermeture de la page est à refaire
const garder=()=>{clearTimeout(timer);timer=setTimeout(sauver,150)};
const sauver=()=>{clearTimeout(timer);if(hote&&!ecrire("partie",JSON.stringify(Object.fromEntries(docs))))etat("Sauvegarde pleine : télécharge ta partie",true)};
if(hote)addEventListener("pagehide",sauver);
const prevenir=()=>abos.forEach(f=>f());
const fusion=(a,b)=>{const o={...a};for(const[k,v]of Object.entries(b))o[k]=v&&typeof v==="object"&&!Array.isArray(v)&&o[k]&&typeof o[k]==="object"&&!Array.isArray(o[k])?fusion(o[k],v):v;return o};
const secret=p=>p==="mj"||p.startsWith("mj/");
function appliquer(op,p,d){ // chez le meneur seulement
 if(op==="acquire"){const v=verrous.get(p);if(v&&v.h!==d.holder&&v.t>Date.now())return{acquired:false};verrous.set(p,{h:d.holder,t:Date.now()+Math.min(6e5,Math.max(1000,d.ttlMs||3e4))});return{acquired:true}}
 if(op==="set")docs.set(p,structuredClone(d));
 else if(op==="update"){if(!docs.has(p))throw{code:"invalid_argument"};docs.set(p,fusion(docs.get(p),structuredClone(d)))}
 else if(op==="delete")docs.delete(p);else throw{code:"invalid_argument"};
 garder();if(!secret(p))diffuser({t:"doc",p,d:docs.get(p)??null});prevenir();return null}
/* Ce qu'un joueur a le droit d'écrire : sa fiche et ses réponses, rien d'autre */
const T=(v,n)=>typeof v==="string"?v.slice(0,n):"",N=(v,a,b)=>Math.max(a,Math.min(b,Math.round(Number(v)||0)));
// l'apparence choisie : des noms courts, des couleurs et des réglages de -100 à 100, rien d'autre
function apparence(a){if(!a||typeof a!=="object"||!/^[hf]$/.test(a.base))return null;const r={};for(const[k,v]of Object.entries(a).slice(0,48))if(/^[a-z_0-9]{1,18}$/.test(k)){if(typeof v==="number"&&Number.isFinite(v))r[k]=Math.max(-100,Math.min(100,Math.round(v)));else if(typeof v==="string"&&/^(#[0-9a-f]{6}|[a-z0-9-]{0,24})$/.test(v))r[k]=v}return r}
function permis(id,op,p,d){
 const m=/^campagnes\/([\w-]{1,60})\/(joueurs|reponses)\/([\w-]{1,20})$/.exec(p);if(!m||!docs.has("campagnes/"+m[1]))return null;
 const camp=docs.get("campagnes/"+m[1]),avant=docs.get(p);
 if(m[2]==="joueurs"){
  if(!/^s[0-7]$/.test(m[3])||Number(m[3].slice(1))>=camp.places||(avant?.who&&avant.who!==id))return null;
  if(op==="acquire")return{holder:id+T(d?.holder,60),ttlMs:5000};if(op==="delete")return{};if(op!=="set"||!d||typeof d!=="object")return null;
  if([...docs].some(([q,x])=>q!==p&&q.startsWith(`campagnes/${m[1]}/joueurs/`)&&x.who===id))return null;
  let reste=6;const traits={};for(const t of["Force","Agilité","Esprit","Présence"]){traits[t]=Math.min(reste,N(d.traits?.[t],0,3));reste-=traits[t]}
  const nom=T(d.nom,40).trim();if(!nom)return null;
  return{who:id,nom,role:T(d.role,60),histoire:T(d.histoire,800),objets:(Array.isArray(d.objets)?d.objets:[]).slice(0,5).map(o=>T(o,60)).filter(Boolean),traits,couleur:T(d.couleur,9),signe:T(d.signe,12),tete:T(d.tete,12),peau:N(d.peau,0,6),...(apparence(d.app)&&{app:apparence(d.app)})}}
 if(op!=="set"||!d||typeof d!=="object")return null;
 const r=/^(\d+)-(s[0-7])$/.exec(m[3]),j=r&&docs.get(`campagnes/${m[1]}/joueurs/${r[2]}`);
 if(!j||j.who!==id||Number(r[1])!==camp.tour||(camp.ecrit&&Date.now()-camp.ecrit.t<3e5))return null;
 let jet=avant?.jet||null; // un dé lancé ne se relance pas
 if(!jet&&d.jet){const t=[...docs].find(([q,x])=>q.startsWith(`campagnes/${m[1]}/tours/`)&&x.n===camp.tour)?.[1].tests?.find(t=>t.siege===r[2])||(camp.desCode&&["Force","Agilité","Esprit","Présence"].includes(d.jet.trait)?{trait:d.jet.trait,difficulte:{calme:10,tendu:12,mortel:15}[camp.danger]||12}:null);
  if(t){const f=N(d.jet.d,1,20),bonus=j.traits?.[t.trait]||0;jet={trait:t.trait,d:f,bonus,difficulte:t.difficulte,reussi:f===20||(f!==1&&f+bonus>=t.difficulte)}}}
 return{tour:camp.tour,siege:r[2],nom:j.nom,texte:T(d.texte,2000),pret:!!d.pret,jet,t:avant?.t||Date.now()}}

/* ---------- Liaison entre navigateurs ---------- */
const liens=new Map,attente=new Map;let peer=null,lien=null,num=0,essai=0;
const diffuser=(x,sauf)=>liens.forEach((id,c)=>{if(c.open&&c!==sauf)c.send(x)});
const options=window.JDR_PEER||{};
function etat(t,mal){const e=document.querySelector("#liaison");if(e){e.textContent=t;e.classList.toggle("mal",!!mal)}}
const compter=()=>etat(liens.size?`${liens.size} joueur${liens.size>1?"s":""} relié${liens.size>1?"s":""}`:"Table ouverte");
function accueillir(c){
 let id=null,quota=0;const lim=setInterval(()=>quota=0,10000);
 c.on("data",async x=>{
  if(!x||typeof x!=="object"||++quota>220)return;
  if(x.t==="salut"&&!id&&/^[a-z0-9]{32}$/.test(x.jeton||"")){id=await empreinte(x.jeton);if(liens.size>=20)return c.close();liens.set(c,id);compter();c.send({t:"tout",docs:Object.fromEntries([...docs].filter(([p])=>!secret(p)))});c.send({t:"vocaux",l:presents()});return}
  if(x.t==="tete"&&id){const y=Number(x.y),p=Number(x.p);if(Number.isFinite(y)&&Number.isFinite(p)){regards.set(id,{y:Math.max(-1.9,Math.min(1.9,y)),p:Math.max(-.6,Math.min(1,p))});diffuser({t:"tete",w:id,...regards.get(id)},c)}return}
  if(x.t==="vocal"&&id){x.on?vocaux.set(c.peer,{w:id,mic:!!x.mic}):vocaux.delete(c.peer);publier();return}
  if(x.t==="op"&&id){let rep;try{const p=T(x.p,200),d=permis(id,x.op,p,x.d);if(!d)throw{code:"invalid_argument"};rep={ok:true,v:appliquer(x.op,p,d)}}catch(e){rep={ok:false,code:e?.code||"unavailable"}}c.send({t:"rep",n:x.n,...rep})}});
 const fin=()=>{clearInterval(lim);liens.delete(c);compter();if(id&&![...liens.values()].includes(id)){regards.delete(id);diffuser({t:"tete",w:id})}if(vocaux.delete(c.peer))publier()};c.on("close",fin);c.on("error",fin)}
function ouvrir(){
 if(!window.Peer)return etat("Liaison indisponible",true);
 peer=hote?new Peer("jdr-table-"+code,options):new Peer(options);
 peer.on("open",()=>{essai=0;hote?compter():relier()});
 if(hote)peer.on("connection",accueillir);
 peer.on("call",c=>{if(!V.on)return c.close();V.attente.set(c.peer,c);accorder();setTimeout(()=>{if(V.attente.get(c.peer)===c){V.attente.delete(c.peer);c.close()}},8000)});
 peer.on("disconnected",()=>{if(!peer.destroyed)setTimeout(()=>{try{if(peer.disconnected&&!peer.destroyed)peer.reconnect()}catch{}},3000)});
 peer.on("error",e=>{
  if(e.type==="unavailable-id")return etat("Déjà ouverte dans un autre onglet",true);
  if(e.type==="peer-unavailable")return hote?undefined:perdu("En attente du meneur");
  etat("Connexion en cours…",true);if(peer.destroyed)setTimeout(ouvrir,Math.min(30000,2000*2**essai++))})}

/* ---------- Présence : têtes qui tournent et chat vocal ----------
   Le son va directement d'un navigateur à l'autre. Il n'est ni enregistré, ni envoyé à l'IA. */
const regards=new Map,vocaux=new Map; // vocaux : tenu par le meneur, qui sait qui est relié à la table
const V={on:false,mic:true,sourd:false,liste:[],appels:new Map,attente:new Map,volumes:{},ouvert:0};
const presents=()=>[...vocaux].map(([p,x])=>({p,...x}));
const publier=()=>{V.liste=presents();diffuser({t:"vocaux",l:V.liste});accorder()};
function annoncer(){ // dit au meneur que je suis dans le vocal, ou que j'en sors
 if(hote){if(!peer?.id)return;V.on?vocaux.set(peer.id,{w:V.moi,mic:V.mic&&!V.sourd}):vocaux.delete(peer.id);publier()}
 else if(lien?.open)lien.send({t:"vocal",on:V.on,mic:V.mic&&!V.sourd})}
function mesurer(n){const an=V.ctx.createAnalyser();an.fftSize=512;n.connect(an);const b=new Float32Array(512);return()=>{an.getFloatTimeDomainData(b);let s=0;for(const x of b)s+=x*x;return Math.max(0,Math.min(1,(Math.sqrt(s/512)-.012)*9))}}
function raccrocher(p){const a=V.appels.get(p);if(!a)return;V.appels.delete(p);clearTimeout(a.trop);a.noeud?.disconnect();if(a.audio){a.audio.pause();a.audio.srcObject=null}try{a.c.close()}catch{}}
function brancher(c){raccrocher(c.peer);const a={c,w:V.liste.find(x=>x.p===c.peer)?.w};V.appels.set(c.peer,a);a.trop=setTimeout(()=>{if(!a.audio&&V.appels.get(c.peer)===a)raccrocher(c.peer)},15000);
 c.on("stream",s=>{if(a.audio||V.appels.get(c.peer)!==a)return;a.audio=new Audio;a.audio.srcObject=s;a.audio.volume=V.volumes[a.w]??1;a.audio.play().catch(()=>{});a.noeud=V.ctx.createMediaStreamSource(s);a.niveau=mesurer(a.noeud)});
 const fin=()=>{if(V.appels.get(c.peer)===a)raccrocher(c.peer)};c.on("close",fin);c.on("error",fin)}
function accorder(){ // un appel par paire de joueurs ; le plus petit identifiant appelle
 if(!V.on||!peer||peer.destroyed)return;const la=new Set(V.liste.map(x=>x.p));
 for(const p of[...V.appels.keys()])if(!la.has(p))raccrocher(p);
 for(const[p,c]of[...V.attente])if(la.has(p)){V.attente.delete(p);brancher(c);c.answer(V.sortie.stream)}
 if(!peer.disconnected)for(const p of la)if(peer.id<p&&!V.appels.has(p)){const c=peer.call(p,V.sortie.stream);if(c)brancher(c)}}
async function micro(id){ // renvoie un message si le micro manque : on peut quand même écouter
 const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,...(id?{deviceId:{exact:id}}:{})}});
 V.source?.disconnect();V.flux?.getTracks().forEach(t=>t.stop());V.flux=s;V.source=V.ctx.createMediaStreamSource(s);V.source.connect(V.gain);V.brut=mesurer(V.source);V.sourd=false}
async function rejoindre(){
 V.occupe=true;barreVocale();V.moi=await moi;V.ctx??=new AudioContext;V.ctx.resume();
 if(!V.sortie){V.gain=V.ctx.createGain();V.sortie=V.ctx.createMediaStreamDestination();V.gain.connect(V.sortie);V.mien=mesurer(V.gain)}
 let souci="";try{if(!navigator.mediaDevices)throw{};await micro()}catch(e){V.sourd=true;souci=e?.name==="NotAllowedError"?"Ton navigateur bloque le micro. Clique sur l'icône à gauche de l'adresse de la page pour l'autoriser, puis rejoins à nouveau le vocal.":"Aucun micro n'a été trouvé. Branche-en un, puis rejoins à nouveau le vocal."}
 V.on=true;V.occupe=false;V.tic=setInterval(porte,60);V.suivi=setInterval(accorder,4000);annoncer();accorder();barreVocale();
 if(souci)fenetre(el("h2",{},"Tu écoutes sans micro"),el("p",{},souci),el("p",{},"En attendant, tu entends les autres."),el("div",{className:"rang"},el("button",{type:"button",className:"go",onclick:e=>e.target.closest("dialog").close()},"Compris")))}
function quitter(){V.on=false;annoncer();clearInterval(V.tic);clearInterval(V.suivi);for(const p of[...V.appels.keys()])raccrocher(p);V.source?.disconnect();V.source=V.brut=null;V.flux?.getTracks().forEach(t=>t.stop());V.flux=null;V.sourd=false;barreVocale()}
function porte(){ // pendant que la voix du maître du jeu lit, le micro ne s'ouvre que si tu parles vraiment : ses mots ne reviennent pas en écho
 const lit=window.JDR_PARLE?.()&&!document.hidden;if(V.brut&&V.brut()>.22)V.ouvert=Date.now();
 V.gain.gain.setTargetAtTime(V.mic&&!V.sourd&&(!lit||Date.now()-V.ouvert<500)?1:0,V.ctx.currentTime,.015)}
window.JDR_VIF={
 niveau:w=>{if(!V.on||!w)return 0;if(w===V.moi)return V.mien();for(const a of V.appels.values())if(a.w===w&&a.niveau)return a.niveau();return 0},
 regard:w=>regards.get(w),
 tourner(y,p){if(hote)V.moi?diffuser({t:"tete",w:V.moi,y,p}):moi.then(x=>V.moi=x);else if(lien?.open&&synchro)lien.send({t:"tete",y,p})}};
function barreVocale(){let b=document.querySelector("#vocal");if(!b){b=el("div",{id:"vocal",role:"group"});b.setAttribute("aria-label","Chat vocal");document.querySelector("#scene").append(b)}
 if(!V.on)return b.replaceChildren(el("button",{type:"button",disabled:!!V.occupe,onclick:rejoindre},V.occupe?"Connexion au vocal…":"Rejoindre le vocal"));
 const m=el("button",{type:"button",disabled:V.sourd,className:V.sourd?"":V.mic?"actif":"coupe",onclick:()=>{V.mic=!V.mic;annoncer();barreVocale()}},V.sourd?"Sans micro":V.mic?"Micro ouvert":"Micro coupé");
 b.replaceChildren(m,el("button",{type:"button",onclick:reglagesVocal},"Vocal"))}
async function reglagesVocal(){
 const noms=w=>[...docs].find(([q,x])=>q.startsWith(`campagnes/${docs.get("table/etat")?.campagne}/joueurs/`)&&x.who===w)?.[1].nom||"Un invité";
 const autres=V.liste.filter(x=>x.p!==peer.id),mics=(await navigator.mediaDevices?.enumerateDevices().catch(()=>[])||[]).filter(d=>d.kind==="audioinput"&&d.deviceId);
 const sel=el("select",{id:"vocal-micro",onchange:()=>micro(sel.value).catch(()=>{})},...mics.map((d,i)=>el("option",{value:d.deviceId},d.label||"Micro "+(i+1)))),act=V.flux?.getAudioTracks()[0]?.getSettings().deviceId;if(act)sel.value=act;
 const d=fenetre(el("h2",{},"Chat vocal"),...(autres.length?autres.map(x=>{const relie=V.appels.get(x.p)?.niveau;return el("label",{},`${noms(x.w)}${relie?x.mic?"":" (micro coupé)":" (connexion…)"}`,el("input",{type:"range",min:"0",max:"1",step:".05",value:String(V.volumes[x.w]??1),oninput:e=>{V.volumes[x.w]=Number(e.target.value);for(const a of V.appels.values())if(a.w===x.w&&a.audio)a.audio.volume=V.volumes[x.w]}}))}):[el("p",{},"Personne d'autre n'est encore dans le vocal.")]),
  V.flux&&mics.length?el("label",{},"Mon micro",sel):null,el("p",{className:"info"},"Un casque évite l'écho. Ce que vous dites va directement d'un joueur à l'autre : rien n'est enregistré ni envoyé à l'IA."),
  el("div",{className:"rang"},el("button",{type:"button",className:"go",onclick:()=>d.close()},"Fermer"),el("button",{type:"button",className:"nu",onclick:()=>{d.close();quitter()}},"Quitter le vocal")))}
let relance=0;
function perdu(m){lien=null;etat(m,true);attente.forEach(a=>a.non({code:"unavailable"}));attente.clear();clearTimeout(relance);relance=setTimeout(()=>{if(peer.disconnected)return perdu(m);relier()},4000)}
function relier(){
 if(lien?.open)return;const c=lien=peer.connect("jdr-table-"+invite,{reliable:true});
 const trop=setTimeout(()=>{if(!c.open){c.close();if(lien===c)perdu("En attente du meneur")}},15000);
 c.on("open",()=>{clearTimeout(trop);c.send({t:"salut",jeton})});
 c.on("data",x=>{if(x?.t==="tout"){docs=new Map(Object.entries(x.docs));synchro=true;etat("Relié à la table");prevenir();annoncer()}
  else if(x?.t==="doc"){x.d?docs.set(x.p,x.d):docs.delete(x.p);prevenir()}
  else if(x?.t==="tete"){x.y==null?regards.delete(x.w):regards.set(x.w,{y:x.y,p:x.p})}
  else if(x?.t==="vocaux"&&Array.isArray(x.l)){V.liste=x.l;accorder()}
  else if(x?.t==="rep"){const a=attente.get(x.n);attente.delete(x.n);x.ok?a?.oui(x.v):a?.non({code:x.code})}});
 const fin=()=>{clearTimeout(trop);if(lien===c)perdu("Meneur déconnecté, nouvelle tentative…")};c.on("close",fin);c.on("error",fin)}
async function op(o,p,d){
 if(hote)return appliquer(o,p,d);
 if(!lien?.open)throw{code:"unavailable"};
 const n=++num;return new Promise((oui,non)=>{attente.set(n,{oui,non});lien.send({t:"op",n,op:o,p,d:d??null});setTimeout(()=>{if(attente.delete(n))non({code:"unavailable"})},15000)})}

/* ---------- Même interface que sur claude.ai ---------- */
const meta={fromCache:false,hasPendingWrites:false},snap=(p)=>{const v=docs.get(p);return{id:p.split("/").pop(),exists:!!v,data:()=>v?structuredClone(v):undefined,metadata:meta}};
const suivre=(vue,f)=>{let avant;const g=()=>{if(!synchro)return;const s=vue(),k=JSON.stringify(s.docs?s.docs.map(d=>[d.id,d.data()]):s.data()??null);if(k!==avant){avant=k;f(s)}};abos.add(g);queueMicrotask(g);return()=>abos.delete(g)};
const doc=p=>({id:p.split("/").pop(),path:p,get:async()=>snap(p),set:d=>op("set",p,d).then(()=>{}),update:d=>op("update",p,d).then(()=>{}),delete:()=>op("delete",p).then(()=>{}),acquire:o=>op("acquire",p,o),collection:c=>col(p+"/"+c),onSnapshot:f=>suivre(()=>snap(p),f)});
const col=(p,tri)=>{const vue=()=>{const n=p.split("/").length+1,l=[...docs.keys()].filter(q=>q.startsWith(p+"/")&&q.split("/").length===n).sort().map(snap);if(tri)l.sort((a,b)=>a.data()[tri]-b.data()[tri]);return{docs:l,size:l.length,empty:!l.length,metadata:meta}};
 return{path:p,get:async()=>vue(),onSnapshot:f=>suivre(vue,f),orderBy:t=>col(p,t),limit:()=>col(p,tri),doc:i=>doc(p+"/"+(i||hasard(14))),add:async d=>{const r=doc(p+"/"+hasard(14));await r.set(d);return r}}};

/* ---------- Maître du jeu ---------- */
const OLLAMA="http://localhost:11434";
// Le modèle du PC est le choix normal. Le copier-coller ne sert que si le meneur le choisit lui-même.
const choix=()=>{let c={};try{c=JSON.parse(lire("ia")||"{}")||{}}catch{}return{mode:c.v===2&&c.mode==="copie"?"copie":"local",modele:c.modele||""}};
const choisir=(mode,modele)=>ecrire("ia",JSON.stringify({v:2,mode,modele}));
function extraire(t){const s=String(t).replace(/^\uFEFF/,"");for(const x of[s,/```(?:json)?\s*([\s\S]*?)```/.exec(s)?.[1],s.slice(s.indexOf("{"),s.lastIndexOf("}")+1)])if(x)try{const v=JSON.parse(x);if(v&&typeof v==="object")return v}catch{}throw{code:"invalid_json"}}
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const[c,v]of Object.entries(a))c.startsWith("on")?e.addEventListener(c.slice(2),v):c in e&&c!=="style"?e[c]=v:e.setAttribute(c,v);e.append(...k.filter(Boolean));return e};
const fenetre=(...k)=>{const d=el("dialog",{},...k);document.body.append(d);d.addEventListener("close",()=>d.remove());d.showModal();return d};
function parCopie(consigne,signal){return new Promise((oui,non)=>{
 const zone=el("textarea",{id:"ia-reponse",style:"min-height:120px",placeholder:"Colle ici toute la réponse de Claude"}),mal=el("p",{style:"color:#b02a10;font-weight:700",hidden:true},"Ce texte n'est pas une réponse complète. Copie toute la réponse de Claude, de la première à la dernière accolade.");
 const copier=el("button",{type:"button",className:"go",onclick:async()=>{try{await navigator.clipboard.writeText(consigne);copier.textContent="Consigne copiée"}catch{secours.hidden=false;secours.select()}}},"Copier la consigne");
 const secours=el("textarea",{hidden:true,readOnly:true,value:consigne,style:"margin-top:8px"});let fini=false;
 const d=fenetre(el("h2",{},"Au tour du maître du jeu"),el("p",{},"Ne lis pas la réponse en détail : elle contient les secrets de l'intrigue."),
  el("p",{},"1. Copie la consigne. "),copier,secours,el("p",{style:"margin-top:14px"},"2. ",el("a",{href:"https://claude.ai/new",target:"_blank",rel:"noopener"},"Ouvre une nouvelle conversation Claude"),", colle la consigne et envoie-la."),
  el("p",{},"3. Copie la réponse et colle-la ici."),zone,mal,el("div",{className:"rang"},el("button",{type:"button",className:"go",onclick:()=>{try{const v=extraire(zone.value);fini=true;d.close();oui(v)}catch{mal.hidden=false}}},"Continuer l'histoire"),el("button",{type:"button",className:"nu",onclick:()=>d.close()},"Annuler")));
 d.addEventListener("close",()=>{if(!fini)non({code:"cancelled"})});signal?.addEventListener("abort",()=>d.close())})}
const chaine={type:"string"},entier={type:"integer"},parmi=x=>x?.length?{type:"string",enum:x}:chaine,liste=x=>({type:"array",items:x}),objet=p=>({type:"object",properties:p,required:Object.keys(p),additionalProperties:false});
const forme=()=>{const J=window.JDR3D,s=parmi(["s0","s1","s2","s3","s4","s5","s6","s7"]);return objet({recit:chaine,idees:liste(chaine),lieu:chaine,decor:parmi(J?.DECORS),lumiere:parmi(J?.LUMIERES),danger:parmi(["calme","tendu","mortel"]),pv:liste(objet({siege:s,delta:entier})),objets:liste(objet({siege:s,ajoute:liste(chaine),retire:liste(chaine)})),quetes:liste(chaine),pnj:liste(objet({nom:chaine,note:chaine})),resume:chaine,secret:chaine})};
const panne=(code,texte)=>({code,texte});
async function local(chemin,o={}){ // les navigateurs récents demandent l'accord pour joindre un programme du PC
 try{return await fetch(OLLAMA+chemin,{...o,targetAddressSpace:"loopback"})}catch(e){if(e.name==="AbortError"||e.name==="TimeoutError")throw e;return fetch(OLLAMA+chemin,o)}}
const modeles=async()=>{const r=await local("/api/tags",{signal:AbortSignal.timeout(60000)});if(!r.ok)throw 0;return((await r.json()).models||[]).map(m=>String(m.name))};
const CONTEXTE=4096,GARDE="60m"; // même contexte partout : en changer obligerait Ollama à recharger le modèle
const poster=(chemin,corps,signal)=>local(chemin,{method:"POST",headers:{"Content-Type":"application/json"},signal,body:JSON.stringify(corps)});
let genere=false,amorce=null;
window.JDR_AMORCER=debut=>{const{mode,modele}=choix();if(!hote||mode!=="local"||!modele||genere)return;amorce?.abort();amorce=new AbortController;
 poster("/api/chat",{model:modele,stream:false,think:false,keep_alive:GARDE,options:{num_ctx:CONTEXTE,num_predict:1},messages:[{role:"user",content:debut}]},amorce.signal).then(r=>r.text()).catch(()=>{})}; // rien n'est écrit : Ollama garde seulement ce début en mémoire
function precharger(){const{mode,modele}=choix();if(hote&&mode==="local"&&modele&&!genere)poster("/api/generate",{model:modele,keep_alive:GARDE,options:{num_ctx:CONTEXTE}}).catch(()=>{})}
function recitPartiel(s){ // le début du récit, lu dans un JSON encore incomplet
 const m=/"recit"\s*:\s*"((?:[^"\\]|\\.)*)("?)/.exec(s);recitPartiel.fini=!!m?.[2];if(!m)return"";
 try{return JSON.parse('"'+m[1].replace(/\\u[0-9a-fA-F]{0,3}$/,"").replace(/[\n\r\t]/g," ")+'"')}catch{return""}}
async function pourquoi(){ // Ollama n'a pas répondu : trouver la cause et dire quoi faire
 for(const name of["loopback-network","local-network-access"])try{if((await navigator.permissions.query({name})).state==="denied")return"Ton navigateur bloque l'accès à ton PC. Clique sur l'icône à gauche de l'adresse de la page, autorise l'accès au réseau local ou aux appareils, puis recharge la page."}catch{}
 try{await local("/",{mode:"no-cors",signal:AbortSignal.timeout(5000)});return`Ollama est lancé, mais il refuse cette page. Donne à la variable OLLAMA_ORIGINS la valeur ${location.origin}, puis quitte et relance Ollama.`}catch{}
 return"Ollama ne répond pas. Lance Ollama sur ce PC, puis réessaie. Si ton navigateur demande l'accès au réseau local ou aux appareils, accepte."}
const RAPIDE="ministral-3:3b"; // tient en entier dans 6 Go de mémoire graphique
async function telecharger(modele,dire){ // seulement quand le meneur clique
 const r=await poster("/api/pull",{model:modele});if(!r.ok)throw 0;const flux=r.body.pipeThrough(new TextDecoderStream()).getReader();let reste="",ok=false;
 for(;;){const{done,value}=await flux.read();const l=(reste+(value||"")).split("\n");reste=done?"":l.pop();for(const x of l){if(!x.trim())continue;const j=JSON.parse(x);if(j.error)throw 0;if(j.status==="success")ok=true;else if(j.total)dire(`Téléchargement : ${Math.floor((j.completed||0)/j.total*100)} % de ${(j.total/1e9).toFixed(1).replace(".",",")} Go`)}if(done)break}
 if(!ok)throw 0}
const PREFERES=["ministral-3","qwen3.5"];
async function trouver(){ // choisit tout seul un modèle installé ; les modèles « cloud » d'Ollama ne tournent pas sur le PC
 let l;try{l=(await modeles()).filter(x=>!/cloud|embed/i.test(x))}catch{throw panne("ia",await pourquoi())}
 if(!l.length)throw panne("ia","Ollama répond, mais aucun modèle n'est installé. Ouvre un terminal et tape : ollama pull ministral-3:8b");
 const c=choix();if(!l.includes(c.modele))choisir(c.mode,PREFERES.map(p=>l.find(x=>x.startsWith(p))).find(Boolean)||l[0]);
 return l}
const temoin=(t,mal)=>{const e=document.querySelector("#ia-etat");if(e){e.textContent=t;e.classList.toggle("mal",!!mal)}};
async function preparer(){ // à l'ouverture : trouver le modèle et le charger, sans rien demander
 if(!hote)return;if(choix().mode==="copie")return temoin("IA : copier-coller");
 temoin("Recherche de l'IA…");try{await trouver();temoin("IA prête");precharger()}catch{temoin("IA injoignable",true)}}
async function parLocal(consigne,signal,surTexte,surRecit){
 if(!choix().modele)try{await trouver();temoin("IA prête")}catch(e){temoin("IA injoignable",true);reglages();throw e}
 const model=choix().modele;
 const stop=new AbortController,arreter=()=>stop.abort();let trop=false,texte="",vu=0,complet=false;
 signal?.addEventListener("abort",arreter);if(signal?.aborted)arreter();
 const montre=setTimeout(()=>{trop=true;arreter()},600000),pouls=setInterval(()=>surTexte?.(recitPartiel(texte)),30000); // signale aux joueurs que le tour est toujours en cours
 const demande=pense=>poster("/api/chat",{model,stream:true,...(pense?{}:{think:false}),format:forme(),keep_alive:GARDE,options:{num_ctx:CONTEXTE,num_predict:900,temperature:.7},messages:[{role:"user",content:consigne}]},stop.signal);
 genere=true;amorce?.abort();amorce=null;
 try{
  let r=await demande(false);if(r.status===400)r=await demande(true);
  if(r.status===404)throw panne("ia",`Le modèle ${model} n'est pas installé dans Ollama.`);
  if(!r.ok)throw panne("ia","Ollama a renvoyé une erreur. Ton PC manque peut-être de mémoire pour ce modèle.");
  const flux=r.body.pipeThrough(new TextDecoderStream()).getReader();let reste="";
  const ligne=l=>{if(!l.trim())return;const x=JSON.parse(l);if(x.error)throw panne("ia","Ollama s'est arrêté en cours de route. Ton PC manque peut-être de mémoire pour ce modèle.");texte+=x.message?.content||""};
  for(;;){const{done,value}=await flux.read();if(done)break;const l=(reste+value).split("\n");reste=l.pop();l.forEach(ligne);
   if(surTexte&&!complet){const p=recitPartiel(texte);if(p&&recitPartiel.fini){complet=true;await surRecit?.(p)}else if(p&&Date.now()-vu>500){vu=Date.now();surTexte(p)}}}
  ligne(reste);temoin("IA prête");return extraire(texte)
 }catch(e){
  if(e?.code==="ia"||e?.code==="invalid_json")throw e;
  if(trop)throw panne("ia","Le modèle a mis plus de 10 minutes. Essaie un modèle plus petit.");
  if(stop.signal.aborted)throw{code:"cancelled"};
  if(texte)throw panne("ia","La liaison avec Ollama s'est coupée. Réessaie.");
  temoin("IA injoignable",true);const cause=await pourquoi();reglages();throw panne("ia",cause)
 }finally{genere=false;clearTimeout(montre);clearInterval(pouls);signal?.removeEventListener("abort",arreter)}}
// Pour ajouter un autre maître du jeu : une fonction (consigne, signal, surTexte, surRecit) qui rend l'objet JSON demandé, et une ligne ici.
const MAITRES={copie:parCopie,local:parLocal};
window.JDR_LOCAL=()=>hote&&choix().mode==="local"; // consigne courte, dés décidés par le code
window.JDR_LEGER=()=>genere; // la 3D ralentit pendant que le modèle utilise la carte graphique
const sample={json:(c,o={})=>MAITRES[choix().mode](c,o.signal,o.surTexte,o.surRecit)};
function reglages(){
 const c=choix(),rond="width:22px;height:22px;margin:0 8px 0 0;flex:none",ligne="display:flex;align-items:center;font-weight:500";
 const loc=el("input",{type:"radio",name:"ia",id:"ia-local",checked:c.mode==="local",style:rond}),cop=el("input",{type:"radio",name:"ia",id:"ia-copie",checked:c.mode!=="local",style:rond});
 const mod=el("select",{id:"ia-modele"},...(c.modele?[el("option",{value:c.modele},c.modele)]:[])),info=el("p",{className:"info",role:"status",style:"margin-bottom:10px"},"");
 const cherche=el("button",{type:"button",onclick:async()=>{cherche.disabled=true;info.textContent="Recherche de l'IA de ton PC…";try{const l=await trouver();mod.replaceChildren(...l.map(x=>el("option",{value:x},x)));mod.value=choix().modele;info.textContent="L'IA de ton PC répond. Tu n'as rien à copier.";vite.hidden=choix().modele===RAPIDE;if(choix().mode==="local"){temoin("IA prête");precharger()}}catch(e){info.textContent=e.texte||"Ollama ne répond pas."}cherche.disabled=false}},"Réessayer");
 const etatV=el("p",{className:"info",role:"status"},"Elle répond bien plus vite si ta carte graphique est petite, mais elle écrit un peu moins bien. Tu pourras revenir à l'autre à tout moment."),boutV=el("button",{type:"button",onclick:async()=>{boutV.disabled=true;try{if(![...mod.options].some(o=>o.value===RAPIDE))await telecharger(RAPIDE,t=>etatV.textContent=t+". Garde cette fenêtre ouverte.");choisir("local",RAPIDE);etatV.textContent="L'IA rapide est prête.";cherche.click()}catch{etatV.textContent="Le téléchargement n'a pas abouti. Vérifie ta connexion et la place libre sur ton disque, puis réessaie."}boutV.disabled=false}},"Passer à l'IA rapide (environ 3 Go)");
 const vite=el("div",{hidden:true,style:"margin:14px 0"},etatV,boutV);
 const ori=location.origin,bloc=el("div",{},info,cherche,el("label",{style:"margin-top:14px"},"Modèle",mod),vite,el("details",{style:"margin-bottom:14px"},el("summary",{style:"cursor:pointer;font-weight:700"},"Première installation"),el("ol",{},
  el("li",{},"Installe Ollama depuis ",el("a",{href:"https://ollama.com/download",target:"_blank",rel:"noopener"},"ollama.com"),"."),el("li",{},"Télécharge un modèle, par exemple dans un terminal : ",el("code",{},"ollama pull ministral-3:8b")," (ou ",el("code",{},"qwen3.5:4b"),", plus léger)"),el("li",{},"Autorise cette page : ajoute la variable d'environnement ",el("code",{},"OLLAMA_ORIGINS")," avec la valeur ",el("code",{},ori),"."),el("li",{},"Quitte Ollama complètement, puis relance-le. Le premier tour est le plus long, car le modèle se charge."),el("li",{},"Utilise Chrome, Edge ou Firefox. Safari peut bloquer la connexion."))));
 const voir=()=>bloc.hidden=!loc.checked;loc.onchange=cop.onchange=voir;voir();
 const d=fenetre(el("h2",{},"Réglages de l'IA"),el("p",{},"Les deux choix sont gratuits à l'usage."),el("label",{style:ligne},loc,"L'IA de mon PC, automatique"),bloc,el("label",{style:ligne},cop,"Mon Claude, en copiant-collant à chaque tour"),el("div",{className:"rang"},el("button",{type:"button",className:"go",onclick:()=>{choisir(loc.checked?"local":"copie",mod.value||choix().modele);d.close();preparer()}},"Enregistrer"),el("button",{type:"button",className:"nu",onclick:()=>d.close()},"Annuler")));
 if(loc.checked)cherche.click();else loc.addEventListener("change",()=>cherche.click(),{once:true})}

/* ---------- Invitation et sauvegarde ---------- */
const adresse=()=>location.origin+location.pathname+"#table="+code;
function inviter(){const u=el("input",{id:"lien",readOnly:true,value:adresse(),onfocus:e=>e.target.select()}),b=el("button",{type:"button",className:"go",onclick:async()=>{try{await navigator.clipboard.writeText(adresse());b.textContent="Lien copié"}catch{u.focus()}}},"Copier le lien");
 const d=fenetre(el("h2",{},"Inviter tes amis"),el("p",{},"Envoie ce lien. Ils l'ouvrent dans leur navigateur, sans compte ni installation. Garde ta page ouverte pendant la partie."),u,el("p",{className:"info",style:"margin-top:10px"},"Toute personne qui a ce lien peut prendre une place libre. Vos navigateurs se relient directement, ce qui peut montrer votre adresse IP aux autres joueurs."),el("div",{className:"rang"},b,el("button",{type:"button",className:"nu",onclick:()=>d.close()},"Fermer")))}
function sauvegarde(){
 const mal=el("p",{style:"color:#b02a10;font-weight:700",hidden:true},"Ce fichier n'est pas une sauvegarde de la table.");let lu=null;
 const ok=el("button",{type:"button",className:"go",hidden:true,onclick:()=>{docs=new Map(Object.entries(lu.docs));sauver();ecrire("code",lu.code);location.hash="";location.reload()}},"Remplacer la partie actuelle");
 const f=el("input",{type:"file",id:"fichier",accept:".json",onchange:async()=>{mal.hidden=ok.hidden=true;try{const x=JSON.parse(await f.files[0].text());if(x.jeu!=="table-jdr"||!/^[a-z0-9]{12}$/.test(x.code)||typeof x.docs!=="object"||!x.docs)throw 0;lu=x;ok.hidden=false}catch{mal.hidden=false}}});
 const d=fenetre(el("h2",{},"Sauvegarde"),el("p",{},"La partie est enregistrée dans ce navigateur. Télécharge une copie de temps en temps : effacer les données du navigateur l'effacerait. Le fichier contient les secrets de l'intrigue."),el("button",{type:"button",className:"go",onclick:()=>{const a=el("a",{href:URL.createObjectURL(new Blob([JSON.stringify({jeu:"table-jdr",code,docs:Object.fromEntries(docs)})],{type:"application/json"})),download:"table-jdr-"+new Date().toLocaleDateString("fr-CA")+".json"});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}},"Télécharger une copie"),el("label",{style:"margin-top:18px"},"Reprendre depuis une copie",f),mal,el("div",{className:"rang"},ok,el("button",{type:"button",className:"nu",onclick:()=>d.close()},"Fermer")))}
window.claude={use:async n=>n==="db"?{doc,collection:col}:n==="user"?{id:()=>moi,isOwner:async()=>hote,can:async()=>true}:n==="sample"&&hote?sample:null};
addEventListener("hashchange",()=>location.reload());
const barre=document.querySelector("claude-header"),bouton=(t,f)=>el("button",{className:"nu",onclick:f},t);
barre.querySelector("h1").after(el("span",{id:"liaison",role:"status"},"Connexion…"));
if(hote)barre.querySelector("#liaison").after(el("button",{id:"ia-etat",type:"button",title:"Réglages IA",onclick:()=>reglages()},"Recherche de l'IA…"));
if(hote){window.JDR_INVITER=inviter;barre.querySelector("#bAide").before(bouton("Inviter",inviter))}
window.JDR_MENU=hote?[["Réglages de l'IA","Choisir le modèle, ou comprendre une panne.",reglages],["Sauvegarde","Télécharger une copie de la partie, ou en reprendre une.",sauvegarde]]:[["Ma propre table","Quitter cette partie et ouvrir la tienne.",()=>{location.hash=""}]];
barreVocale();avantLiaison.then(ouvrir);preparer();
}
