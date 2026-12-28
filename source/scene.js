// La table en 3D. Dépend de three.min.js. La page appelle creerScene3D() et garde toute la logique du jeu.
{
const T=window.THREE,PI=Math.PI,H=2.35,SIEGE=4.25; // H : hauteur du plateau, SIEGE : distance des chaises
const calme=matchMedia("(prefers-reduced-motion:reduce)");
const mats=new Map;
const mat=(c,o={})=>{const k=c+JSON.stringify(o);if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:.85,flatShading:true,...o}));return mats.get(k)};
const lum=(c,i=1.6)=>mat(c,{emissive:c,emissiveIntensity:i});
const m=(g,c,x=0,y=0,z=0,o={})=>{const e=new T.Mesh(g,typeof c==="string"?mat(c):c);e.position.set(x,y,z);if(o.r)e.rotation.set(...o.r);if(o.s)Array.isArray(o.s)?e.scale.set(...o.s):e.scale.setScalar(o.s);e.castShadow=o.ombre!==false;e.receiveShadow=true;return e};
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,n=12)=>new T.CylinderGeometry(a,b,h,n),cone=(r,h,n=8)=>new T.ConeGeometry(r,h,n),boule=(r,n=1)=>new T.IcosahedronGeometry(r,n),sph=(r,a=16,b=12)=>new T.SphereGeometry(r,a,b);
const grp=(...k)=>{const g=new T.Group;g.add(...k.flat(9).filter(Boolean));return g};
const alea=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507)+0x9e3779b9|0;let t=h^h>>>13;t=Math.imul(t,3266489909);return((t^t>>>16)>>>0)/4294967296}};
const jeter=g=>g.traverse(o=>{if(o.isSprite){o.material.dispose();return}o.geometry?.dispose();if(o.userData.propre){o.material.map?.dispose();o.material.dispose()}});
const toile=(w,h,f)=>{const c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
const planches=(a,b,n=8)=>toile(512,512,(x,w,h)=>{const r=alea(a);x.fillStyle=a;x.fillRect(0,0,w,h);for(let i=0;i<n;i++){x.fillStyle=b;x.globalAlpha=.12+r()*.25;x.fillRect(i*w/n,0,w/n,h);x.globalAlpha=.25;for(let k=0;k<7;k++){x.fillRect(i*w/n+r()*w/n,r()*h,1.5,60+r()*260)}x.globalAlpha=.8;x.fillStyle="#120a05";x.fillRect(i*w/n,0,3,h);x.fillRect(i*w/n,r()*h,w/n,3)}});
const dalles=(a,b,n=8,j="#0008")=>toile(512,512,(x,w)=>{const r=alea(a+b);for(let i=0;i<n;i++)for(let k=0;k<n;k++){x.fillStyle=(i+k)%2?a:b;x.fillRect(i*w/n,k*w/n,w/n,w/n);x.fillStyle="#000";x.globalAlpha=r()*.12;x.fillRect(i*w/n,k*w/n,w/n,w/n);x.globalAlpha=1;x.strokeStyle=j;x.lineWidth=2;x.strokeRect(i*w/n,k*w/n,w/n,w/n)}});
const propre=(o)=>new T.MeshStandardMaterial({roughness:.85,...o});

/* ---------- Matières médiévales : couleur et relief dessinés ensemble, une seule fois ---------- */
const matieres=new Map;
function matiere(nom,dessin,o={}){if(matieres.has(nom))return matieres.get(nom);
 const N=512,mk=()=>{const c=document.createElement("canvas");c.width=c.height=N;return c},A=mk(),B=mk(),x=A.getContext("2d",{willReadFrequently:true}),y=B.getContext("2d",{willReadFrequently:true}),r=alea(nom);
 y.fillStyle="#808080";y.fillRect(0,0,N,N);dessin(x,y,r,N);
 const a=x.getImageData(0,0,N,N),b=y.getImageData(0,0,N,N),g=o.grain??16;for(let i=0;i<a.data.length;i+=4){const k=(r()-.5)*g;a.data[i]+=k;a.data[i+1]+=k;a.data[i+2]+=k;const q=(r()-.5)*g*.9;b.data[i]+=q;b.data[i+1]+=q;b.data[i+2]+=q}x.putImageData(a,0,0);y.putImageData(b,0,0);
 const tx=(c,col)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(col)t.colorSpace=T.SRGBColorSpace;return t};
 const e=new T.MeshStandardMaterial({map:tx(A,1),bumpMap:tx(B),bumpScale:o.relief??3,roughness:o.rug??.9,metalness:0,color:o.teinte||"#fff"});matieres.set(nom,e);return e}
const nuance=(r,c,k=.2)=>{const t=new T.Color(c);t.offsetHSL((r()-.5)*.02,(r()-.5)*k*.5,(r()-.5)*k*.55);return"#"+t.getHexString()};
const taches=(x,r,N,n,c,a,t=90)=>{for(let i=0;i<n;i++){const px=r()*N,py=r()*N,q=20+r()*t;for(const ox of[-N,0,N])for(const oy of[-N,0,N]){const g=x.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,q);g.addColorStop(0,c);g.addColorStop(1,"#0000");x.globalAlpha=a*(.5+r()*.5);x.fillStyle=g;x.fillRect(px+ox-q,py+oy-q,q*2,q*2)}}x.globalAlpha=1};
const blocs=(rangs,min,max,tons,joint)=>(x,y,r,N)=>{x.fillStyle=joint;x.fillRect(0,0,N,N);y.fillStyle="#303030";y.fillRect(0,0,N,N);const h=N/rangs;
 for(let j=0;j<rangs;j++){let px=-r()*40,p0=px;while(px<p0+N-1){let w=min+r()*(max-min);if(p0+N-px-w<min*.7)w=p0+N-px;for(const o of[0,N]){const e=3+r()*2,X=px+o+e/2,Y=j*h+e/2,W=w-e,H2=h-e,ry=9;x.fillStyle=nuance(r,tons[r()*tons.length|0],.22);x.beginPath();x.roundRect(X,Y,W,H2,ry);x.fill();const g=y.createLinearGradient(0,Y,0,Y+H2);g.addColorStop(0,"#d8d8d8");g.addColorStop(.25,"#b4b4b4");g.addColorStop(1,"#8c8c8c");y.fillStyle=g;y.beginPath();y.roundRect(X+1,Y+1,W-2,H2-2,ry);y.fill();x.globalAlpha=.25;x.fillStyle="#000";x.fillRect(X+4,Y+H2-5,W-8,4);x.fillStyle="#fff";x.globalAlpha=.1;x.fillRect(X+5,Y+2,W-10,3);x.globalAlpha=1}px+=w}}
 taches(x,r,N,14,"#000",.22);taches(y,r,N,20,"#000",.25,40)};
const veines=(n,tons,o={})=>(x,y,r,N)=>{const w=N/n;for(let i=0;i<n;i++){const X=i*w;x.fillStyle=nuance(r,tons[i%tons.length],.16);x.fillRect(X,0,w,N);const v=90+r()*60;y.fillStyle=`rgb(${v},${v},${v})`;y.fillRect(X,0,w,N);x.save();y.save();x.beginPath();x.rect(X,0,w,N);x.clip();y.beginPath();y.rect(X,0,w,N);y.clip();
  for(let k=0;k<w/2.4;k++){const a=X+r()*w,f=r()*6.28,am=1+r()*3,s=r()<.75;for(const c of[x,y]){c.strokeStyle=s?"#000":"#fff";c.globalAlpha=(c===x?.05:.12)+r()*.13;c.lineWidth=.6+r()*1.5;c.beginPath();for(let q=0;q<=N;q+=16)c.lineTo(a+Math.sin(q/N*6.283+f)*am,q);c.stroke()}}
  if(r()<.7){const a=X+w*(.25+r()*.5),b=r()*N;for(let q=8;q>0;q--)for(const c of[x,y]){c.globalAlpha=.16;c.strokeStyle="#000";c.lineWidth=1.4;c.beginPath();c.ellipse(a,b,q*w*.022,q*w*.05,0,0,7);c.stroke()}}
  x.restore();y.restore();if(!o.plein){x.globalAlpha=.85;x.fillStyle="#0d0603";x.fillRect(X-1.5,0,3.5,N);y.fillStyle="#000";y.fillRect(X-2,0,4.5,N);const b=r()*N;x.fillRect(X,b,w,3);y.fillRect(X,b,w,4);x.fillStyle="#1c1512";for(const c of[X+w*.2,X+w*.8]){x.beginPath();x.arc(c,(b+12)%N,2.4,0,7);x.fill()}x.globalAlpha=1}}
 taches(x,r,N,9,"#000",.2)};
const PIERRE=()=>matiere("pierre",blocs(7,70,150,["#8a8074","#776d62","#93887a","#6b635b"],"#2c2520"),{relief:7}),DALLE=()=>matiere("dalle",blocs(4,100,190,["#6d6257","#5c5249","#786c5f","#544b43"],"#1a1411"),{relief:5,rug:.72}),
 CREPI=()=>matiere("crepi",(x,y,r,N)=>{x.fillStyle="#b59a70";x.fillRect(0,0,N,N);taches(x,r,N,26,"#6b4f2c",.35);taches(x,r,N,14,"#e2cda0",.35);taches(y,r,N,60,"#fff",.25,30);taches(y,r,N,60,"#000",.25,30);for(let i=0;i<5;i++){let a=r()*N,b=r()*N;for(const c of[x,y]){c.strokeStyle="#241708";c.globalAlpha=.45;c.lineWidth=1.3}x.beginPath();y.beginPath();for(let k=0;k<12;k++){x.lineTo(a,b);y.lineTo(a,b);a+=(r()-.5)*34;b+=r()*20}x.stroke();y.stroke()}x.globalAlpha=y.globalAlpha=1},{relief:3}),
 POUTRE=()=>matiere("poutre",veines(1,["#4a2e1a"],{plein:1}),{relief:6,rug:.85}),CHENE=()=>matiere("chene",veines(5,["#8a5a30","#7a4d28","#946237"]),{relief:3,rug:.55}),MEUBLE=()=>matiere("meuble",veines(3,["#6d4323","#5e391d","#764a28"]),{relief:3,rug:.7}),
 tissus=new Map,TISSU=c=>{if(tissus.has(c))return tissus.get(c);const b=matiere("tissu",(x,y,r,N)=>{x.fillStyle="#e6e6e6";x.fillRect(0,0,N,N);for(let i=0;i<N;i+=4){y.fillStyle=i%8?"#8c8c8c":"#707070";y.fillRect(i,0,2,N);y.globalAlpha=.5;y.fillRect(0,i,N,2);y.globalAlpha=1}taches(x,r,N,8,"#000",.18);taches(x,r,N,6,"#fff",.2)},{relief:1.2,rug:.96,grain:14}),e=b.clone();e.color.set(c);tissus.set(c,e);return e},
 FER=()=>mat("#4b4a4a",{metalness:.85,roughness:.45,flatShading:false}),OR=()=>mat("#e0ab48",{metalness:.6,roughness:.35,flatShading:false,emissive:"#5a3508",emissiveIntensity:.5}),ETAIN=()=>mat("#b3b4af",{metalness:.55,roughness:.35,flatShading:false}),CIRE=()=>mat("#efe0bb",{roughness:.5,flatShading:false,emissive:"#ff9a3a",emissiveIntensity:.25});
// Boîte texturée à l'échelle réelle, avec le fil du bois dans la longueur
const bx=(w,h,d,M,x=0,y=0,z=0,o={})=>{const g=box(w,h,d),u=g.attributes.uv,e=o.e||3,t=(w*7+h*3+d*5)%1,F=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++){const[a,b]=F[f],tourne=o.fil&&a>b;for(let i=f*4;i<f*4+4;i++){const p=u.getX(i)*a/e+t,q=u.getY(i)*b/e+t;tourne?u.setXY(i,q,p):u.setXY(i,p,q)}}return m(g,M,x,y,z,o)};
const po=(w,h,d,x,y,z,o={})=>bx(w,h,d,POUTRE(),x,y,z,{fil:1,e:2.2,...o}),mb=(w,h,d,x,y,z,o={})=>bx(w,h,d,MEUBLE(),x,y,z,{fil:1,e:2,...o});
const lisse=(c,o={})=>mat(c,{flatShading:false,...o});
/* Lueurs : de simples images additives, bien moins chères que de vraies lumières */
let texLueur=null,texFlamme=null;
const lueurS=(c,t,a=.5)=>{texLueur??=toile(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"#fff");g.addColorStop(.25,"#ffffff70");g.addColorStop(1,"#fff0");x.fillStyle=g;x.fillRect(0,0,128,128)});const s=new T.Sprite(new T.SpriteMaterial({map:texLueur,color:c,blending:T.AdditiveBlending,transparent:true,opacity:a,depthWrite:false,fog:false}));s.scale.setScalar(t);s.userData.lueur=a;return s};
const flammeS=(w,h,x,y,z)=>{texFlamme??=toile(64,128,c=>{const g=c.createRadialGradient(32,92,2,32,84,40);g.addColorStop(0,"#fffbe0");g.addColorStop(.35,"#ffc552");g.addColorStop(.7,"#ff6a12");g.addColorStop(1,"#ff3a0000");c.fillStyle=g;c.beginPath();c.moveTo(32,2);c.bezierCurveTo(40,40,62,66,58,96);c.bezierCurveTo(54,126,10,126,6,96);c.bezierCurveTo(2,66,24,40,32,2);c.fill()});
 const s=new T.Sprite(new T.SpriteMaterial({map:texFlamme,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));s.center.set(.5,.08);s.scale.set(w,h,1);s.position.set(x,y,z);s.userData.flamme=[w,h,x*7+z*3];return s};
const bougie=(x,y,z,h=.3,r=.05)=>{const l=lueurS("#ff9a3c",.95,.42);l.position.set(x,y+h+.07,z);return[m(cyl(r,r*1.08,h,10),CIRE(),x,y+h/2,z),flammeS(.09,.24,x,y+h-.01,z),l]};
// Réunit les objets fixes par matière : la carte graphique reçoit quelques gros lots au lieu de centaines d'objets
function fondre(g){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),lots=new Map,reste=[];
 (function va(o){for(const e of[...o.children]){if(e.userData.mobile||e.isSprite||e.isPoints||e.userData.propre){reste.push(e);continue}if(e.isMesh&&!Array.isArray(e.material)){const k=e.material.uuid;(lots.get(k)||lots.set(k,{M:e.material,l:[]}).get(k)).l.push(e)}else if(e.isMesh)reste.push(e);va(e)}})(g);
 const f=new T.Group;for(const e of reste){const p=e.matrixWorld.clone().premultiply(inv);e.removeFromParent();p.decompose(e.position,e.quaternion,e.scale);f.add(e)}
 for(const{M,l}of lots.values()){const P=[],Nn=[],U=[],n3=new T.Matrix3,v=new T.Vector3;for(const e of l){const G=e.geometry.index?e.geometry.toNonIndexed():e.geometry,t=e.matrixWorld.clone().premultiply(inv);n3.getNormalMatrix(t);const a=G.attributes,inverse=t.determinant()<0;for(let i=0;i<a.position.count;i++){const k=inverse?i-i%3+[0,2,1][i%3]:i;v.fromBufferAttribute(a.position,k).applyMatrix4(t);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,k).applyMatrix3(n3).normalize();Nn.push(v.x,v.y,v.z);U.push(a.uv?a.uv.getX(k):0,a.uv?a.uv.getY(k):0)}if(G!==e.geometry)G.dispose();e.geometry.dispose()}
  const G=new T.BufferGeometry;G.setAttribute("position",new T.Float32BufferAttribute(P,3));G.setAttribute("normal",new T.Float32BufferAttribute(Nn,3));G.setAttribute("uv",new T.Float32BufferAttribute(U,2));const e=new T.Mesh(G,M);e.receiveShadow=true;e.castShadow=!!g.userData.ombre;f.add(e)}
 return f}

const tasser=(g,...garde)=>{const t=new T.Group;t.userData.ombre=1;for(const e of[...g.children])if(!garde.includes(e))t.add(e);g.add(...fondre(t).children);return g};

/* ---------- Personnages ---------- */
const PEAUX=["#f2c9a5","#d79b6c","#8a5533","#4e2f20","#7fae6a","#7a9fd0","#b9bfc4"];
const sombre=(c,k)=>"#"+new T.Color(c).multiplyScalar(k).getHexString();
// Coque ouverte sur le visage : a = demi-ouverture
const coque=(r,M,a,bas=.72)=>grp(m(new T.SphereGeometry(r,26,10,0,PI*2,0,PI*.27),M),m(new T.SphereGeometry(r,26,12,PI/2+a,PI*2-a*2,PI*.26,PI*(bas-.26)),M));
function coiffe(t,c){const f=sombre(c,.55),g=new T.Group,CH=lisse("#4d2a14",{roughness:.75}),DS={side:T.DoubleSide,flatShading:false};
 const cheveux=(M=CH)=>grp(coque(.495,M,.95,.62),m(sph(.2,12,8),M,-.2,.36,.27,{s:[1.1,.55,.8]}),m(sph(.2,12,8),M,.17,.38,.26,{s:[1.2,.5,.8]}));
 if(t==="capuche"){const M=mat(sombre(c,.8),DS),k=coque(.57,M,.74,.8);k.position.set(0,.02,-.05);k.scale.set(1,1.1,1.05);g.add(k,m(cone(.24,.5,14),M,0,.5,-.42,{r:[-1,0,0]}),m(new T.TorusGeometry(.46,.09,8,24),M,0,-.5,-.02,{r:[PI/2,0,0]}),cheveux())}
 else if(t==="chapeau"){const M=lisse(f,{roughness:.8});g.add(cheveux(),m(cyl(.84,.88,.05,28),M,0,.3,0,{r:[.06,0,.05]}),m(cyl(.3,.46,.52,22),M,0,.55,-.02),m(cyl(.465,.475,.1,22),lisse("#2b170b"),0,.37,0),m(cone(.05,.75,6),lisse("#e9dfc8"),.42,.68,-.12,{r:[-.5,0,-.35]}))}
 else if(t==="casque"){const A=lisse("#aeb6bc",{metalness:.5,roughness:.34});g.add(m(new T.SphereGeometry(.53,26,12,0,PI*2,0,PI*.5),A,0,.06,0,{s:[1,1.08,1]}),m(new T.TorusGeometry(.52,.045,8,30),OR(),0,.07,0,{r:[PI/2,0,0]}),m(box(.09,.36,.05),A,0,-.06,.52),m(new T.SphereGeometry(.53,20,8,PI/2+1,PI*2-2,PI*.48,PI*.2),A,0,.06,0),m(cone(.09,.22,10),OR(),0,.7,0))}
 else if(t==="couronne"){g.add(cheveux(lisse("#2f1a0e")),m(new T.CylinderGeometry(.47,.45,.15,26,1,true),mat("#e6b93c",{metalness:.95,roughness:.25,...DS}),0,.3,0));for(let i=0;i<8;i++){const a=i*PI/4;g.add(m(cone(.06,.2,4),OR(),Math.cos(a)*.46,.46,Math.sin(a)*.46),m(sph(.035,8,6),lum(i%2?"#c2342a":"#3a7ad0",.5),Math.cos(a)*.475,.3,Math.sin(a)*.475))}}
 else if(t==="crete"){const M=lisse(c);g.add(m(new T.SphereGeometry(.475,24,10,0,PI*2,0,PI*.4),lisse("#6b4a35"),0,.01,-.01));for(let i=0;i<8;i++)g.add(m(cone(.09,.44,8),M,0,.55-.045*Math.abs(i-2.4)**1.35,.34-i*.115,{r:[-.16*i+.15,0,0]}))}
 else if(t==="lunettes"){g.add(cheveux(lisse("#7a4a24")));for(const x of[-.18,.18])g.add(m(new T.TorusGeometry(.125,.03,8,20),OR(),x,.05,.44),m(new T.CircleGeometry(.12,18),mat("#9fd8e0",{metalness:.3,roughness:.1,transparent:true,opacity:.35}),x,.05,.445));g.add(m(box(.1,.03,.03),OR(),0,.06,.45))}
 else{g.add(cheveux());const M=CH;g.add(m(new T.CapsuleGeometry(.3,.5,6,14),M,0,-.32,-.25,{s:[1.15,1,.6]}),m(new T.CapsuleGeometry(.1,.5,4,10),M,-.41,-.25,.03,{r:[0,0,-.08]}),m(new T.CapsuleGeometry(.1,.5,4,10),M,.41,-.25,.03,{r:[0,0,.08]}))}
 return g}
const caps=(r,h)=>new T.CapsuleGeometry(r,h,5,14),tourne=(p,n=26)=>new T.LatheGeometry(p.map(([x,y])=>new T.Vector2(x,y)),n);
function perso(j){ // regarde vers +z ; les pieds sont sous la chaise
 const c=j.couleur,H1=TISSU(sombre(c,.92)),H2=TISSU(sombre(c,.5)),cuir=lisse("#3b2214",{roughness:.6}),p=PEAUX[j.peau]||PEAUX[0],P=lisse(p,{roughness:.65}),tete=new T.Group,bras=[];
 tete.position.set(0,3.62,.12);
 tete.add(m(sph(.46,26,20),P,0,0,0,{s:[.96,1.08,.97]}),m(sph(.2,14,10),P,0,-.33,.2,{s:[1.15,.75,1]}),m(sph(.075,12,8),P,0,-.055,.46,{s:[.85,1.1,1]}),coiffe(j.tete,c));
 for(const x of[-1,1])tete.add(m(sph(.088,14,10),lisse("#f4efe6",{roughness:.3}),x*.165,.055,.385,{s:[1,.85,.6]}),m(sph(.05,12,8),lisse("#2a1a10",{roughness:.2}),x*.16,.05,.432,{s:[1,1,.5]}),m(sph(.013,6,5),lum("#fff",1.5),x*.16+.018,.07,.458),m(caps(.022,.12),lisse("#3a2012"),x*.17,.185,.415,{r:[0,0,PI/2-x*.03]}),m(sph(.1,10,8),P,x*.45,-.01,0,{s:[.4,1,.75]}));
 const bouche=m(sph(.1,14,10),"#4a1712",0,-.225,.41,{s:[1,.16,.55],ombre:false});tete.add(bouche);tete.rotation.order="YXZ";
 for(const x of[-1,1]){const b=grp(m(caps(.165,.55),H1,0,-.33,.1,{r:[-.3,0,0]}),m(sph(.21,14,10),H2,0,.02,0),m(caps(.125,.55),H1,-x*.05,-.72,.55,{r:[-1.45,0,-x*.12]}),m(cyl(.15,.14,.16,14),cuir,-x*.09,-.69,.88,{r:[-1.45,0,-x*.12]}),m(sph(.135,14,10),P,-x*.1,-.67,1.05,{s:[.9,.65,1.15]}),m(caps(.04,.1),P,-x*.21,-.66,1.06,{r:[1.2,0,x*.5]}));b.position.set(x*.56,3.02,0);bras.push(b)}
 const corps=grp(m(tourne([[.66,1.5],[.64,1.75],[.52,2.1],[.53,2.5],[.55,2.8],[.44,3.05],[.2,3.2],[.17,3.3]]),H1),m(cyl(.17,.19,.35,14),P,0,3.25,.04),m(new T.TorusGeometry(.27,.075,8,24),H2,0,3.13,.03,{r:[PI/2,0,0]}),m(cyl(.565,.6,.14,24),cuir,0,2.0,0),m(box(.2,.17,.05),OR(),0,2.0,.59),m(box(.13,1,.02),cuir,.0,2.6,.545,{r:[-.05,0,.55]}),
  m(new T.CylinderGeometry(.5,.86,2.0,22,1,true,PI*.6,PI*.8),mat(sombre(c,.42),{side:T.DoubleSide,flatShading:false,roughness:.95}),0,2.15,-.06),m(sph(.075,10,8),OR(),0,3.0,.42),bras,tete);
 const g=grp(corps);for(const x of[-.27,.27])g.add(m(caps(.19,.75),H2,x,1.6,.45,{r:[PI/2,0,0]}),m(caps(.155,.85),lisse("#2f2118"),x,.95,.92),m(caps(.15,.25),cuir,x,.17,1.08,{r:[PI/2,0,0]}));
 bras.forEach(b=>tasser(b));tasser(tete,bouche);tasser(corps,tete,...bras);tasser(g,corps);g.userData={corps,tete,bras,bouche};return g}
function chaise(){const g=grp(mb(1.5,.14,1.35,0,1.3,0),m(box(1.3,.1,1.15),TISSU("#6d1f1c"),0,1.41,.02),mb(1.44,.34,.12,0,3.35,-.72),mb(1.3,.16,.1,0,2.05,-.7));for(const x of[-.36,0,.36])g.add(mb(.18,1.2,.07,x,2.7,-.71));
 for(const x of[-.66,.66])g.add(mb(.17,3.6,.17,x,1.8,-.68),m(sph(.13,12,8),MEUBLE(),x,3.68,-.68),m(cyl(.09,.075,1.3,12),MEUBLE(),x,.65,.58),m(new T.TorusGeometry(.09,.03,6,14),MEUBLE(),x,.8,.58,{r:[PI/2,0,0]}));g.add(mb(1.2,.09,.09,0,.45,.58));return g}
function maitre(){const t=new T.Group,bras=[];t.position.set(0,3.95,.15);
 const M=TISSU("#2e1d3b"),D=mat("#2e1d3b",{side:T.DoubleSide,flatShading:false,roughness:.95}),bouche=m(sph(.12,12,8),lum("#ff9a3e",2.4),0,-.2,.5,{s:[1,.02,.4],ombre:false});bouche.visible=false;t.add(bouche);t.rotation.order="YXZ";
 const cap=coque(.64,D,.72,.84);cap.scale.set(1,1.14,1.08);const bord=m(new T.TorusGeometry(.5,.05,8,30),OR(),0,-.6,.02,{r:[PI/2,0,0]});
 t.add(cap,m(cone(.32,.85,16),D,0,.6,-.48,{r:[-.95,0,0]}),m(sph(.47,20,14),mat("#060409",{roughness:1,flatShading:false}),0,-.02,.04),bord);
 for(const x of[-.17,.17]){const l=lueurS("#ffc45a",.5,.75);l.position.set(x,.03,.56);t.add(m(sph(.062,12,8),lum("#ffd37a",4),x,.03,.49,{s:[1.15,.75,.6]}),l)}
 for(const x of[-1,1]){const b=grp(m(cyl(.18,.4,1.15,20),M,0,-.3,.35,{r:[-1,0,0]}),m(new T.TorusGeometry(.39,.035,8,26),OR(),0,-.6,.83,{r:[.57,0,0]}),m(sph(.16,14,10),lisse("#d8cfc0"),0,-.62,.95,{s:[.9,.6,1.2]}));b.position.set(x*.75,3.2,.1);bras.push(b)}
 const corps=grp(m(tourne([[1.1,.7],[1.02,1.2],[.82,2.1],[.8,2.7],[.72,3.05],[.4,3.35],[.3,3.5]],30),M),m(new T.TorusGeometry(.6,.08,8,30),OR(),0,3.12,.02,{r:[PI/2,0,0]}),m(box(.16,2,.03),OR(),0,2.1,.86,{r:[-.1,0,0]}),m(cyl(.18,.18,.05,20),OR(),0,2.95,.76,{r:[PI/2,0,0]}),m(sph(.09,12,8),lum("#c2342a",1),0,2.95,.8),bras,t);
 const orbe=m(sph(.3,28,20),new T.MeshStandardMaterial({color:"#ffcf8a",emissive:"#ff8a3a",emissiveIntensity:1.2,roughness:.1}),0,H+.62,1.05);orbe.castShadow=false;orbe.userData.propre=true;const lo=lueurS("#ff9a4a",1.7,.45);orbe.add(lo);
 const papier=lisse("#e9dcbd"),livre=grp(m(box(1.5,.04,1),lisse("#4a1f16"),0,H+.02,1.5),m(box(.7,.07,.9),papier,-.35,H+.08,1.5,{r:[0,0,.09]}),m(box(.7,.07,.9),papier,.35,H+.08,1.5,{r:[0,0,-.09]}));for(let i=0;i<6;i++)for(const x of[-.35,.35])livre.add(m(box(.5-(i*37%5)*.04,.006,.025),"#6b5136",x,H+.125,1.2+i*.12,{ombre:false,r:[0,0,x<0?.09:-.09]}));livre.position.set(-1.35,0,.1);livre.rotation.y=.4;
 const g=grp(corps,orbe,livre);bras.forEach(b=>tasser(b));tasser(t,bouche);tasser(corps,t,...bras);tasser(g,corps,orbe);g.userData={corps,tete:t,bras,orbe,bouche};return g}

/* ---------- Salles ---------- */
const R=17;
const mur=(c,h=9,o={})=>{const e=new T.Mesh(new T.CylinderGeometry(R,R,h,14,1,true),propre({color:c,side:T.BackSide,flatShading:true,...o}));e.position.y=h/2;e.receiveShadow=true;e.userData.propre=true;return e};
const sol=(tex,rep=6,o={})=>{tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(rep,rep);const e=new T.Mesh(new T.CircleGeometry(R+(o.plus||0),40),propre({map:tex,...o.m}));e.rotation.x=-PI/2;e.receiveShadow=true;e.userData.propre=true;return e};
const tour=(n,f,d=0)=>Array.from({length:n},(_,i)=>{const a=i/n*PI*2+d,g=f(i);if(!g)return null;const h=grp(g);h.position.set(Math.cos(a)*(R-.7),0,Math.sin(a)*(R-.7));h.rotation.y=-a-PI/2;return h}).filter(Boolean);
const etoiles=(n=500,r=45,bas=-.1)=>{const a=alea("ciel"),p=[];while(p.length<n*3){const u=a()*2-1,t=a()*PI*2;if(u<bas)continue;const s=Math.sqrt(1-u*u);p.push(Math.cos(t)*s*r,u*r,Math.sin(t)*s*r)}const g=new T.BufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute(p,3));const e=new T.Points(g,new T.PointsMaterial({color:"#dfe9ff",size:.22,fog:false}));e.userData.propre=true;return e};
const flamme=(x,y,z,s=1)=>{const g=grp(m(cone(.22*s,.7*s,6),lum("#ff9a2e",3),0,.35*s,0,{ombre:false}),m(cone(.12*s,.42*s,6),lum("#ffe28a",4),0,.25*s,.02,{ombre:false}));g.position.set(x,y,z);g.userData.feu=1;return g};
const etagere=(cs,s)=>{const r=alea(s),g=grp(m(box(3.4,.14,.6),"#4a2c18",0,1.2,0),m(box(3.4,.14,.6),"#4a2c18",0,2.7,0),m(box(3.4,.14,.6),"#4a2c18",0,4.2,0),m(box(.14,4.6,.6),"#4a2c18",-1.7,2.3,0),m(box(.14,4.6,.6),"#4a2c18",1.7,2.3,0));for(const y of[1.27,2.77])for(let x=-1.45;x<1.4;x+=.22+r()*.16){const h=.6+r()*.5;g.add(m(box(.18,h,.4),cs[r()*cs.length|0],x,y+h/2,0,{ombre:false}))}return g};
const fenetre=(c,i=1)=>grp(m(box(2.6,4.6,.2),"#241812",0,4.4,-.1,{ombre:false}),m(box(2.1,4.1,.1),lum(c,i),0,4.4,.03,{ombre:false}),m(box(.1,4.1,.12),"#241812",0,4.4,.08,{ombre:false}),m(box(2.1,.1,.12),"#241812",0,4.9,.08,{ombre:false}));
const tonneau=(x,z,y=0)=>grp(m(cyl(.62,.55,1.5,12),"#7a4a26",x,.75+y,z),m(cyl(.65,.65,.1,12),"#38393b",x,.4+y,z),m(cyl(.65,.65,.1,12),"#38393b",x,1.15+y,z));
const pilier=(h,r,c,n=10)=>grp(m(cyl(r,r*1.12,h,n),c,0,h/2,0),m(box(r*2.8,.4,r*2.8),c,0,.2,0),m(box(r*2.8,.4,r*2.8),c,0,h,0));
/* La taverne : pierre, colombages, grande cheminée derrière le maître du jeu, comptoir, tonneaux et clients */
const chope=(x,y,z)=>grp(m(cyl(.13,.15,.34,16),MEUBLE(),x,y+.17,z),m(new T.TorusGeometry(.14,.016,6,18),FER(),x,y+.07,z,{r:[PI/2,0,0]}),m(new T.TorusGeometry(.135,.016,6,18),FER(),x,y+.27,z,{r:[PI/2,0,0]}),m(new T.TorusGeometry(.1,.025,6,14),FER(),x+.18,y+.18,z),m(sph(.125,12,8),lisse("#f3e6c8"),x,y+.345,z,{s:[1,.4,1]}));
const bouteille=(c,x,y,z)=>grp(m(cyl(.08,.08,.32,12),lisse(c,{roughness:.15,metalness:.1}),x,y+.16,z),m(cyl(.03,.075,.12,12),lisse(c,{roughness:.15,metalness:.1}),x,y+.38,z),m(cyl(.03,.03,.1,8),lisse("#b98f5a"),x,y+.48,z));
const futaille=(r,l,o={})=>{const p=[];for(let i=0;i<=8;i++){const k=i/8*2-1;p.push([r*(1-.18*k*k),k*l/2])}const g=grp(m(tourne([[0,-l/2+.05],...p,[0,l/2-.05]],20),MEUBLE()));for(const k of[-.78,-.35,.35,.78])g.add(m(new T.TorusGeometry(r*(1-.18*k*k)+.012,.032,6,24),FER(),0,k*l/2,0,{r:[PI/2,0,0]}));if(o.couche)g.rotation.x=PI/2;return g};
const banniere=(c,d)=>{const g=grp(m(cyl(.05,.05,2.2,8),FER(),0,8.6,.5,{r:[0,0,PI/2]}),m(sph(.09,10,8),OR(),-1.1,8.6,.5),m(sph(.09,10,8),OR(),1.1,8.6,.5)),f=new T.Shape;f.moveTo(-.9,0);f.lineTo(.9,0);f.lineTo(.9,-3.6);f.lineTo(0,-4.4);f.lineTo(-.9,-3.6);g.add(m(new T.ShapeGeometry(f),mat(c,{side:T.DoubleSide,flatShading:false,roughness:.95}),0,8.55,.5),m(new T.TorusGeometry(.5,.05,6,28),OR(),0,6.9,.53),m(d?cone(.32,.7,4):cone(.36,.62,3),OR(),0,6.9,.53,{s:[1,1,.12]}));return g};
let vitrail=null;
const fenetreM=()=>{const v=vitrail??=(()=>{const t=toile(256,436,(x,w,h)=>{const r=alea("vitre");x.fillStyle="#0c0f16";x.fillRect(0,0,256,436);const a=32,b=44;for(let j=-1;j<12;j++)for(let i=-1;i<6;i++)for(const d of[0,1]){const X=(i+d/2)*a*2,Y=(j+d/2)*b*2;x.fillStyle=nuance(r,["#4f73b4","#5f86c9","#3f5f9c","#7d9bd0"][r()*4|0],.25);x.beginPath();x.moveTo(X,Y-b+3);x.lineTo(X+a-2.5,Y);x.lineTo(X,Y+b-3);x.lineTo(X-a+2.5,Y);x.fill()}});return new T.MeshBasicMaterial({map:t,color:"#b9c4dc"})})(),g=grp(po(2.7,.3,.5,0,3.95,.3),po(2.7,.3,.5,0,8.25,.3),po(.3,4.5,.5,-1.3,6.1,.3),po(.3,4.5,.5,1.3,6.1,.3),po(.16,4.2,.2,0,6.1,.33),m(box(2.4,4.1,.04),v,0,6.1,.27));const l=lueurS("#6f95dc",7,.2);l.position.set(0,6,1);g.add(l);return g};
const ecu=c=>{const f=new T.Shape;f.moveTo(-.75,.9);f.quadraticCurveTo(0,1.1,.75,.9);f.lineTo(.72,-.1);f.quadraticCurveTo(.55,-.9,0,-1.25);f.quadraticCurveTo(-.55,-.9,-.72,-.1);const e=new T.ExtrudeGeometry(f,{depth:.08,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2});const g=grp(m(e,lisse(c,{roughness:.5}),0,6.6,.4),m(box(.16,2,.05),OR(),0,6.55,.55),m(box(1.35,.16,.05),OR(),0,6.95,.55));for(const s of[-1,1]){const p=grp(m(box(.12,3.2,.04),ETAIN(),0,.55,0),m(cone(.085,.3,4),ETAIN(),0,2.3,0,{s:[1,1,.3]}),m(box(.75,.1,.1),OR(),0,-1.05,0),m(cyl(.05,.05,.5,8),lisse("#3b2214"),0,-1.35,0),m(sph(.09,10,8),OR(),0,-1.65,0));p.position.set(0,6.5,.33);p.rotation.z=s*.85;g.add(p)}return g};
const tabouret=(x,z)=>grp(m(cyl(.45,.42,.12,16),MEUBLE(),x,1.25,z),[0,2.1,4.2].map(a=>m(cyl(.06,.08,1.25,8),MEUBLE(),x+Math.cos(a)*.27,.62,z+Math.sin(a)*.27,{r:[Math.sin(a)*.14,0,-Math.cos(a)*.14]})));
const etagereB=s=>{const r=alea(s),g=grp(po(.18,4.6,.7,-2.2,5.7,.6),po(.18,4.6,.7,2.2,5.7,.6));for(const y of[3.6,4.9,6.2,7.5]){g.add(mb(4.5,.12,.75,0,y,.6));for(let x=-1.95;x<1.95;x+=.24+r()*.16)g.add(r()<.72?bouteille(["#2f5a34","#6b2418","#7a5a1e","#24425a","#4a2a4a"][r()*5|0],x,y+.06,.6+r()*.12):m(cyl(.13,.1,.24+r()*.1,12),r()<.5?ETAIN():lisse("#9a5f38"),x,y+.2,.6))}return g};
const clients=(x,z,ry,l)=>{const g=grp(m(cyl(1.5,1.5,.14,26),CHENE(),0,H-.07,0),m(cyl(.18,.28,2.2,12),MEUBLE(),0,1.1,0),m(cyl(.8,.9,.14,16),MEUBLE(),0,.07,0),bougie(.1,H,.1,.28,.06),chope(-.6,H,.5),chope(.7,H,-.3),m(cyl(.32,.26,.05,18),ETAIN(),-.3,H+.03,-.55),m(sph(.2,12,8),lisse("#b9803f",{roughness:.9}),-.3,H+.12,-.55,{s:[1.3,.7,.9]}));
 l.forEach(([a,c,t,k])=>{const p=perso({couleur:c,tete:t,peau:k});p.userData.tete.rotation.set(.05,.35*Math.sin(a*3),0);const q=grp(p,mb(1.3,.14,1.1,0,1.3,0),mb(.14,1.25,.14,-.5,.65,-.4),mb(.14,1.25,.14,.5,.65,-.4),mb(.14,1.25,.14,-.5,.65,.4),mb(.14,1.25,.14,.5,.65,.4));q.position.set(Math.cos(a)*2.35,0,Math.sin(a)*2.35);q.rotation.y=-a-PI/2;g.add(q)});g.position.set(x,0,z);g.rotation.y=ry;return g};
function taverne(){const r=alea("auberge"),g=new T.Group,NB=14,AP=16.6,HT=11.6;
 const pan=k=>{const e=grp(bx(7.8,3.5,.6,PIERRE(),0,1.75,-.05,{e:4.2}),bx(7.8,HT-3.4,.3,CREPI(),0,3.5+(HT-3.5)/2,0,{e:5}),po(7.8,.42,.55,0,3.62,.16),po(7.8,.5,.6,0,HT-.3,.16),po(.7,HT,.8,-3.85,HT/2,.2));if(k%2)for(const s of[-1,1])e.add(po(.34,3.3,.34,s*2.9,9.6,.14,{r:[0,0,s*.62]}));else e.add(po(7.6,.32,.4,0,8.9,.12));return e};
 const deco={
  0:()=>{const P=PIERRE(),e=grp(bx(1.5,5,2,P,-2.7,2.5,1,{e:3.6}),bx(1.5,5,2,P,2.7,2.5,1,{e:3.6}),bx(7.2,1.5,2.2,P,0,5.4,1,{e:3.6}),bx(4.6,HT-6.1,1.5,P,0,6.1+(HT-6.1)/2,.8,{e:3.6}),bx(4,5,.2,mat("#0b0706"),0,2.5,.1),po(7.6,.5,2.6,0,6.3,1.1),bx(7.6,.25,3.4,DALLE(),0,.12,1.6,{e:3}));
   for(const[x,y,z,ry]of[[-.6,.55,1,.3],[.7,.5,1.1,-.25],[0,.95,1,.05]])e.add(m(cyl(.24,.26,2.6,10),lisse("#2a160c"),x,y,z,{r:[0,ry,PI/2]}));for(const[x,w,h]of[[-1.1,1.1,1.9],[-.45,1.5,2.7],[.35,1.6,3],[1,1.2,2.1],[0,2.2,1.7]])e.add(flammeS(w,h,x,.6,1.2+x*.05));
   const l=lueurS("#ff7a2a",11,.55),b=lueurS("#ffb45a",5,.5);l.position.set(0,2.4,2.2);b.position.set(0,1.3,1.9);e.add(l,b,m(sph(.55,18,12),FER(),0,2.55,1.1,{s:[1,.8,1]}),m(cyl(.03,.03,2.2,6),FER(),0,4,1.1));
   for(const[x,h]of[[-3,.35],[-2.6,.22],[2.7,.3],[3.1,.42]])e.add(...bougie(x,6.55,1.5,h,.07));e.add(chope(-1.6,6.55,1.5),m(cyl(.3,.22,.5,16),OR(),1.5,6.8,1.5));for(const s of[-1,1])e.add(m(box(.06,2.6,.06),FER(),s*2.2+s*1.3,1.5,2.4,{r:[.12,0,s*.05]}));return e},
  1:()=>grp(ecu("#7d1f1b"),mb(4,.2,1,0,1.4,1),mb(.25,1.3,.8,-1.7,.65,1),mb(.25,1.3,.8,1.7,.65,1)),13:()=>grp(ecu("#1f4a6b"),[[-1.3,1.3],[1.2,1.2],[0,1.35]].map(([x,z],i)=>{const f=futaille(.72,1.7);f.position.set(x,i===2?2.55:.86,z);return f})),
  2:()=>fenetreM(),12:()=>etagereB("b1"),11:()=>{const e=grp(etagereB("b2"));return e},10:()=>{const e=grp(mb(5.4,.3,2,0,.5,1.3),mb(5.4,.3,2,0,3.1,1.3));for(const y of[1.55,4.15])for(const x of[-1.65,0,1.65]){const f=futaille(.84,2,{couche:1});f.position.set(x,y,1.35);e.add(f,m(cyl(.05,.05,.3,8),OR(),x,y-.45,2.45,{r:[PI/2,0,0]}))}return e},
  3:()=>banniere("#6e1a1a",0),4:()=>fenetreM(),5:()=>banniere("#1d4030",1),6:()=>grp(etagereB("b3"),mb(4.4,.2,1.2,0,2.3,.9),mb(.2,2.2,1,-2,1.1,.9),mb(.2,2.2,1,2,1.1,.9)),
  7:()=>{const e=grp(bx(1,6.4,.9,PIERRE(),-2,3.2,.4,{e:3}),bx(1,6.4,.9,PIERRE(),2,3.2,.4,{e:3}),bx(5,1,.9,PIERRE(),0,6.7,.4,{e:3}));for(let i=0;i<5;i++)e.add(mb(.6,6,.2,-1.2+i*.6,3,.4));for(const y of[1.3,4.6])e.add(m(box(2.9,.2,.06),FER(),0,y,.53));e.add(m(new T.TorusGeometry(.22,.04,8,20),FER(),.9,3,.62));return e},8:()=>banniere("#6e1a1a",1),9:()=>fenetreM()};
 for(let k=0;k<NB;k++){const a=-PI/2+k*2*PI/NB,e=grp(pan(k),deco[k]?.());e.position.set(Math.cos(a)*AP,0,Math.sin(a)*AP);e.rotation.y=-a-PI/2;g.add(e)}
 const disque=(R2,M,y,rx,e)=>{const c=new T.CircleGeometry(R2,40),u=c.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*R2*2/e,u.getY(i)*R2*2/e);return m(c,M,0,y,0,{r:[rx,0,0]})};
 g.add(disque(17.4,DALLE(),0,-PI/2,5.5),disque(17.4,MEUBLE(),HT-.05,PI/2,6));for(const z of[-11,-5.5,0,5.5,11])g.add(po(2*Math.sqrt(16.6**2-z*z),.6,.6,0,HT-.45,z));g.add(po(.8,.8,32,0,HT-.9,-0));
 // comptoir et aubergiste, à gauche du maître du jeu
 const bar=grp(mb(7,.22,1.3,0,3,0),mb(6.7,2.9,.9,0,1.45,-.1),[-2.9,-1.45,0,1.45,2.9].map(x=>po(.22,2.9,.12,x,1.45,.42)),chope(-2.2,3.11,.1),chope(-1.7,3.11,-.2),chope(1.9,3.11,.15),bouteille("#2f5a34",.9,3.11,-.1),bouteille("#6b2418",1.2,3.11,.1),bougie(0,3.11,.2,.35,.07),bougie(2.7,3.11,0,.25,.07),tabouret(-1.8,1.4),tabouret(.2,1.5),tabouret(2,1.35));
 const aub=perso({couleur:"#b59a6a",tete:"lunettes",peau:0});aub.position.set(.9,.95,-1.75);bar.add(aub);const ab=-PI/2-1.5*2*PI/NB;bar.position.set(Math.cos(ab)*11.9,0,Math.sin(ab)*11.9);bar.rotation.y=-ab-PI/2;g.add(bar);const lb=lueurS("#ff9a3c",5,.28);lb.position.set(bar.position.x,4.6,bar.position.z);g.add(lb);
 g.add(clients(8.7,-7.2,.3,[[.4,"#3f5a35","capuche",0],[2.4,"#6b4a86","chapeau",1],[4.6,"#8a3a24","cheveux",0]]),clients(9.6,6.8,1.2,[[1,"#2f5a7a","casque",1],[3.6,"#7a6a3a","capuche",0]]),clients(-9.8,7,2,[[.2,"#7a2f3a","couronne",0],[2.6,"#46603a","cheveux",2]]));
 // jambons, ail et herbes pendus aux poutres, sacs et caisses
 for(let i=0;i<13;i++){const x=-13+i*2.15,z=i%2?-5.5:-11,y=HT-.8;if(Math.hypot(x,z)>15)continue;const h=.5+r()*.6;g.add(...[m(cyl(.015,.015,h,5),"#2b1a0e",x,y-h/2,z),i%3===0?m(caps(.22,.45),lisse("#8a3d28",{roughness:.6}),x,y-h-.4,z,{s:[1,1,.8]}):i%3===1?m(cone(.28,.9,9),lisse("#5a6b35"),x,y-h-.4,z,{r:[PI,0,0]}):[0,1,2,3].map(q=>m(sph(.1,8,6),lisse("#e8dcc4"),x+(q%2-.5)*.14,y-h-.1-q*.15,z))].flat())}
 for(const[x,z,s]of[[5.4,-14,.8],[6.4,-13.4,.65],[-5.3,-13.9,.75]])g.add(m(sph(s,14,10),TISSU("#9a8258"),x,s*.7,z,{s:[1,.95,1]}),m(cyl(.12,.25,.35,10),TISSU("#9a8258"),x,s*1.65,z));
 // chat endormi devant le feu
 const roux=lisse("#b5652a",{roughness:.95});g.add(m(sph(.5,18,12),roux,2.6,.3,-11.2,{s:[1.35,.62,1]}),m(sph(.25,14,10),roux,3.2,.36,-10.75),m(cone(.08,.16,6),roux,3.1,.6,-10.72),m(cone(.08,.16,6),roux,3.32,.58,-10.82),m(new T.TorusGeometry(.45,.08,8,18,3.6),roux,2.55,.14,-10.95,{r:[PI/2,0,.4]}));
 const f=fondre(g);g.traverse(o=>o.geometry?.dispose());
 // poussière dorée et braises
 const pt=(n,c,t,F)=>{const p=[];for(let i=0;i<n;i++)p.push(...F());const G=new T.BufferGeometry;G.setAttribute("position",new T.Float32BufferAttribute(p,3));const e=new T.Points(G,new T.PointsMaterial({color:c,size:t,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false}));e.userData.propre=true;return e};
 const pou=pt(130,"#ffc98a",.035,()=>[(r()-.5)*20,1+r()*8,(r()-.5)*20]),bra=pt(26,"#ff8a30",.07,()=>[(r()-.5)*3,r()*5,-14.2+r()*1.4]);pou.userData.derive=1;bra.userData.braise=1;f.add(pou,bra);return f}
const SALLES={
 taverne:{fond:"#0d0704",brume:.013,ciel:"#a88468",terre:"#1c0e07",lampe:"#ffb062",amb:1.15,medieval:1,f:()=>taverne()},
 vaisseau:{fond:"#04070d",brume:.008,ciel:"#a9d8ff",terre:"#142030",lampe:"#d6efff",f:()=>[sol(dalles("#2b3743","#33414e",8,"#0b1016"),5,{m:{metalness:.5,roughness:.5}}),etoiles(700),mur("#5b7084",2.6,{metalness:.4}),tour(14,()=>grp(m(box(.9,9,.8),"#4b5c6c",0,4.5,0),m(box(.12,7,.1),lum("#53d6ff",2.2),0,4.5,.42,{ombre:false})),PI/14),tour(14,()=>grp(m(box(7.6,.9,.8),"#4b5c6c",0,8.6,0),m(box(7.4,.1,.1),lum("#53d6ff",2),0,2.65,.2,{ombre:false}))),
  tour(5,i=>grp(m(box(4,1.6,1.2),"#5a6b7a",0,.8,0),m(box(3.6,1.1,.1),lum(["#ff7a45","#45e0a8","#53d6ff","#ffd24a","#53d6ff"][i],1.2),0,1.9,.3,{r:[-.5,0,0],ombre:false})),.45),(()=>{const p=m(sph(9,32,24),propre({color:"#c8774a",emissive:"#5a2413",emissiveIntensity:.5,fog:false}),-26,14,-34,{ombre:false});p.userData.propre=true;return p})()]},
 manoir:{fond:"#0b0810",brume:.02,ciel:"#8f9ccf",terre:"#1a0d12",lampe:"#ffb989",f:()=>[sol(dalles("#1b1a20","#c9c2b4",8),5),mur("#7c2a3c"),tour(14,()=>m(box(.5,9,.4),"#22120f",0,4.5,0),PI/14),tour(14,()=>m(box(7.6,1.9,.3),"#2c1814",0,.95,0)),tour(7,i=>i%2?fenetre("#93a9e6",1.3):i===2?etagere(["#5a1f25","#2f2a3d","#594a2d","#24382f"],"m"):grp(m(box(2.2,3,.15),"#9b7a35",0,4.6,.1),m(box(1.8,2.6,.1),"#14100f",0,4.6,.16),m(sph(.42),"#b9a78c",0,4.9,.15,{s:[1,1.25,.3],ombre:false}),m(cone(.8,1.3,8),"#2a2430",0,3.9,.15,{s:[1,1,.25],ombre:false})),.3),tour(4,()=>{const g=grp(m(cyl(.06,.4,3.6,6),"#8a6b2d",0,1.8,1.5));for(const x of[-.5,0,.5])g.add(m(cyl(.07,.07,.5,6),"#efe6d2",x,3.8,1.5),flamme(x,4.02,1.5,.5));return g},.75)]},
 navire:{fond:"#17455c",brume:.011,ciel:"#cfeaff",terre:"#4a3a24",lampe:"#ffe2b0",jour:1,f:()=>[sol(planches("#8a6238","#a97c4a",10),5),(()=>{const e=m(new T.CircleGeometry(90,48),propre({color:"#1c6d86",roughness:.35,metalness:.2}),0,-2.4,0,{r:[-PI/2,0,0],ombre:false});e.userData.propre=true;return e})(),tour(28,()=>grp(m(cyl(.12,.16,1.6,7),"#5b3a1e",0,.8,0))),tour(28,()=>m(box(3.9,.25,.5),"#5b3a1e",0,1.7,0)),tour(4,i=>i%2?grp(tonneau(-.8,1),tonneau(.7,1.1),m(box(1.3,1.1,1.2),"#8c6335",2.3,.55,1.2)):grp(m(cyl(.45,.6,20,10),"#5b3a1e",0,10,1.8),m(cyl(.16,.16,13,8),"#5b3a1e",0,12,1.8,{r:[0,0,PI/2]}),m(new T.CylinderGeometry(8,8,7,14,1,true,-.75,1.5),mat("#efe3c8",{side:T.DoubleSide}),0,8.2,-5.4)),.4),tour(6,i=>i%3?null:grp(m(cyl(.35,.42,2.2,10),"#2b2d30",0,1.1,.9,{r:[-1.4,0,0]}),m(box(1,.7,1.6),"#5b3a1e",0,.4,1.2)),1.1),m(sph(3.4,20,16),lum("#fff0c0",2),30,16,-38,{ombre:false})]},
 ruine:{fond:"#a5643a",brume:.017,ciel:"#ffd0a0",terre:"#5a3820",lampe:"#ffd9a8",jour:1,f:()=>{const r=alea("ruine");return[sol(dalles("#8d7355","#947a5b",6,"#6d5740"),4,{plus:30}),tour(12,i=>{const h=1.5+r()*7;return grp(m(box(3+r()*3,h,.9),i%2?"#6d6660":"#7d7469",0,h/2,0,{r:[0,r()*.4,(r()-.5)*.12]}),i%3?null:m(cyl(.06,.06,3,5),"#5a2d1a",.6,h+1,0,{r:[0,0,.3]}))}),Array.from({length:26},()=>{const a=r()*PI*2,d=9+r()*7;return m(boule(.25+r()*.6,0),"#7a6a58",Math.cos(a)*d,.15,Math.sin(a)*d,{r:[r()*3,r()*3,0]})}),tour(3,()=>grp(m(cyl(.6,.6,1.6,10),"#7a3b22",0,.8,3),flamme(0,1.5,3,2)),.5),tour(2,()=>grp(m(box(4.2,1,1.9),"#7b4a34",0,.95,4),m(box(2.2,.8,1.7),"#5b3a2c",-.2,1.8,4),m(cyl(.45,.45,.3,10),"#1b1b1c",-1.3,.45,5,{r:[PI/2,0,0]}),m(cyl(.45,.45,.3,10),"#1b1b1c",1.3,.45,5,{r:[PI/2,0,.5]})),1.7)]}},
 bureau:{fond:"#0e1512",brume:.014,ciel:"#cfe0d4",terre:"#24180f",lampe:"#ffe0a6",f:()=>[sol(planches("#5a3b22","#744d2d",12),6),mur("#4f8069"),tour(14,()=>m(box(7.6,2.6,.3),"#4a2f1b",0,1.3,0)),tour(14,()=>m(box(.35,9,.35),"#4a2f1b",0,4.5,0),PI/14),tour(7,i=>[etagere(["#7f2e2a","#2f4a66","#b98a3b","#3e5a3a"],"x"),fenetre("#f0a24e",.9),grp(m(box(4.6,3.2,.15),"#a87545",0,4.6,.05),...[[-1.5,5.3],[.1,5.5],[1.5,4.9],[-.9,4],[.9,3.8]].map(([x,y])=>m(box(.75,.9,.05),"#f1ead9",x,y,.16,{ombre:false})),...[[-.7,5.4,.1],[.8,5.2,-.4],[0,3.9,.1],[-1.2,4.6,1]].map(([x,y,a])=>m(box(1.5,.04,.03),lum("#d8401f",.6),x,y,.2,{r:[0,0,a],ombre:false}))),etagere(["#4a4038","#8a6b45","#31454a"],"y"),fenetre("#f0a24e",.9),grp(m(box(2,4.4,1.2),"#55605c",0,2.2,0),...[.8,1.9,3,4].map(y=>m(box(1.8,.9,.1),"#6b7773",0,y,.6))),grp(m(cyl(.05,.05,5,6),"#2b2d30",0,2.5,1),m(cone(.8,.8,12),"#d8b45a",0,5.1,1))][i],.2)]},
 temple:{fond:"#6fb1cf",brume:.009,ciel:"#eaf6ff",terre:"#b39b74",lampe:"#fff0d0",jour:1,f:()=>[sol(dalles("#e3dccb","#d4cab3",8,"#a99c82"),4),(()=>{const e=m(new T.CircleGeometry(90,40),"#7f9a5a",0,-1.2,0,{r:[-PI/2,0,0],ombre:false});return e})(),tour(12,()=>pilier(8,.75,"#efe9dc",12)),tour(12,()=>m(box(9.2,1,1.5),"#efe9dc",0,8.7,0),PI/12),tour(4,()=>grp(m(cyl(.8,.4,.9,10),"#b98a2f",0,1.9,2.6),m(cyl(.2,.5,1.5,8),"#b98a2f",0,.75,2.6),flamme(0,2.2,2.6,2)),.8),[[-40,9,-30],[34,13,-40],[-10,11,48],[44,8,20]].map(([x,h,z])=>m(cone(h*1.5,h,6),"#8fa9b0",x,h/2-1.2,z,{ombre:false}))]}};
const salleDe=u=>{const s=String(u||"").toLowerCase();for(const[k,r]of[["navire",/pirat|navire|corsair|marin|oc[ée]an/],["vaisseau",/science|sci-?fi|\bsf\b|spatia|espace|cyber|vaisseau|futur|galax|robot/],["ruine",/post-?apo|apocal|zombie|ruine|d[ée]sert|western|far west/],["manoir",/horreur|vampire|gothi|hant|lovecraft|cthulhu|[ée]pouvante/],["bureau",/enqu[êe]te|polic|d[ée]tective|noir|espion|moderne|contemporain/],["temple",/mytho|antiqu|gr[èe]c|rom(e|ain)|[ée]gypt|olymp|viking/]])if(r.test(s))return k;return"taverne"};

/* ---------- Maquette du lieu ---------- */
const DECORS=["village","ville","foret","montagne","grotte","donjon","interieur","mer","port","desert","ruines","neige","marais","espace","camp"];
const LUMIERES={jour:["#fff3d6",1],crepuscule:["#ff9a5c",.85],nuit:["#7f9bea",.75],orage:["#9fb4c9",.6],feu:["#ff7a35",1],etrange:["#7dffb0",.8]};
function maquette(decor,graine){
 const r=alea(graine+decor),g=new T.Group,D=1.62;
 const SOL={village:"#7f9a4f",ville:"#8b8880",foret:"#567a3c",montagne:"#7c7a70",grotte:"#4a4650",donjon:"#5f5c62",interieur:"#8a5d36",mer:"#1f7f98",port:"#1f7f98",desert:"#dcb26a",ruines:"#94905f",neige:"#e9f0f4",marais:"#55663c",espace:"#141a2b",camp:"#6e8a48"}[decor];
 g.add(m(cyl(D+.12,D+.2,.16,36),"#3b2314",0,.08,0),m(cyl(D,D,.14,36),SOL,0,.16,0));
 const pris=[],pose=(f,n,dmin=.28,rmin=.5,rmax=D-.2)=>{for(let i=0,k=0;i<n&&k<n*25;k++){const a=r()*PI*2,d=rmin+Math.sqrt(r())*(rmax-rmin),x=Math.cos(a)*d,z=Math.sin(a)*d;if(pris.some(p=>(p[0]-x)**2+(p[1]-z)**2<dmin*dmin))continue;pris.push([x,z]);const o=f(i);o.position.set(x,.23,z);o.rotation.y=r()*PI*2;g.add(o);i++}};
 const arbre=(c="#3c6b34",n=0)=>()=>{const h=.4+r()*.35;return grp(m(cyl(.03,.045,.2,5),"#5a3b20",0,.1,0),m(cone(.19,h,7),c,0,.16+h/2,0),m(cone(.13,h*.7,7),n?"#fff":c,0,.3+h*.6,0))};
 const maison=(t="#a3432c",w="#e8d9b8")=>()=>{const h=.22+r()*.12;return grp(m(box(.34,h,.28),w,0,h/2,0),m(cyl(.001,.27,.22,4),t,0,h+.11,0,{r:[0,PI/4,0]}),m(box(.06,.07,.01),lum("#ffcf66",1.6),.08,h*.55,.145,{ombre:false}))};
 const roche=(c="#7b7870",a=.1,b=.16)=>()=>m(boule(a+r()*b,0),c);
 const muret=(c="#7b7870")=>()=>m(box(.45,.2+r()*.35,.1),c,0,.1,0);
 const P={
  village(){pose(maison(),7,.42);pose(arbre(),9,.24)},
  ville(){pose(()=>{const h=.35+r()*.95;return grp(m(box(.28,h,.28),["#a79f92","#8c8f96","#b98d6a"][r()*3|0],0,h/2,0),m(box(.03,h*.6,.29),lum("#ffcf66",1.2),.07,h/2,0,{ombre:false}))},17,.33,.42)},
  foret(){pose(arbre(),24,.22);pose(arbre("#5b8f3e"),8,.2);pose(roche(),4)},
  montagne(){[[-.55,-.45,1.5],[.5,-.7,1.1],[-.95,.3,.8]].forEach(([x,z,h])=>g.add(m(cone(h*.48,h,6),"#7d7972",x,.2+h/2,z),m(cone(h*.2,h*.4,6),"#f3f6f8",x,.21+h*.81,z)));pris.push([-.55,-.45],[.5,-.7],[-.95,.3]);pose(arbre(),10,.3);pose(roche(),6)},
  grotte(){pose(()=>{const h=.3+r()*.7;return m(cone(.13,h,6),"#6a6472",0,h/2,0)},13,.24,.6);pose(()=>m(new T.OctahedronGeometry(.13),lum(["#6fe0e8","#b388ff"][r()*2|0],1.6),0,.1,0,{s:[.6,1.5,.6]}),7,.24);g.add(m(new T.SphereGeometry(D,14,8,PI*1.08,PI*.84,.35,PI*.5),mat("#4a4650",{side:T.DoubleSide}),0,.2,0))},
  donjon(){for(let i=0;i<14;i++){if(i===3||i===4)continue;const a=i/14*PI*2;g.add(m(box(.66,.55+(i%2)*.12,.13),"#77737b",Math.cos(a)*1.42,.5,Math.sin(a)*1.42,{r:[0,-a+PI/2,0]}))}pose(()=>pilier(.6,.07,"#8b8790",8),5,.6,.7,1.15);for(const x of[-.4,.4])g.add(flamme(x,.25,-1,.5));g.add(m(box(.5,.22,.3),"#4a474e",0,.34,-1.02))},
  interieur(){for(let i=0;i<9;i++){const a=PI+i/8*PI;g.add(m(box(.6,.8,.09),"#d9c39c",Math.cos(a)*1.45,.6,Math.sin(a)*1.45,{r:[0,-a+PI/2,0]}))}pose(()=>grp(m(cyl(.18,.18,.04,12),"#6b4224",0,.2,0),m(cyl(.03,.05,.2,6),"#6b4224",0,.1,0)),4,.5,.4,1);pose(()=>m(box(.14,.14,.14),"#a06a3a",0,.07,0),7,.26,.4,1.2)},
  mer(){g.add(bateau(1));pris.push([0,0],[.3,0],[-.3,0]);pose(()=>m(boule(.1+r()*.1,0),"#e5d3a0",0,-.02,0,{s:[1.6,.5,1.6]}),4,.4,.8);pose(()=>m(new T.TorusGeometry(.1,.02,4,8,PI),"#d9f2f5",0,0,0,{ombre:false}),12,.25,.6)},
  port(){g.add(m(new T.CylinderGeometry(D-.01,D-.01,.2,24,1,false,PI/2,PI),"#b8a27a",0,.17,0),m(box(.2,.06,1),"#6b4224",.45,.3,.1,{r:[0,PI/2,0]}));const b=bateau(.6);b.position.set(.85,.2,.55);g.add(b);for(let i=0;i<7;i++){const h=maison(["#a3432c","#3f6f86"][i%2])();const a=PI*.62+i*.24*PI/1.9;h.position.set(Math.cos(a)*(1+(i%2)*.32),.27,Math.sin(a)*(1+(i%2)*.32));h.rotation.y=-a;g.add(h)}},
  desert(){pose(()=>m(sph(.35,10,6),"#e6c07a",0,-.08,0,{s:[1.4,.5,1]}),7,.4);pose(()=>grp(m(cyl(.05,.05,.45,6),"#4f8a4a",0,.22,0),m(cyl(.03,.03,.18,5),"#4f8a4a",.1,.25,0,{r:[0,0,1.1]}),m(cyl(.03,.03,.16,5),"#4f8a4a",.17,.35,0)),6,.3);g.add(m(cone(.5,.6,4),"#cf9f55",-.7,.5,-.7))},
  ruines(){pose(()=>{const h=.25+r()*.6;return m(cyl(.08,.09,h,8),"#cfc6b0",0,h/2,0,{r:[0,0,r()*.15]})},9,.3);pose(muret("#a79d86"),6,.35);pose(arbre("#5b8f3e"),4,.25)},
  neige(){pose(arbre("#4e7a68",1),18,.24);pose(roche("#cfdbe2"),6);pose(maison("#f6fafc","#8a5d3a"),2,.45)},
  marais(){pose(()=>m(cyl(.24,.24,.02,12),mat("#2f4f4a",{roughness:.2}),0,-.0,0,{ombre:false}),7,.42);pose(()=>grp(m(cyl(.025,.06,.6,5),"#3f3327",0,.3,0),m(cyl(.015,.03,.3,4),"#3f3327",.09,.5,0,{r:[0,0,-.9]}),m(cyl(.015,.03,.25,4),"#3f3327",-.08,.42,0,{r:[0,0,.9]})),11,.26);pose(()=>m(sph(.035,8,6),lum("#b6ff7a",3),0,.35,0,{ombre:false}),6,.3)},
  espace(){pose(()=>m(boule(.08+r()*.14,0),"#76707c",0,.25+r()*.5,0),14,.28,.55);const p=m(sph(.42,20,16),"#c8774a",-.6,.85,-.6);g.add(p,m(new T.TorusGeometry(.62,.05,4,32),"#e8cda0",-.6,.85,-.6,{r:[1.2,.3,0],s:[1,1,.3]}),grp(m(cone(.12,.5,8),"#dfe6ea",.55,.6,-.3,{r:[0,0,-1.2]}),m(box(.08,.03,.5),"#d8401f",.45,.56,-.3),m(sph(.06,8,6),lum("#53d6ff",3),.3,.5,-.3)))},
  camp(){g.add(flamme(0,.22,-.55,.6));pris.push([0,-.55]);pose(()=>m(cone(.26,.36,4),["#c98d4a","#7a8f5a","#a3553c"][r()*3|0],0,.18,0),4,.5,.6,1.2);pose(arbre(),14,.24,.9)}};
 function bateau(s){const b=grp(m(cyl(.24,.13,.24,8),"#6b4224",0,.14,0,{s:[1,1,2.3]}),m(cyl(.02,.025,.95,6),"#4f2c15",0,.65,0),m(box(.62,.46,.02),"#f3ead6",0,.8,.04),m(box(.2,.12,.01),"#d8401f",.1,1.14,0));b.position.y=.2;b.scale.setScalar(s);return b}
 P[decor]();return g}

/* ---------- Dé à 20 faces ---------- */
function creerDe(r){
 const g=new T.IcosahedronGeometry(r,0),p=g.attributes.position,uv=[],faces=[];
 for(let f=0;f<20;f++){const v=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,f*3+k)),c=v[0].clone().add(v[1]).add(v[2]).divideScalar(3),x=f%5,y=f/5|0;
  for(const[a,b]of[[.5,.93],[.09,.22],[.91,.22]])uv.push((x+a)/5,1-(y+1-b)/4);
  faces.push({n:c.clone().normalize(),haut:v[0].clone().sub(c).normalize()})}
 g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
 const map=toile(640,512,x=>{x.fillStyle="#d8401f";x.fillRect(0,0,640,512);x.textAlign="center";x.textBaseline="middle";for(let f=0;f<20;f++){const n=f+1,cx=(f%5+.5)*128,cy=((f/5|0)+1-.4)*128;x.strokeStyle="#ffd9a0";x.lineWidth=5;x.beginPath();[[.5,.93],[.09,.22],[.91,.22]].forEach(([a,b],i)=>x[i?"lineTo":"moveTo"]((f%5+a)*128,((f/5|0)+1-b)*128));x.closePath();x.stroke();x.fillStyle="#fff";x.font="bold 46px Georgia,serif";x.fillText(n,cx,cy);if(n===6||n===9)x.fillRect(cx-11,cy+20,22,4)}});
 const e=m(g,propre({map,roughness:.3,flatShading:true}));e.userData.propre=true;e.userData.faces=faces;
 // une plaque dorée marque la face du résultat une fois le dé arrêté
 const or=new T.Mesh(new T.BufferGeometry,new T.MeshBasicMaterial({color:"#fff",toneMapped:false}));or.visible=false;e.add(or);
 e.userData.marquer=k=>{or.visible=k!=null;if(k==null)return;const a=[];for(let i=0;i<3;i++){const v=new T.Vector3().fromBufferAttribute(p,(k-1)*3+i).multiplyScalar(1.012);a.push(v.x,v.y,v.z)}or.geometry.dispose();or.geometry=new T.BufferGeometry;or.geometry.setAttribute("position",new T.Float32BufferAttribute(a,3));or.geometry.setAttribute("uv",new T.Float32BufferAttribute([.5,.93,.09,.22,.91,.22],2));or.material.map?.dispose();or.material.map=toile(128,128,x=>{x.fillStyle="#ffc93c";x.fillRect(0,0,128,128);x.fillStyle="#3a1206";x.font="bold 54px Georgia,serif";x.textAlign="center";x.textBaseline="middle";x.fillText(k,64,74);if(k===6||k===9)x.fillRect(52,99,24,4)});or.material.needsUpdate=true};
 return e}

/* ---------- La scène ---------- */
window.creerScene3D=(hote,onImage)=>{
 const ren=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
 ren.shadowMap.enabled=true;ren.shadowMap.autoUpdate=false;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;
 hote.prepend(ren.domElement);ren.domElement.setAttribute("aria-hidden","true");
 const sc=new T.Scene,cam=new T.PerspectiveCamera(56,1,.1,160),hemi=new T.HemisphereLight("#fff","#333",1),lampe=new T.SpotLight("#fff",420,30,.78,.55,2),appoint=new T.DirectionalLight("#fff",.7),feu=new T.PointLight("#ff8a3a",70,24,2),lueur=new T.PointLight("#fff",9,5,2);
 lampe.position.set(0,11.5,0);lampe.target.position.set(0,0,0);lampe.castShadow=true;lampe.shadow.mapSize.set(1024,1024);lampe.shadow.bias=-.0006;lampe.shadow.normalBias=.03;appoint.position.set(6,9,8);feu.position.set(12,3,3);lueur.position.set(0,H+2.2,0);
 sc.add(hemi,lampe,lampe.target,appoint,feu,lueur);
 const bois=CHENE();
 const table=grp((()=>{const g=new T.CylinderGeometry(3.05,2.98,.24,56),u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<u.count;i++)if(Math.abs(g.attributes.normal.getY(i))>.5)u.setXY(i,p.getX(i)/4.4+.5,p.getZ(i)/4.4+.5);return m(g,[MEUBLE(),bois,MEUBLE()],0,H-.12,0)})(),m(new T.TorusGeometry(3.06,.07,8,64),FER(),0,H-.04,0,{r:[PI/2,0,0],s:[1,1,1.6]}),Array.from({length:24},(_,i)=>m(sph(.035,8,6),OR(),Math.cos(i*PI/12)*3.13,H-.05,Math.sin(i*PI/12)*3.13,{ombre:false})),m(tourne([[.62,.25],[.42,.5],[.34,1],[.5,1.4],[.36,1.8],[.8,2.15]],24),MEUBLE()),m(cyl(1.3,1.55,.24,24),MEUBLE(),0,.12,0));
 const tapis=m(new T.CircleGeometry(6.6,56),new T.MeshStandardMaterial({roughness:1,map:toile(1024,1024,(x,w)=>{const c=w/2,r=alea("tapis");x.fillStyle="#5c1814";x.fillRect(0,0,w,w);const an=(a,b,q)=>{x.fillStyle=q;x.beginPath();x.arc(c,c,a*c,0,7);x.arc(c,c,b*c,0,7,true);x.fill()};an(.97,.93,"#c08a3a");an(.9,.74,"#1f2f45");an(.73,.71,"#c08a3a");an(.42,.4,"#c08a3a");for(let i=0;i<28;i++){x.save();x.translate(c,c);x.rotate(i*PI/14);x.fillStyle=i%2?"#c08a3a":"#a3432c";x.beginPath();x.moveTo(c*.88,0);x.lineTo(c*.82,18);x.lineTo(c*.76,0);x.lineTo(c*.82,-18);x.fill();if(i%2){x.strokeStyle="#b5803a";x.lineWidth=4;x.beginPath();x.ellipse(c*.57,0,c*.11,c*.035,0,0,7);x.stroke()}x.restore()}for(let i=0;i<26000;i++){x.globalAlpha=.1+r()*.12;x.fillStyle=r()<.5?"#000":"#fff";x.fillRect(r()*w,r()*w,1,4)}})}),0,.02,0,{r:[-PI/2,0,0],ombre:false}),lisere=new T.Group;
 const lanterne=grp(m(cone(.95,.6,10),"#3a2a1c",0,8.6,0,{ombre:false}),m(sph(.32,12,10),lum("#ffe0a0",3),0,8.25,0,{ombre:false}),m(cyl(.03,.03,6,5),"#2a1c12",0,11.8,0,{ombre:false}));
 // roue de chariot suspendue, et ce qui traîne sur la table
 const lustre=fondre(grp(m(new T.TorusGeometry(1.7,.11,8,40),MEUBLE(),0,7.9,0,{r:[PI/2,0,0]}),m(new T.TorusGeometry(1.7,.05,6,40),FER(),0,7.78,0,{r:[PI/2,0,0]}),m(cyl(.25,.25,.3,14),MEUBLE(),0,7.9,0),[0,1,2,3].map(i=>mb(3.3,.12,.14,0,7.9,0,{r:[0,i*PI/4,0]})),Array.from({length:8},(_,i)=>{const a=i*PI/4+.39;return[m(cyl(.13,.07,.08,12),FER(),Math.cos(a)*1.7,8.04,Math.sin(a)*1.7),bougie(Math.cos(a)*1.7,8.08,Math.sin(a)*1.7,.3,.06)]}),[0,1,2,3].map(i=>{const a=i*PI/2;return m(cyl(.02,.02,2.9,5),FER(),Math.cos(a)*.85,9.25,Math.sin(a)*.85,{r:[Math.sin(a)*-.62,0,Math.cos(a)*.62]})})));
 const nappe=grp(bougie(-2.0,H,-1.35,.42,.075),bougie(-2.2,H,-1.12,.24,.07),bougie(2.05,H,-1.3,.36,.075),m(cyl(.3,.24,.04,20),ETAIN(),-2.08,H+.02,-1.25),m(cyl(.2,.17,.04,18),ETAIN(),2.05,H+.02,-1.3),m(cyl(.34,.28,.05,22),ETAIN(),1.9,H+.03,1.35),m(sph(.2,16,10),lisse("#b9803f",{roughness:.95}),1.85,H+.14,1.35,{s:[1.35,.7,.95]}),m(cyl(.14,.14,.13,3),lisse("#e0b34a"),2.12,H+.12,1.42),[[0,0],[.1,.05],[-.04,.11],[.06,-.09]].map(([x,z],i)=>m(cyl(.055,.055,.018,14),OR(),-1.95+x,H+.012+i*.004,1.4+z)),m(cyl(.05,.05,.7,12),lisse("#e3d3a6"),-1.5,H+.05,1.85,{r:[PI/2,0,.7]}));const objetsT=(nappe.userData.ombre=1,fondre(nappe));
 const LT=new T.PointLight("#ff9a4a",0,9,1.8);LT.position.set(0,H+1.1,-1.9);const LB=new T.PointLight("#ff9340",0,13,1.8);LB.position.set(-8,5,-9.4);
 const mj=maitre(),cMJ=fondre(Object.assign(chaise(),{userData:{ombre:1}}));for(const x of[mj,cMJ]){x.position.set(0,0,-SIEGE);sc.add(x)}cMJ.scale.set(1.15,1.3,1.1);
 const ecran=grp(mb(1.5,.75,.07,0,H+.38,0),mb(.9,.75,.07,-1.14,H+.38,-.22,{r:[0,.55,0]}),mb(.9,.75,.07,1.14,H+.38,-.22,{r:[0,-.55,0]}),m(new T.TorusGeometry(.2,.03,8,24),OR(),0,H+.4,.05),m(cone(.12,.24,3),OR(),0,H+.41,.05,{s:[1,1,.2]}),m(box(1.52,.06,.1),OR(),0,H+.76,0),m(box(.9,.06,.1),OR(),-1.14,H+.76,-.22,{r:[0,.55,0]}),m(box(.9,.06,.1),OR(),1.14,H+.76,-.22,{r:[0,-.55,0]}));ecran.position.z=-2.25;
 sc.add(table,tapis,lanterne,ecran,lustre,objetsT,LT,LB);
 let etat={nb:0,joueurs:[]},salle=null,nomSalle="",maq=null,cleMaq="",places=[],pions=new T.Group,des=null,lance=null,dernier=null,couleurL=new T.Color,forceL=1,orage=false;
 sc.add(pions);
 let feux=[],feuB=70,med=false,envMed=null,image3=0;
 // reflets chauds sur le métal et le bois ciré, calculés une seule fois
 const ambiance=()=>{if(envMed)return envMed;const s=new T.Scene,pm=new T.PMREMGenerator(ren);s.background=new T.Color("#0a0503");const p=(c,x,y,z,t)=>{const e=new T.Mesh(sph(t,10,8),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(4)}));e.position.set(x,y,z);s.add(e)};p("#ff7a2c",0,-1,-9,2.4);p("#ffb062",0,8,0,1.5);p("#5f7fc0",9,3,3,1.2);p("#ff9340",-8,2,-5,1.2);p("#3a2212",0,0,10,4);envMed=pm.fromScene(s,.05).texture;pm.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});return envMed};
 const angle=(i,nb)=>nb===1?PI/2:PI*(1-i/(nb-1));
 const V3=(x,y,z)=>new T.Vector3(x,y,z),vis={az:PI/2,el:.62,d:10.5},cur={...vis},cible=new T.Vector3(0,2.5,0),but=cible.clone();let libre=false,mode="1";
 // mode : "1" depuis les yeux du personnage, "3" derrière lui, "ens" vue d'ensemble. Sans place, on tourne autour de la table.
 const oeil={y:0,p:.2,cy:0,cp:.2,fov:62,d:3.7,cd:3.7},LARGE=1.85,assis=()=>mode!=="ens"&&etat.moi>=0&&etat.moi<etat.nb;
 const deFace=()=>{const a=angle(etat.moi,etat.nb),x=-Math.cos(a)*SIEGE,z=-1.7-Math.sin(a)*SIEGE;let y=Math.atan2(x,z)+a+PI/2;while(y>PI)y-=2*PI;while(y<-PI)y+=2*PI;oeil.y=y;oeil.p=mode==="3"?.24:.17};
 // Vue par défaut : depuis sa place, tournée vers le maître du jeu ; sinon vue de côté ou d'ensemble
 const centre=V3(0,2.5,0);
 const cadre=()=>{const i=etat.moi,a=cam.aspect,moi=assis(),k=Math.min(1.3,Math.max(1,1.05/a));if(moi)deFace();oeil.fov=a<1.2?72:62;
  if(moi){const g=angle(i,etat.nb),x=Math.cos(g)*SIEGE,z=Math.sin(g)*SIEGE;centre.set(0,2.5,-.6);vis.az=Math.atan2(z+.6,x);vis.d=(Math.hypot(x,z+.6)+1.2)*1.12*Math.min(k,1.12);vis.el=.42}
  else{centre.set(0,2.5,0);vis.az=PI/2;vis.el=mode==="ens"?.8:.42;vis.d=9.2*k}};
 function regler(e){
  const init=!etat.nb&&!etat.cle,avMoi=etat.moi,avNb=etat.nb;
  if(e.salle!==nomSalle){nomSalle=e.salle;const S=SALLES[e.salle]||SALLES.taverne;if(salle){sc.remove(salle);jeter(salle)}salle=grp(S.f());sc.add(salle);sc.background=new T.Color(S.fond);sc.fog=new T.FogExp2(S.fond,S.brume);hemi.color.set(S.ciel);hemi.groundColor.set(S.terre);hemi.intensity=S.amb||(S.jour?2:2.3);appoint.intensity=S.medieval?.22:S.jour?1.5:.9;appoint.color.set(S.medieval?"#8fb0ff":"#fff");feux=[];salle.traverse(o=>{if(o.userData.feu||o.userData.flamme||o.userData.lueur||o.userData.derive||o.userData.braise)feux.push(o)});if(S.medieval)[lustre,objetsT,mj].forEach(x=>x.traverse(o=>{if(o.userData.flamme||o.userData.lueur)feux.push(o)}));const md=!!S.medieval;med=md;lustre.visible=objetsT.visible=md;sc.environment=md?ambiance():null;lampe.position.y=md?10.8:11.5;lampe.angle=md?.62:.78;lampe.penumbra=md?.8:.55;lampe.intensity=md?330:420;feu.color.set(md?"#ff8f45":"#ff8a3a");feu.position.set(...(md?[0,2.8,-12.6]:[12,3,3]));feu.distance=md?34:24;LT.intensity=md?9:0;LB.intensity=md?55:0;ren.toneMappingExposure=md?1.2:1.15;lampe.color.set(S.lampe);lanterne.visible=!S.jour&&!S.medieval;feuB=S.medieval?230:["vaisseau","navire"].includes(e.salle)?0:70;feu.intensity=feuB}
  const k=e.decor?e.decor+"|"+e.lieu:"";
  if(k!==cleMaq){cleMaq=k;if(maq){sc.remove(maq);jeter(maq);maq=null}if(k){maq=maquette(e.decor,e.lieu);maq.position.y=H;maq.scale.y=calme.matches?1:.01;sc.add(maq)}}
  const L=LUMIERES[e.lumiere]||LUMIERES.jour;couleurL.set(L[0]);forceL=L[1];orage=e.lumiere==="orage";
  places.length>e.nb&&places.splice(e.nb).forEach(p=>{sc.remove(p.g);jeter(p.g)});
  for(let i=0;i<e.nb;i++){const j=e.joueurs[i],kj=j?[j.couleur,j.tete,j.peau].join():"",a=angle(i,e.nb);let p=places[i];
   if(!p||p.k!==kj){if(p){sc.remove(p.g);jeter(p.g)}const g=grp(fondre(Object.assign(chaise(),{userData:{ombre:1}})),fondre(Object.assign(grp(chope(-.95,H,1.6)),{userData:{ombre:1}})));p=places[i]={g,k:kj,ph:i*1.7,lev:0};if(j){p.c=perso(j);p.c.position.z=.1;g.add(p.c)}sc.add(g)}
   p.a=a;p.g.position.set(Math.cos(a)*SIEGE,0,Math.sin(a)*SIEGE);p.g.rotation.y=-a-PI/2}
  jeter(pions);pions.clear();if(e.decor)e.joueurs.forEach((j,i)=>{if(!j)return;const a=angle(i,e.nb),o=grp(m(cyl(.13,.16,.05,12),"#22160d",0,.02,0),m(cone(.11,.32,10),j.couleur,0,.2,0),m(sph(.085,10,8),PEAUX[j.peau]||PEAUX[0],0,.4,0));if(j.pv<=0)o.rotation.x=1.4;o.position.set(Math.cos(a)*.34,H+.23,Math.sin(a)*.34);pions.add(o)});
  etat=e;if(init||e.moi!==avMoi||e.nb!==avNb){libre=false;cadre();if(init)Object.assign(cur,vis)}}
 /* Le dé */
 const V=(x,y,z)=>new T.Vector3(x,y,z),Y=V(0,1,0);
 function preparer(n,i){if(!des){des=creerDe(.36);sc.add(des)}
  const a=angle(i,etat.nb),f=des.userData.faces[n-1],fin=V(Math.cos(a)*2.3,H+.36*.7947,Math.sin(a)*2.3),q=new T.Quaternion().setFromUnitVectors(f.n,Y),h=f.haut.clone().applyQuaternion(q);
  q.premultiply(new T.Quaternion().setFromAxisAngle(Y,Math.atan2(h.z,h.x)-Math.atan2(-Math.sin(vis.az),-Math.cos(vis.az))));
  return{a,fin,q}}
 function lancer(n,i,fini){const x=preparer(n,i);dernier={n,i};
  if(calme.matches||document.hidden){des.position.copy(x.fin);des.quaternion.copy(x.q);des.visible=true;des.userData.marquer(n);fini?.();return}
  des.visible=true;des.userData.marquer(null);lance={...x,t:0,fini,axe:V(Math.sin(x.a)+.3,.4,-Math.cos(x.a)).normalize(),dep:V(Math.cos(x.a+.9)*2.75,H+1.7,Math.sin(x.a+.9)*2.75),reb:0}}
 const cacherDe=()=>{if(!lance&&des)des.visible=false};
 /* Caméra à la souris et au doigt */
 const c=ren.domElement,doigts=new Map;let pince=0;c.style.touchAction="pan-y";
 let tire=0,lache=0;const pris=()=>document.pointerLockElement===c;
 // Un clic donne la souris au jeu : la tête suit ses mouvements. Un autre clic, Échap ou une lettre tapée la rend.
 const souris=e=>{if(!pris())return;const lim=x=>Math.max(-120,Math.min(120,x)),x=lim(e.movementX),y=lim(e.movementY),k=.0022*cam.fov/62;if(assis())tourner(-x*k,y*k);else{libre=true;vis.az+=x*.003;vis.el=Math.max(.18,Math.min(1.35,vis.el+y*.002))}};
 const capture=()=>{if(!pris())lache=performance.now();api.capture?.(pris())};
 document.addEventListener("mousemove",souris);document.addEventListener("pointerlockchange",capture);
 c.addEventListener("click",e=>{if(e.pointerType&&e.pointerType!=="mouse"||tire>6||pris()||performance.now()-lache<300)return;try{c.requestPointerLock?.()?.catch?.(()=>{})}catch{}});
 c.addEventListener("pointerdown",e=>{tire=0;if(pris()){document.exitPointerLock();return}doigts.set(e.pointerId,[e.clientX,e.clientY]);try{c.setPointerCapture(e.pointerId)}catch{}});
 c.addEventListener("pointermove",e=>{const d=doigts.get(e.pointerId);if(!d)return;const dx=e.clientX-d[0],dy=e.clientY-d[1];doigts.set(e.pointerId,[e.clientX,e.clientY]);tire+=Math.abs(dx)+Math.abs(dy);
  if(doigts.size===2){const[a,b]=[...doigts.values()],l=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pince)zoom(pince/l);pince=l;return}
  libre=true;if(assis())return tourner(dx*.0052,-dy*.004);
  vis.az+=dx*.006;vis.el=Math.max(.18,Math.min(1.35,vis.el+dy*.004))});
 const leve=e=>{doigts.delete(e.pointerId);pince=0};c.addEventListener("pointerup",leve);c.addEventListener("pointercancel",leve);
 const tourner=(y,p)=>{libre=true;oeil.y=Math.max(-LARGE,Math.min(LARGE,oeil.y+y));oeil.p=Math.max(-.9,Math.min(.95,oeil.p+p))};
 const touches=e=>{const d={ArrowLeft:[.16,0],ArrowRight:[-.16,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];if(!d||!assis()||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.("input,textarea,select,dialog,#cote"))return;e.preventDefault();tourner(...d)};addEventListener("keydown",touches);
 const zoom=k=>{if(assis()){if(mode==="1")oeil.fov=Math.max(28,Math.min(78,oeil.fov*k));else oeil.d=Math.max(2.4,Math.min(7,oeil.d*k));return}vis.d=Math.max(4.5,Math.min(15,vis.d*k))};
 c.addEventListener("wheel",e=>{e.preventDefault();zoom(1+Math.sign(e.deltaY)*.08)},{passive:false});
 let bas=0,finesse=1.5,lent=0,vues=0;const taille=()=>{const w=hote.clientWidth,h=hote.clientHeight;if(!w||!h)return;ren.setPixelRatio(Math.min(devicePixelRatio||1,finesse));ren.setSize(w,h);cam.aspect=w/h;if(bas)cam.setViewOffset(w,h,0,h*bas,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix();if(!libre)cadre()};
 const obs=new ResizeObserver(taille);obs.observe(hote);taille();Object.assign(cur,vis);
 /* Boucle */
 const v=new T.Vector3,q2=new T.Quaternion,pos2=new T.Vector3,mire=new T.Vector3,cam2=new T.Object3D;let kDe=0,direT=0,dit=[9,9];let av=0,tps=0,mort=false;
 const projeter=(x,y,z)=>{v.set(x,y,z).project(cam);return{x:(v.x+1)/2*100,y:(1-v.y)/2*100,ok:v.z<1}};
 const vers=(o,k,val,dt,r=5)=>o[k]+=(val-o[k])*Math.min(1,dt*r);
 function image(t){if(mort)return;requestAnimationFrame(image);const leger=window.JDR_LEGER?.();if(t-av<(leger?30:14))return; // 60 images par seconde au plus : le reste de la carte graphique va à l'IA
  if(!leger&&t-av<400){vues++;if(t-av>38)lent++;if(vues>=90){if(lent>55&&finesse>.7){finesse=finesse>1?1:.7;taille()}vues=lent=0}} // appareil lent : image un peu moins fine
  const dt=Math.min(.05,(t-av)/1000||0);av=t;tps+=dt;const vie=calme.matches?0:1;
  let da=(vis.az-cur.az)%(2*PI);if(da>PI)da-=2*PI;if(da<-PI)da+=2*PI;cur.az+=da*Math.min(1,dt*(calme.matches?99:4));vers(cur,"el",lance?1.05:vis.el,dt,4);vers(cur,"d",lance?4.8:vis.d,dt,3.4);
  const ici=assis();
  if(lance)but.copy(lance.fin).lerp(centre,.12);else if(!ici)but.copy(centre);cible.lerp(but,Math.min(1,dt*4));
  cam.position.set(cible.x+Math.cos(cur.az)*Math.cos(cur.el)*cur.d,cible.y+Math.sin(cur.el)*cur.d,cible.z+Math.sin(cur.az)*Math.cos(cur.el)*cur.d);cam.lookAt(cible);
  kDe=ici?Math.max(0,Math.min(1,kDe+(lance?dt*2.2:-dt*1.8))):0;let moiVu=true;
  if(ici){ // les yeux du personnage, puis un passage en douceur vers le dé quand il roule
   const a=angle(etat.moi,etat.nb),vif=Math.min(1,dt*(calme.matches?99:14));oeil.cy+=(oeil.y-oeil.cy)*vif;oeil.cp+=(oeil.p-oeil.cp)*vif;vers(oeil,"cd",oeil.d,dt,6);
   const g=-a-PI/2+oeil.cy,c=Math.cos(oeil.cp),dx=Math.sin(g)*c,dy=-Math.sin(oeil.cp),dz=Math.cos(g)*c,av3=mode==="3",f=av3?-oeil.cd:.2,h=av3?.62:.08,cote=av3?-.95:0;
   pos2.set(Math.cos(a)*(SIEGE-.2)+dx*f+Math.cos(g)*cote,3.64+h+dy*f,Math.sin(a)*(SIEGE-.2)+dz*f-Math.sin(g)*cote);if(pos2.y<.6)pos2.y=.6;
   mire.set(pos2.x-dx,pos2.y-dy,pos2.z-dz);cam2.position.copy(pos2);cam2.lookAt(mire); // un objet simple regarde vers +z, une caméra vers -z
   const k=kDe*kDe*(3-2*kDe);cam.position.lerpVectors(pos2,cam.position,k);q2.copy(cam.quaternion);cam.quaternion.copy(cam2.quaternion).slerp(q2,k);
   moiVu=av3&&k<.3;
   if(t-direT>150&&(Math.abs(oeil.y-dit[0])+Math.abs(oeil.p-dit[1])>.02||t-direT>4000)){direT=t;dit=[oeil.y,oeil.p];api.regard?.(oeil.y,oeil.p)}
  }
  const fov=ici?oeil.fov+(54-oeil.fov)*kDe:cam.aspect<1.2?64:54;if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*Math.min(1,dt*10);cam.updateProjectionMatrix()}
  places.forEach((p,i)=>{p.g.visible=i!==etat.moi||moiVu||!ici&&Math.hypot(cam.position.x-p.g.position.x,cam.position.z-p.g.position.z)>1.5});
  if(maq&&maq.scale.y<1)maq.scale.y=Math.min(1,maq.scale.y+dt*1.3);
  const M=mj.userData,ec=etat.ecrit;M.corps.rotation.x=Math.sin(tps*.9)*.02*vie+(ec?.07:0);M.tete.rotation.y=vie*Math.sin(tps*(ec?.9:.35))*(ec?.18:.4);M.tete.rotation.x=ec?.28:0;const nm=api.niveau?.(-1)||0;M.bouche.visible=nm>0;M.bouche.scale.y+=(.05+nm*.6-M.bouche.scale.y)*Math.min(1,dt*22);if(nm>0)M.tete.rotation.x=.12+nm*.05;
  M.bras.forEach((b,i)=>{vers(b.rotation,"x",ec?-.45+Math.sin(tps*3+i*2)*.18*vie:0,dt);vers(b.rotation,"z",ec?(i?-.25:.25):0,dt)});M.orbe.material.emissiveIntensity=ec?2.6+Math.sin(tps*5)*1.1*vie:1.1+Math.sin(tps*1.3)*.2*vie;M.orbe.position.y=H+.62+(ec?.35+Math.sin(tps*2)*.08*vie:0);
  places.forEach((p,i)=>{const j=etat.joueurs[i];if(!j||!p.c)return;const u=p.c.userData,ko=j.pv<=0;
   vers(u.corps.rotation,"x",ko?.42:.03+Math.sin(tps*1.1+p.ph)*.018*vie,dt);const rg=ko?null:i===etat.moi&&ici?{y:oeil.y,p:oeil.p}:api.regardDe?.(i),ry=rg?Math.max(-1.15,Math.min(1.15,rg.y)):0;
   vers(u.tete.rotation,"x",ko?.6:rg?Math.max(-.45,Math.min(.6,rg.p)):j.pret?-.05:.16,dt,rg?10:5);vers(u.tete.rotation,"y",ko?0:rg?ry:Math.sin(tps*.4+p.ph*2)*.3*vie,dt,rg?10:2);vers(u.corps.rotation,"y",rg?(rg.y-ry)*.9:0,dt,6);
   const nv=api.niveau?.(i)||0;u.bouche.scale.y+=(.16+nv*.95-u.bouche.scale.y)*Math.min(1,dt*24);u.bouche.scale.x=1-nv*.25;
   vers(u.bras[1].rotation,"x",j.pret&&!ko?-1.5+Math.sin(tps*2+p.ph)*.08*vie:0,dt,4);vers(u.bras[0].rotation,"x",lance&&dernier?.i===i&&lance.t<.35?-1.1:0,dt,9)});
  if(vie){const f=1+Math.sin(tps*11)*.08+Math.sin(tps*17.3)*.07;feu.intensity=feuB*f;if(med){LT.intensity=9*(1+Math.sin(tps*9)*.05+Math.sin(tps*14.1)*.05);LB.intensity=55*(1+Math.sin(tps*7.7)*.05)}
   for(const o of feux){const u=o.userData;if(u.feu)o.scale.y=f+Math.sin(tps*9+o.position.x*5)*.1;else if(u.flamme){const[w,h,k]=u.flamme;o.scale.set(w*(1+Math.sin(tps*13+k)*.1),h*(1+Math.sin(tps*9+k*2)*.12+Math.sin(tps*21+k)*.07),1)}else if(u.lueur)o.material.opacity=u.lueur*(1+Math.sin(tps*10+o.position.x*3)*.08+Math.sin(tps*17+o.position.z)*.06);else if(u.derive){o.rotation.y=tps*.012;o.position.y=Math.sin(tps*.2)*.4}else{const p=o.geometry.attributes.position;for(let q=0;q<p.count;q++){let y=p.getY(q)+dt*(.7+q%5*.2);if(y>6)y=.6;p.setY(q,y);p.setX(q,p.getX(q)+Math.sin(tps*2+q)*dt*.2)}p.needsUpdate=true}}}
  if(++image3%(window.JDR_LEGER?.()?6:3)===0||lance)ren.shadowMap.needsUpdate=true; // les ombres bougent peu : inutile de les refaire à chaque image
  lueur.color.copy(couleurL);lueur.intensity=maq?16*forceL*(orage&&vie&&Math.sin(tps*1.7)>.985?6:1):0;
  if(lance){const L=lance;L.t+=dt/1.5;const k=Math.min(1,L.t),e=1-(1-k)**2.2;des.position.lerpVectors(L.dep,L.fin,e);
   const reb=Math.abs(Math.cos(k*PI*3.5))*(1-k)**1.6*1.5;des.position.y=L.fin.y+reb;const nb=Math.floor(k*3.5+.5);if(nb>L.reb&&k<1){L.reb=nb;api.choc?.(1-k)}
   q2.setFromAxisAngle(L.axe,-(1-e)*17);des.quaternion.copy(q2).multiply(L.q);
   if(k===1&&!L.vu){L.vu=1;des.userData.marquer(dernier.n);L.fini?.()}if(L.t>2.6)lance=null}
  ren.render(sc,cam);
  onImage({siege:i=>{if(i===etat.moi&&places[i]&&!places[i].g.visible)return{x:hote.clientWidth<500?84:50,y:hote.clientWidth<500?80:98,ok:true};const a=angle(i,etat.nb),r=SIEGE+.1;return projeter(Math.cos(a)*r,etat.joueurs[i]?4.55:3.3,Math.sin(a)*r)},mj:()=>projeter(0,5.25,-SIEGE)})}
 requestAnimationFrame(image);
 c.addEventListener("webglcontextlost",e=>{e.preventDefault();mort=true;api.perdu?.()});
 const api={cout:()=>({appels:ren.info.render.calls,triangles:ren.info.render.triangles,textures:ren.info.memory.textures}),regler,lancer,poser(n,i){if(lance||dernier?.n===n&&dernier?.i===i&&des?.visible)return;const x=preparer(n,i);dernier={n,i};des.visible=true;des.userData.marquer(n);des.position.copy(x.fin);des.quaternion.copy(x.q)},cacherDe,mode(m){mode=m;libre=false;cadre();oeil.d=3.7;Object.assign(cur,{az:vis.az})},zoom,decaler(k){bas=k;taille()}};
 return api};
/* Portrait pour la fiche de personnage */
window.creerPortrait3D=toile=>{const ren=new T.WebGLRenderer({canvas:toile,antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.setSize(toile.clientWidth||200,toile.clientHeight||200,false);ren.toneMapping=T.ACESFilmicToneMapping;
 const sc=new T.Scene,cam=new T.PerspectiveCamera(30,(toile.clientWidth||200)/(toile.clientHeight||200),.1,50),l=new T.DirectionalLight("#fff2dd",3);l.position.set(3,6,6);sc.add(new T.HemisphereLight("#fff","#776655",2),l);cam.position.set(0,3.7,6);cam.lookAt(0,3.2,0);let g=null,k="",fin=false;
 const b=t=>{if(fin)return;requestAnimationFrame(b);if(g){g.rotation.y=calme.matches?.35:Math.sin(t/1400)*.6;ren.render(sc,cam)}};requestAnimationFrame(b);
 return{maj(j){const n=[j.couleur,j.tete,j.peau].join();if(n===k)return;k=n;if(g){sc.remove(g);jeter(g)}g=perso(j);sc.add(g)},fin(){fin=true;ren.dispose();ren.forceContextLoss()}}};
window.JDR3D={salleDe,DECORS,LUMIERES:Object.keys(LUMIERES),PEAUX,TETES:["cheveux","capuche","chapeau","casque","couronne","crete","lunettes"]};
}
