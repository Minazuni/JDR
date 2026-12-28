// Le rendu réaliste : vrais corps animés, objets numérisés et matières photographiées.
// Expose window.JDR_REEL. scene.js s'en sert s'il est chargé, sinon il garde ses formes dessinées.
// Sources et licences : reel/LICENCES.txt
{
const T=window.THREE,PI=Math.PI,E=3.1,B=(window.JDR_RACINE||"")+"reel/"; // E : unités de la scène par mètre
const L=new GLTF3.GLTFLoader().setMeshoptDecoder(GLTF3.MeshoptDecoder),TL=new T.TextureLoader;
const obj={},gens={},mats={},anims={};
const OBJ="chaise tabouret tableronde bougeoirs bougeoir tonneau seau caisse coffre chope tabouret-haut lustre marmite assiette bol porte epee bouclier dague marteau poires pot panier lanterne etagere fort hache rocher armoire banc maitre table".split(" ");
const MAT="pierre dalle crepi poutre chene meuble laine cuir toit ardoise herbe foret roche neige sable velours plafond".split(" ");
const CORPS="tunique gilet capuche robe".split(" "),TETES="femme dame rodeur barbu soldat roi chauve ancien aubergiste jeune".split(" ");

/* ---------- Chargement ---------- */
async function charger(avance){
 const lots=[...OBJ.map(n=>async()=>{const s=(await L.loadAsync(B+"objets/"+n+".glb")).scene;s.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;const t=o.material;for(const k of["map","normalMap","roughnessMap"])if(t[k])t[k].anisotropy=4;if(n==="lanterne"&&/glass|verre/i.test(t.name+o.name)){t.color.set("#ffb066");t.emissive.set("#ff7a20");t.emissiveIntensity=.75;t.transparent=true;t.opacity=.5;t.depthWrite=false;o.castShadow=false}}});obj[n]=s}),
  ...CORPS.map(n=>async()=>{gens["corps-"+n]=(await L.loadAsync(B+"gens/corps-"+n+".glb")).scene}),...TETES.map(n=>async()=>{gens["tete-"+n]=(await L.loadAsync(B+"gens/tete-"+n+".glb")).scene}),
  ...["male","female"].map(n=>async()=>{const a=(await L.loadAsync(B+"gens/anims-"+n+".glb")).animations;anims[n]=Object.fromEntries(a.map(c=>[c.name,c]))}),
  ...MAT.map(n=>async()=>{const t=await Promise.all(["","-n","-r"].map(s=>TL.loadAsync(B+"matieres/"+n+s+".webp")));t.forEach(x=>{x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=8});t[0].colorSpace=T.SRGBColorSpace;mats[n]=t})];
 lots.push(async()=>{try{const r=await fetch(P+"catalogue.json");if(r.ok)Object.assign(CAT,await r.json())}catch{}});
 lots.push(async()=>{JDR_REEL.lion=(await TL.loadAsync(B+"matieres/lion.webp")).image});
 let fait=0,i=0;const total=lots.length;
 await Promise.all(Array.from({length:6},async()=>{while(i<total){await lots[i++]();avance?.(++fait/total)}}));JDR_REEL.actif=true;
}

/* ---------- Matières et objets ---------- */
const prets=new Map;
// matiere("pierre",{teinte,relief,rep}) : couleur, relief et brillance ; rep répète le motif
function matiere(n,o={}){const k=n+JSON.stringify(o);if(prets.has(k))return prets.get(k);let[a,b,c]=mats[n];if(o.rep){[a,b,c]=[a,b,c].map(t=>{t=t.clone();t.repeat.setScalar(o.rep);t.needsUpdate=true;return t})}
 const e=new T.MeshStandardMaterial({map:a,normalMap:b,roughnessMap:c,color:o.teinte||"#fff",roughness:o.rug??1,metalness:0,side:o.double?T.DoubleSide:T.FrontSide});e.normalScale.setScalar(o.relief??1);if(o.avant){e.polygonOffset=true;e.polygonOffsetFactor=-3;e.polygonOffsetUnits=-300}prets.set(k,e);return e}
// objet("tonneau",{x,y,z,r,t}) : une copie posée dans la scène, t en plus de l'échelle réelle. partie : un seul morceau du modèle
function objet(n,o={}){let s=obj[n];if(o.partie){const p=s.getObjectByName(o.partie);s=p||s}const c=s.clone(true);if(o.partie){c.position.set(0,0,0)}
 const g=new T.Group;g.add(c);g.scale.setScalar(E*(o.t||1));g.position.set(o.x||0,o.y||0,o.z||0);if(o.r)g.rotation.set(...o.r);return g}

/* ---------- Vêtements : des nappes de tissu posées sur le corps, qui suivent ses os ---------- */
const nappes=new Map;
function nappe(nom,corps,sk,o){const cle=nom+corps;if(nappes.has(cle))return nappes.get(cle);
 const N=56,R=o.rangs,P=[],v=new T.Vector3,mt=new T.Matrix4,os=sk[0].skeleton.bones;
 // sommets du corps en position de repos, avec leur os principal
 for(const me of sk){const g=me.geometry,ix=new Set(g.index.array),p=g.attributes.position,a=g.attributes.skinIndex,w=g.attributes.skinWeight;for(const i of ix){v.fromBufferAttribute(p,i);const s=new T.Vector3;for(let k=0;k<4;k++){const q=w.getComponent(i,k);if(!q)continue;const b=a.getComponent(i,k);mt.multiplyMatrices(me.skeleton.bones[b].userData.repos,me.skeleton.boneInverses[b]);s.addScaledVector(v.clone().applyMatrix4(mt),q)}
  P.push([s,[0,1,2,3].map(k=>a.getComponent(i,k)),[0,1,2,3].map(k=>w.getComponent(i,k)),os[a.getComponent(i,0)].name])}}
 const cx=o.cx||0,cz=o.cz,ray=[];
 for(let j=0;j<R;j++){const y=o.haut+(o.bas-o.haut)*j/(R-1),l=new Array(N).fill(0);for(const[s,,,n]of P){if(Math.abs(s.y-y)>o.ep||o.sans?.test(n))continue;const t=Math.atan2(s.x-cx,s.z-cz),d=Math.hypot(s.x-cx,s.z-cz),q=Math.round((t+PI)/(2*PI)*N);for(let e=-2;e<=2;e++){const b=((q+e)%N+N)%N;l[b]=Math.max(l[b],d*(1-Math.abs(e)*.015))}}ray.push(l)}
 for(let j=0;j<R;j++){const l=ray[j];for(let k=0;k<N;k++)if(!l[k]){let a=1;while(a<N&&!l[(k+a)%N])a++;let b=1;while(b<N&&!l[(k-b+N)%N])b++;l[k]=((l[(k+a)%N]||.1)*b+(l[(k-b+N)%N]||.1)*a)/(a+b)}
  if(j)for(let k=0;k<N;k++)l[k]=Math.max(l[k],ray[j-1][k]*(o.serre||.995));}
 for(let t=0;t<3;t++)for(let j=0;j<R;j++){const l=ray[j].slice();for(let k=0;k<N;k++)ray[j][k]=(l[(k+N-1)%N]+l[k]*2+l[(k+1)%N])/4}
 const pos=[],uv=[],si=[],sw=[],idx=[],pli=o.pli||0;
 for(let j=0;j<R;j++){const f=j/(R-1);for(let k=0;k<=N;k++){const t=k/N*2*PI-PI,q=k%N,r=ray[j][q]+o.jeu+pli*f*(Math.sin(t*9+1)*.6+Math.sin(t*14+2.3)*.4),y=o.haut+(o.bas-o.haut)*f+(o.onde||0)*f*Math.sin(t*2+1.2);
   const s=new T.Vector3(cx+Math.sin(t)*r,y,cz+Math.cos(t)*r);pos.push(s.x,s.y,s.z);uv.push(k/N*o.uv[0],f*o.uv[1]);
   // poids : moyenne des sommets voisins
   const pr=[];for(const x of P){if(o.sans?.test(x[3]))continue;const d=x[0].distanceToSquared(s);if(pr.length<6||d<pr[pr.length-1][0]){pr.push([d,x]);pr.sort((a,b)=>a[0]-b[0]);if(pr.length>6)pr.pop()}}
   const som=new Map;for(const[d,x]of pr){const c=1/(d+.0008);x[1].forEach((b,h)=>x[2][h]&&som.set(b,(som.get(b)||0)+x[2][h]*c))}const best=[...som].sort((a,b)=>b[1]-a[1]).slice(0,4),tt=best.reduce((a,b)=>a+b[1],0);for(let h=0;h<4;h++){si.push(best[h]?.[0]||0);sw.push(best[h]?best[h][1]/tt:0)}
   if(j&&k){const a=(j-1)*(N+1)+k-1,b=a+1,c=j*(N+1)+k-1,d=c+1;idx.push(a,c,b,b,c,d)}}}
 const g=new T.BufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("skinIndex",new T.Uint16BufferAttribute(si,4));g.setAttribute("skinWeight",new T.Float32BufferAttribute(sw,4));g.setIndex(idx);g.computeVertexNormals();
 const n=g.attributes.normal;for(let j=0;j<R;j++){const a=j*(N+1),b=a+N,x=new T.Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,x.x,x.y,x.z);n.setXYZ(b,x.x,x.y,x.z)}
 const inv=os.map(b=>b.userData.repos.clone().invert()),r={g,inv};nappes.set(cle,r);return r}

/* ---------- Personnes ---------- */
const CLAIR=[196,148,122],BRUN=[128,88,62],NOIR=[84,56,43];
const TON={femme:CLAIR,dame:[190,142,108],rodeur:NOIR,barbu:CLAIR,soldat:BRUN,roi:CLAIR,chauve:CLAIR,ancien:CLAIR,aubergiste:CLAIR,jeune:CLAIR};
const lin=c=>new T.Color(c[0]/255,c[1]/255,c[2]/255).convertSRGBToLinear();
const rapport=(a,b,min=.12,max=2.2)=>{const x=lin(a),y=lin(b),f=(p,q)=>Math.min(max,Math.max(min,p/q));return new T.Color(f(x.r,y.r),f(x.g,y.g),f(x.b,y.b))};
const reperes=()=>{const v=()=>new T.Object3D,u={corps:v(),tete:v(),bras:[v(),v()],bouche:v()};u.bouche.scale.set(1,.16,1);u.tete.rotation.order=u.corps.rotation.order="YXZ";return u};
const PARLE=/Clavicle|UpperArm|Forearm|Hand|Finger/;
/* humain({corps,tete,haut,bas,peau,cape,ceinture,clip,noir}) : peau est une couleur, ou rien pour garder celle du visage */
function humain(o){const fem=o.corps==="robe",a=anims[fem?"female":"male"],src=gens["corps-"+o.corps],s=GLTF3.clone(src),g=new T.Group,mx=new T.AnimationMixer(s);
 s.updateMatrixWorld(true);const os={};s.traverse(b=>{if(b.isBone||/^Bip01/.test(b.name)){os[b.name]=b;b.userData.repos=b.matrixWorld.clone()}});
 const cible=o.peau?[1,3,5].map(i=>parseInt(o.peau.slice(i,i+2),16)):TON[o.tete],sk=[];
 s.traverse(e=>{if(!e.isSkinnedMesh)return;sk.push(e);e.castShadow=e.receiveShadow=true;e.frustumCulled=false;const n=e.material.userData.zone||e.material.name,t=e.material.userData.ton;e.material=e.material.clone();e.material.metalness=0;
  if(n==="peau"){if(t)e.material.color.copy(o.noir?new T.Color("#0a0809"):rapport(cible,t))}else{e.material.color.set(n==="bas"?o.bas||"#4a3826":n==="bottes"?"#4a2f1d":o.haut);e.material.color.multiplyScalar(1.3);e.material.roughness=n==="bottes"?.6:.95;e.material.roughnessMap=null}});
 // la tête vient d'un autre modèle : même squelette, on la branche sur les os de ce corps
 const morphes=[];gens["tete-"+o.tete].traverse(e=>{if(!e.isSkinnedMesh)return;const x=new T.SkinnedMesh(e.geometry,e.material.clone());x.bind(new T.Skeleton(e.skeleton.bones.map(b=>os[b.name]||os.Bip01_Head),e.skeleton.boneInverses),e.bindMatrix);x.castShadow=x.receiveShadow=true;x.frustumCulled=false;
  x.material.metalness=0;if(o.noir)x.material.color.set("#050405");else if(o.peau)x.material.color.copy(rapport(cible,TON[o.tete],.2,1.7));if(x.material.transparent||x.material.alphaTest){x.material.alphaTest=.35;x.material.transparent=false;x.material.side=T.DoubleSide}
  if(e.morphTargetDictionary){x.morphTargetDictionary=e.morphTargetDictionary;x.morphTargetInfluences=e.morphTargetInfluences.map(()=>0);morphes.push(x)}s.add(x)});
 const yOs=n=>new T.Vector3().setFromMatrixPosition(os[n].userData.repos),cou=yOs("Bip01_Neck"),bassin=yOs("Bip01_Pelvis");
 const vet=(nom,opt,mat)=>{const n=nappe(nom,o.corps,sk,opt),e=new T.SkinnedMesh(n.g,mat);e.bind(new T.Skeleton(sk[0].skeleton.bones,n.inv),new T.Matrix4);e.castShadow=e.receiveShadow=true;e.frustumCulled=false;s.add(e)};
 if(o.cape)vet("cape",{haut:cou.y+.035,bas:cou.y-.17,rangs:14,ep:.022,cz:cou.z+.01,jeu:.026,pli:.012,onde:.012,uv:[5,1.2],sans:/Head|Forearm|Hand|Finger|Jaw|Lip|Eye|Cheek|Mouth/},matiere("laine",{teinte:o.cape,double:1,avant:1}));
 if(o.ceinture!==false&&!fem)vet("ceinture",{haut:bassin.y+.125,bas:bassin.y+.075,rangs:3,ep:.03,cz:bassin.z,jeu:.024,uv:[8,.4],sans:/Hand|Finger|Forearm|UpperArm|Thigh/},matiere("cuir",{teinte:"#8a5a3a",double:1}));
 return animer({s,g,os,a,mx,morphes,o})}
/* Pose, gestes, regard, lèvres et paupières. u : les repères vides que scene.js tourne */
function animer({s,g,os,a,mx,morphes,o,u}){const tete=new T.Vector3().setFromMatrixPosition(os.Bip01_Head.userData.repos);
 // accroche sur la tête, dans le repère du corps au repos : origine au centre du crâne
 const pose=new T.Group;s.add(pose);pose.position.set(tete.x,tete.y+.09,tete.z+.025);pose.updateMatrixWorld(true);{const inv=os.Bip01_Head.userData.repos.clone().invert().multiply(pose.matrixWorld);s.remove(pose);inv.decompose(pose.position,pose.quaternion,pose.scale);os.Bip01_Head.add(pose)}
 // animations : assis à table, et les bras qui s'animent quand il parle
 const jouer=c=>{const x=mx.clipAction(c);x.play();return x},base=jouer(a[o.clip||"sit_table_idle"]);base.time=(o.phase||0)%base.getClip().duration;
 const bras=(o.gestes!==false)?(()=>{const c=a.talk.clone();c.tracks=c.tracks.filter(t=>PARLE.test(t.name));const x=mx.clipAction(c);x.play();x.setEffectiveWeight(0);return x})():null,repos=o.gestes!==false?jouer(a.sit_chair_idle):null;repos?.setEffectiveWeight(0);
 g.add(s);s.scale.setScalar(E);
 // scene.js tourne ces repères vides ; maj() reporte leurs angles sur les os
 u=Object.assign(u||reperes(),{pose,os});
 const q=new T.Quaternion,qp=new T.Quaternion,qi=new T.Quaternion,qr=new T.Quaternion,eu=new T.Euler(0,0,0,"YXZ");let cligne=1+Math.random()*4,geste=0,det=0;
 const tourner=(b,x,y)=>{if(!b||!x&&!y)return;b.parent.getWorldQuaternion(qp);s.getWorldQuaternion(qr);qp.premultiply(qr.invert());q.setFromEuler(eu.set(x,y,0));qi.copy(qp).invert();b.quaternion.premultiply(qi.multiply(q).multiply(qp))};
 const morphe=(n,v)=>{for(const e of morphes){const i=e.morphTargetDictionary[n];if(i!=null)e.morphTargetInfluences[i]=v}};
 u.maj=(dt,tps,e={})=>{const parle=e.parle||0;geste+=((parle>.04?1:0)-geste)*Math.min(1,dt*(parle>.04?3:.8));det+=((e.pret?1:0)-det)*Math.min(1,dt*2);if(bras){bras.setEffectiveWeight(geste);repos.setEffectiveWeight(det*(1-geste));base.setEffectiveWeight(Math.max(.001,(1-det)*(1-geste*.0)))}
  mx.update(dt);s.updateMatrixWorld(true);
  const c=u.corps.rotation,t=u.tete.rotation;tourner(os.Bip01_Spine1,c.x*.8,c.y*.8);os.Bip01_Spine1.updateMatrixWorld(true);tourner(os.Bip01_Neck,t.x*.4,t.y*.4);os.Bip01_Neck.updateMatrixWorld(true);tourner(os.Bip01_Head,t.x*.6,t.y*.6);
  const b=Math.max(0,Math.min(1,(u.bouche.scale.y-.16)/.8)),h=tps*9;morphe("AA_VI_10_aa",b*(.55+.35*Math.sin(h)));morphe("AA_VI_13_O",b*(.3+.3*Math.sin(h*.63+1)));morphe("AA_VI_11_E",b*(.3+.3*Math.sin(h*.81+2)));
  cligne-=dt;if(cligne<-.16)cligne=2+Math.random()*4;const f=e.ko?.9:cligne<0?Math.sin(-cligne/.16*PI):0;morphe("AK_09_EyeBlinkLeft",f);morphe("AK_10_EyeBlinkRight",f);
  morphe("AK_44_MouthSmileLeft",o.sourire||0);morphe("AK_45_MouthSmileRight",o.sourire||0);if(o.fronce){morphe("AK_01_BrowDownLeft",o.fronce);morphe("AK_02_BrowDownRight",o.fronce)}};
 g.userData=u;u.maj(.001,0);return g}
/* Coiffes, en mètres, centrées sur le crâne */
const tour=(p,M,n=40)=>{const e=new T.Mesh(new T.LatheGeometry(p.map(([x,y])=>new T.Vector2(x,y)),n),M);e.castShadow=e.receiveShadow=true;return e};
const metal=(c,r=.35)=>{const k="metal"+c+r;if(!prets.has(k))prets.set(k,new T.MeshStandardMaterial({color:c,metalness:.95,roughness:r,side:T.DoubleSide}));return prets.get(k)};
const piece=(g,M,p=[0,0,0],r=[0,0,0],s=[1,1,1])=>{const e=new T.Mesh(g,M);e.position.set(...p);e.rotation.set(...r);e.scale.set(...s);e.castShadow=true;return e};
const COIFFES={
 chapeau(c){const F=matiere("laine",{teinte:c,double:1,rep:2}),g=new T.Group,b=tour([[.108,.052],[.15,.046],[.2,.052],[.236,.072],[.238,.077],[.2,.058],[.15,.052],[.112,.06],[.114,.1],[.108,.15],[.088,.185],[.05,.198],[0,.192]],F,48),p=b.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z);if(r>.13)p.setY(i,p.getY(i)+(Math.abs(x)/r)**2*(r-.13)*.45-(z/r)*(r-.13)*.18)}b.geometry.computeVertexNormals();b.scale.set(1,1,1.14);
  g.add(b,piece(new T.TorusGeometry(.114,.008,8,40),matiere("cuir",{teinte:"#8a5a3a"}),[0,.066,0],[PI/2,0,0],[1,1.14,1.6]));const pl=new T.Mesh(new T.PlaneGeometry(.035,.2,3,10),new T.MeshStandardMaterial({color:"#c9b78f",side:T.DoubleSide,roughness:.8})),q=pl.geometry.attributes.position;for(let i=0;i<q.count;i++){const v=(q.getY(i)+.1)/.2;q.setX(i,q.getX(i)*Math.max(0,Math.sin(v*PI))**.6);q.setZ(i,-v*v*.06)}pl.geometry.computeVertexNormals();pl.position.set(.122,.15,-.03);pl.rotation.set(-.6,1.3,0);g.add(pl);g.rotation.x=-.05;g.position.y=-.022;g.scale.set(1.06,1.05,1.06);return g},
 casque(){const A=metal("#9a9da1",.36),O=metal("#a8823e",.4),g=new T.Group,d=tour([[0,.196],[.03,.187],[.065,.165],[.095,.125],[.11,.08],[.116,.03],[.117,.005]],A,48);d.scale.set(1,1,1.16);g.add(d,piece(new T.TorusGeometry(.117,.007,8,48),O,[0,.01,0],[PI/2,0,0],[1,1.16,1.8]),piece(new T.BoxGeometry(.02,.1,.006),A,[0,-.03,.139],[.06,0,0]));
  for(const r of[0,PI/2]){const e=piece(new T.TorusGeometry(.12,.006,6,30,PI),O,[0,.012,0],[0,r,0],[r?1.17:1.005,1.55,1.5]);g.add(e)}for(let i=0;i<14;i++){const a=i/14*2*PI;g.add(piece(new T.SphereGeometry(.005,8,6),O,[Math.sin(a)*.121,.01,Math.cos(a)*.141]))}
  const m=tour([[.108,.01],[.112,-.05],[.122,-.105],[.14,-.14]],matiereMailles(),40),ix=m.geometry.index.array,ps=m.geometry.attributes.position,k=[];for(let i=0;i<ix.length;i+=3){let z=0;for(let j=0;j<3;j++)z+=Math.atan2(Math.abs(ps.getX(ix[i+j])),ps.getZ(ix[i+j]))/3;if(z>.95)k.push(ix[i],ix[i+1],ix[i+2])}m.geometry.setIndex(k);m.scale.set(1,1,1.1);g.add(m);return g},
 couronne(){const O=metal("#d9a63c",.25),g=new T.Group,s=new T.CylinderGeometry(.108,.102,.05,64,1,true),e=piece(s,O,[0,.075,0],[-.08,0,0],[1,1,1.2]),p=s.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){const a=Math.atan2(p.getX(i),p.getZ(i));p.setY(i,.025+Math.max(0,Math.cos(a*8))**1.5*.04)}s.computeVertexNormals();g.add(e);for(let i=0;i<8;i++){const a=i*PI/4;g.add(piece(new T.SphereGeometry(.0085,14,10),new T.MeshStandardMaterial({color:i%2?"#8f1420":"#173a8a",roughness:.08,metalness:.1}),[Math.sin(a)*.107,.072,Math.cos(a)*.128]),piece(new T.SphereGeometry(.007,10,8),O,[Math.sin(a)*.111,.145,Math.cos(a)*.132]))}return g},
 crete(c){const g=new T.Group,n=900,G=new T.ConeGeometry(.0028,1,4,3);G.translate(0,.5,0);const M=new T.MeshStandardMaterial({color:c,roughness:.7}),I=new T.InstancedMesh(G,M,n),o=new T.Object3D;for(let i=0;i<n;i++){const f=Math.random(),a=-.8+f*2.6,R=.116,x=(Math.random()-.5)*.03;o.position.set(x,Math.cos(a)*R*1.03-.004,-Math.sin(a)*R*1.16+.006);o.rotation.set(-a+(Math.random()-.5)*.3,0,-x*9+(Math.random()-.5)*.25);o.scale.set(1.2,.055+Math.random()*.03-f*.02,1.2);o.updateMatrix();I.setMatrixAt(i,o.matrix)}I.castShadow=true;I.frustumCulled=false;g.add(I);return g},
 lunettes(){const O=metal("#b08a4a",.3),g=new T.Group,V=new T.MeshStandardMaterial({color:"#dfeef0",transparent:true,opacity:.18,roughness:.05});for(const x of[-.032,.032])g.add(piece(new T.TorusGeometry(.021,.0018,8,30),O,[x,-.018,.112]),piece(new T.CircleGeometry(.021,24),V,[x,-.018,.112]),piece(new T.CylinderGeometry(.0013,.0013,.11,6),O,[x*2.35,-.014,.06],[PI/2,0,x>0?-.18:.18]));g.add(piece(new T.TorusGeometry(.011,.0016,6,16,PI),O,[0,-.018,.113]));return g}};
function matiereMailles(){if(prets.has("mailles"))return prets.get("mailles");const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");x.fillStyle="#15130f";x.fillRect(0,0,128,128);x.lineWidth=4;for(let j=-1;j<9;j++)for(let i=-1;i<9;i++){x.strokeStyle=j%2?"#b9b9b6":"#8d8d8a";x.beginPath();x.arc(i*16+(j%2)*8,j*16,8,0,7);x.stroke()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(9,3);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const M=new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:2,metalness:.75,roughness:.45,side:T.DoubleSide});prets.set("mailles",M);return M}

/* Un héros de la table : l'allure choisie donne le visage, le corps et la coiffe */
const ALLURES={cheveux:["robe","femme"],capuche:["capuche","rodeur"],chapeau:["gilet","barbu"],casque:["tunique","soldat"],couronne:["tunique","roi"],crete:["gilet","chauve"],lunettes:["tunique","ancien"]};
const terne=(c,k,v)=>{const x=new T.Color(c),h={};x.getHSL(h);x.setHSL(h.h,h.s*k,h.l*v);return"#"+x.getHexString()};
function heros(j,PEAUX,o={}){if(j.app&&dans("bases",j.app.base))return aLaCarte(j,PEAUX,o);const[corps,tete]=ALLURES[j.tete]||ALLURES.cheveux,g=humain({corps,tete,haut:terne(j.couleur,.72,.8),cape:terne(j.couleur,.6,.42),peau:j.peau?PEAUX[j.peau]:null,phase:(j.couleur.charCodeAt(2)*3)%20,...o});const c=COIFFES[j.tete]?.(terne(j.couleur,j.tete==="crete"?1:.5,j.tete==="crete"?.9:.35));if(c)g.userData.pose.add(c);return g}
/* ---------- Personnages à la carte : une tête, des cheveux, une barbe, une tenue et des calques de peau, modelés avec Blender ----------
   Consignes des fichiers : source/PERSONNAGES.md. L'apparence est un objet plat, par exemple
   {base:"h",peau:"#e8b996",yeux:"#4a7a9a",cheveux:"court",teinte:"#3a2618",barbe:"",sourcils:"epais",cicatrice:"oeil",tenue:"aventurier",f_menton:30} */
const P=B+"perso/",fichiers=new Map,images=new Map;let CAT={bases:[],cheveux:[],barbes:[],calques:[],tenues:[],accessoires:[]};
const piece3D=n=>{if(!fichiers.has(n))fichiers.set(n,L.loadAsync(P+n+".glb").then(x=>x.scene).catch(e=>{fichiers.delete(n);throw e}));return fichiers.get(n)};
// une seule image de mèches pour toutes les coiffures ; et les deux faces d'une mèche prennent la même lumière
let mechesP=null;const meches=()=>mechesP??=TL.loadAsync(P+"meches.webp").then(t=>{t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t});
const droit=s=>{s.fragmentShader=s.fragmentShader.replace("#include <normal_fragment_begin>",T.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0","1.0"))};
const calque=n=>{if(!images.has(n))images.set(n,TL.loadAsync(P+"calques/"+n+".webp").then(t=>t.image).catch(e=>{images.delete(n);throw e}));return images.get(n)};
// ce qui est peint à même le crâne ou le menton, sous les mèches
const CRANE={rase:"rase",court:"court",ondule:"court","mi-long":"tire",long:"tire",queue:"tire",chignon:"tire",tresses:"tire","tresse-longue":"tire",boucle:"boucle",crete:"rase",degarni:"degarni",gris:"gris"},POILS={courte:"courte",moustache:"moustache",bouc:"bouc",longue:"pleine",tressee:"pleine",pleine:"pleine",fournie:"pleine"};
const COUVRE=/^(capuche|chapeau|casque|bandana)$/,EXPR=/^AA_VI_1[013]|^AK_(01|02|09|10|44|45)_/;
const TENUES0={tunique:"tunique",gilet:"gilet",cape:"capuche",robe:"robe"},COIFFES0=/^(chapeau|casque|couronne|lunettes)$/;
const dans=(l,n)=>!!n&&CAT[l].includes(n);
// applique les réglages du visage à une copie des sommets, et ne garde que les expressions dont l'animation se sert
const lire=(a,i,k)=>k?k===1?a.getY(i):a.getZ(i):a.getX(i);
function former(geo,dico,app){const g=geo.clone(),noms=Object.keys(dico||{}),p0=geo.attributes.position,n0=geo.attributes.normal,mp=geo.morphAttributes.position,mn=geo.morphAttributes.normal;if(!mp)return[g,null];
 const regl=noms.filter(n=>n.startsWith("V_")).map(n=>[dico[n],(Number(app["f_"+n.slice(2)])||0)/100]).filter(x=>x[1]);
 if(regl.length){const p=new Float32Array(p0.count*3),n=n0&&new Float32Array(p0.count*3);for(let i=0;i<p0.count;i++)for(let k=0;k<3;k++){let v=lire(p0,i,k),w=n?lire(n0,i,k):0;for(const[m,q]of regl){v+=lire(mp[m],i,k)*q;if(n&&mn)w+=lire(mn[m],i,k)*q}p[i*3+k]=v;if(n)n[i*3+k]=w}g.setAttribute("position",new T.BufferAttribute(p,3));if(n){g.setAttribute("normal",new T.BufferAttribute(n,3));g.normalizeNormals()}}
 const garde=noms.filter(n=>EXPR.test(n));g.morphAttributes={position:garde.map(n=>mp[dico[n]])};return[g,Object.fromEntries(garde.map((n,i)=>[n,i]))]}
// la peau : couleur choisie, puis les calques, sur une seule image
const peaux=new Map;
async function peindre(img,app){const f=app.base==="f"?"-f":"-h",nom=n=>dans("calques",n+f)?n+f:dans("calques",n)?n:null;
 app={...app,crane:"crane-"+(CRANE[app.cheveux]||""),poils:"barbe-"+(POILS[app.barbe]||"")};const C=[["crane",app.teinte],["poils",app.teinte],["marque",1],["marque2",1],["cicatrice",1],["cicatrice2",1],["ombre",app.teinte,.75],["peinture",app.cpeinture],["maquillage",app.cmaquillage],["levres",app.clevres,.7],["sourcils",app.csourcils||app.teinte]].map(([k,c,al])=>[nom(app[k]),c,al||1]).filter(x=>x[0]);
 const cle=[img.src||img.currentSrc||app.base,app.peau,app.yeux,...C.flat()].join("|");if(peaux.has(cle)){const t=peaux.get(cle);peaux.delete(cle);peaux.set(cle,t);return t}
 const ims=await Promise.all(C.map(x=>calque(x[0]))),W=img.width,H=img.height,c=document.createElement("canvas"),x=c.getContext("2d");c.width=W;c.height=H;x.drawImage(img,0,0);
 x.globalCompositeOperation="multiply";x.fillStyle=facteur(img,app.peau);
 // la peau seulement : l'intérieur de la bouche et les yeux partagent la même image, en bas à gauche
 x.beginPath();x.rect(0,0,W,H);[[0,.59],[.145,.59],[.145,.70],[.23,.765],[.23,.83],[.37,.83],[.37,1],[0,1]].forEach(([u,v],i)=>i?x.lineTo(u*W,v*H):x.moveTo(u*W,v*H));x.closePath();x.fill("evenodd");
 x.fillStyle=app.yeux||"#5a3d24";x.beginPath();x.arc(.2632*W,.9307*H,.0176*W,0,7);x.fill();x.globalCompositeOperation="source-over";
 const k=document.createElement("canvas"),y=k.getContext("2d");k.width=W;k.height=H;
 C.forEach(([,col,al],i)=>{y.globalCompositeOperation="copy";y.drawImage(ims[i],0,0,W,H);if(typeof col==="string"){y.globalCompositeOperation="multiply";y.fillStyle=col;y.fillRect(0,0,W,H);y.globalCompositeOperation="destination-in";y.drawImage(ims[i],0,0,W,H)}x.globalAlpha=al;x.drawImage(k,0,0)});
 const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;peaux.set(cle,t);if(peaux.size>14){const[a,b]=peaux.entries().next().value;peaux.delete(a);b.dispose()}return t}
// couleur moyenne d'une peau, pour viser la teinte choisie quelle que soit la texture de départ
const moyennes=new WeakMap;
function moyenne(img){if(moyennes.has(img))return moyennes.get(img);const c=document.createElement("canvas"),x=c.getContext("2d",{willReadFrequently:true});c.width=c.height=48;x.drawImage(img,0,0,48,48);const d=x.getImageData(0,0,48,48).data,v=[0,1,2].map(k=>{const l=[];for(let i=0;i<d.length;i+=4)if(d[i+3]>200&&d[i]>70)l.push(d[i+k]);l.sort((a,b)=>a-b);return l.length?l[l.length*.6|0]:200});moyennes.set(img,v);return v}
const hexa=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),facteur=(img,peau)=>{const m=moyenne(img),p=hexa(peau||"#e8b996");return"rgb("+p.map((v,k)=>Math.min(255,Math.round(v/m[k]*255))).join()+")"};
// les tenues ne portent pas d'image : chaque morceau nomme sa matière. "corps_…" reprend le tissu et les plis du corps d'origine
const ETOFFES={tissu1:["laine",1],tissu2:["laine",2],velours1:["velours",1],velours2:["velours",2],lin:["laine","#d8ccb2"],cuir:["cuir","#b8a078"],cuirnoir:["cuir","#6e6454"],corde:["laine","#d8b880"]};
function etoffe(n,c1,c2,fem,peau){const corps=n.startsWith("corps_"),k=corps?n.slice(6):n;
 if(k==="peau"||corps){let a=null;gens["corps-"+(fem?"robe":"tunique")].traverse(e=>{if(e.isSkinnedMesh&&(!a||(e.material.userData.zone||e.material.name)===(k==="peau"?"peau":"haut")))a=e.material});const M=a.clone(),t=a.userData.ton;M.metalness=0;if(k==="peau"){if(t)M.color.copy(rapport(hexa(peau||"#e8b996"),t));return M}
  const c=k==="cuir"?"#6b452c":k==="cuirnoir"?"#33241c":ETOFFES[k][1];M.color.set(c===1?c1:c===2?c2:c).multiplyScalar(1.3);M.roughness=/cuir/.test(k)?.6:.95;M.roughnessMap=null;return M}
 if(k==="acier")return metal("#a4a8ad",.38);if(k==="or")return metal("#c4933f",.34);if(k==="maille")return matiereMailles();if(k==="gemme"){const h="gemme"+c2;if(!prets.has(h))prets.set(h,new T.MeshStandardMaterial({color:c2,roughness:.06,metalness:.15,emissive:c2,emissiveIntensity:.25}));return prets.get(h)}
 const[m,c]=ETOFFES[k]||ETOFFES.tissu1;return matiere(m,{teinte:c===1?c1:c===2?c2:c,double:1})}
async function monter(j,app,g,u,o){const fem=app.base==="f",x=fem?"f":"h",modele=gens["corps-"+(fem?"robe":"tunique")],s=GLTF3.clone(modele),mx=new T.AnimationMixer(s),os={},morphes=[],retirer=[];
 s.updateMatrixWorld(true);s.traverse(b=>{if(b.isBone||/^Bip01/.test(b.name)){os[b.name]=b;b.userData.repos=b.matrixWorld.clone()}else if(b.isMesh)retirer.push(b)});retirer.forEach(e=>e.parent.remove(e));
 const inv=n=>os[n].userData.repos.clone().invert(),c1=terne(j.couleur,.8,.85),c2=app.c2||terne(j.couleur,.5,.42),chev=app.teinte||"#3a2618",jobs=[];
 const poser=async(fichier,filtre)=>{const sc=await piece3D(fichier);sc.updateMatrixWorld(true);const l=[];sc.traverse(e=>{if(e.isMesh)l.push(e)});
  for(const e of l){let v=null;for(let q=e;q;q=q.parent){const m=/^([hf])(-haut)?([._]?\d*|_[a-z]+\d?(_\d+)?)$/.exec(q.name);if(m){v=m;break}}if(v&&v[1]!==x&&l.some(k=>{for(let q=k;q;q=q.parent)if(q.name[0]===x&&/^[hf](-haut)?([._]?\d*|_[a-z]+\d?(_\d+)?)$/.test(q.name))return true}))continue;if(v?.[2]&&COUVRE.test(app.coiffe||""))continue;if(filtre&&!filtre(e))continue;
   const n=e.material.name.replace(/[._]\d+$/,""),vet=/^(tenues|accessoires)/.test(fichier),M=vet?etoffe(n,c1,c2,fem,app.peau):e.material.clone();if(!vet)M.metalness=0;let[geo,dico]=former(e.geometry,e.morphTargetDictionary,app);
   if(vet);else if(n==="peau"){const tete=fichier.startsWith("base");if(M.map)if(tete){M.map=await peindre(e.material.map.image,app);M.color.set("#fff")}else M.color.setStyle(facteur(e.material.map.image,app.peau));else M.color.set(app.peau||"#e8b996")}
   else if(n==="iris")M.color.set(app.yeux||"#5a3d24");else if(n==="cheveux"){M.color.set(chev);M.map=await meches();M.roughness=.62;M.onBeforeCompile=droit}else if(n==="tissu1")M.color.set(c1);else if(n==="tissu2")M.color.set(c2);
   if(!vet&&(n==="cheveux"||n==="cils"||M.transparent&&n!=="oeil")){M.transparent=false;M.alphaTest=n==="cils"?.3:.4;M.side=T.DoubleSide;M.alphaToCoverage=false}
   let m;if(e.isSkinnedMesh){m=new T.SkinnedMesh(geo,M);const b=e.skeleton.bones.map(b=>os[b.name]?b.name:"Bip01_Head");m.bind(new T.Skeleton(b.map(k=>os[k]),b.map(inv)),new T.Matrix4);s.add(m)}
   else{m=new T.Mesh(geo,M);m.applyMatrix4(inv("Bip01_Head").multiply(e.matrixWorld));os.Bip01_Head.add(m)}
   if(dico){m.morphTargetDictionary=dico;m.morphTargetInfluences=Object.keys(dico).map(()=>0);morphes.push(m)}
   m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.userData.perso=true}};
 jobs.push(poser("base-"+x));const relief=(c,n)=>dans(c,n)&&!dans("peints",n);if(relief("cheveux",app.cheveux)&&app.coiffe!=="capuche")jobs.push(poser("cheveux/"+app.cheveux));if(!fem&&relief("barbes",app.barbe))jobs.push(poser("barbes/"+app.barbe));
 for(const k of["coiffe","accessoire"])if(dans("accessoires",app[k]))jobs.push(poser("accessoires/"+app[k]));
 const tenue=dans("tenues",app.tenue+"-"+x)?app.tenue+"-"+x:null;if(tenue)jobs.push(poser("tenues/"+tenue));
 else{ // tenues d'origine, en attendant ou en plus de celles de Blender
  const src=gens["corps-"+(fem?"robe":TENUES0[app.tenue]&&app.tenue!=="robe"?TENUES0[app.tenue]:"tunique")];src.updateMatrixWorld(true);src.traverse(e=>{if(!e.isSkinnedMesh)return;const n=e.material.userData.zone||e.material.name,t=e.material.userData.ton,M=e.material.clone();M.metalness=0;if(n==="peau"){if(t)M.color.copy(rapport(hexa(app.peau||"#e8b996"),t))}else{M.color.set(n==="bas"?c2:n==="bottes"?"#4a2f1d":c1);M.color.multiplyScalar(1.3);M.roughness=n==="bottes"?.6:.95;M.roughnessMap=null}
   const m=new T.SkinnedMesh(e.geometry.clone(),M);m.bind(new T.Skeleton(e.skeleton.bones.map(b=>os[b.name]||os.Bip01_Spine),e.skeleton.boneInverses),e.bindMatrix);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;s.add(m)})}
 await Promise.all(jobs);g.add(s);const r=animer({s,g,os,a:anims[fem?"female":"male"],mx,morphes,o:{phase:(j.couleur.charCodeAt(2)*3)%20,...o},u});
 if(!dans("accessoires",app.coiffe)&&COIFFES0.test(app.coiffe||"")){const c=COIFFES[app.coiffe](terne(j.couleur,.5,.35));u.pose.add(c)}return r}
function aLaCarte(j,PEAUX,o){const g=new T.Group,u=reperes();g.userData=u;let vrai=null;u.maj=()=>{};
 u.pret=monter(j,j.app,g,u,o).catch(e=>{console.warn("Personnage incomplet",e);g.clear();const k=heros({...j,app:null},PEAUX,o);g.add(k);const v=k.userData;u.maj=(dt,t,e)=>{for(const n of["corps","tete","bouche"]){v[n].rotation.copy(u[n].rotation);v[n].scale.copy(u[n].scale)}v.maj(dt,t,e)};u.os=v.os;u.pose=v.pose});return g}
/* Le maître du jeu, modelé avec Blender : corps, tete, bras_g et bras_d sont des morceaux rigides, la bouche est une clé de forme.
   scene.js tourne des repères vides ; maj() en reporte une version plus retenue sur le modèle, dont les mains reposent sur la table. */
function maitreJeu(){const g=objet("maitre"),n=k=>g.getObjectByName(k),vide=()=>new T.Object3D,c=n("corps"),t=n("tete"),B=[n("bras_d"),n("bras_g")],y0=t.position.y,m0=[];
 g.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;if(o.morphTargetInfluences)m0.push(o)});for(const e of[c,t,...B])e.rotation.order="YXZ";
 const u={corps:vide(),tete:vide(),bras:[vide(),vide()],bouche:vide(),orbe:{material:{},position:{}}};u.bouche.scale.set(1,.16,1);let v=0,p=0,ge=0;
 u.maj=(dt,tps,e={})=>{const parle=e.parle||0,k=Math.min(1,dt*18),l=Math.min(1,dt*2.5);p+=((parle>.04?1:0)-p)*l;ge+=((e.ecrit?1:0)-ge)*l;
  const f=Math.max(0,Math.min(1,parle*.9))*(.62+.38*Math.sin(tps*17)*Math.sin(tps*7.3+1));v+=(f-v)*k;for(const o of m0)o.morphTargetInfluences[0]=v;
  c.rotation.x=Math.sin(tps*.9)*.006+ge*.012;t.position.y=y0+Math.sin(tps*.9)*.0025;t.rotation.set(u.tete.rotation.x*.45+p*Math.sin(tps*1.7)*.03,u.tete.rotation.y*.7,p*Math.sin(tps*1.1)*.03);
  B.forEach((b,i)=>{const s=i?1:-1;b.rotation.x=-ge*(.16+.07*Math.sin(tps*2.4+i*2))-p*Math.max(0,Math.sin(tps*.8+i*2.4))*.2;b.rotation.y=s*(ge*.05*Math.sin(tps*1.9+i)+p*.05*Math.sin(tps*1.2+i))})};
 u.maj(0,0);g.userData=u;return g}
window.JDR_REEL={maitreJeu,actif:false,heros,COIFFES,metal,E,charger,matiere,objet,humain,mats,get catalogue(){return CAT},TENUES0:Object.keys(TENUES0)};
}
