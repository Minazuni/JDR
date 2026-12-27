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
const jeter=g=>g.traverse(o=>{o.geometry?.dispose();if(o.userData.propre){o.material.map?.dispose();o.material.dispose()}});
const toile=(w,h,f)=>{const c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
const planches=(a,b,n=8)=>toile(512,512,(x,w,h)=>{const r=alea(a);x.fillStyle=a;x.fillRect(0,0,w,h);for(let i=0;i<n;i++){x.fillStyle=b;x.globalAlpha=.12+r()*.25;x.fillRect(i*w/n,0,w/n,h);x.globalAlpha=.25;for(let k=0;k<7;k++){x.fillRect(i*w/n+r()*w/n,r()*h,1.5,60+r()*260)}x.globalAlpha=.8;x.fillStyle="#120a05";x.fillRect(i*w/n,0,3,h);x.fillRect(i*w/n,r()*h,w/n,3)}});
const dalles=(a,b,n=8,j="#0008")=>toile(512,512,(x,w)=>{const r=alea(a+b);for(let i=0;i<n;i++)for(let k=0;k<n;k++){x.fillStyle=(i+k)%2?a:b;x.fillRect(i*w/n,k*w/n,w/n,w/n);x.fillStyle="#000";x.globalAlpha=r()*.12;x.fillRect(i*w/n,k*w/n,w/n,w/n);x.globalAlpha=1;x.strokeStyle=j;x.lineWidth=2;x.strokeRect(i*w/n,k*w/n,w/n,w/n)}});
const propre=(o)=>new T.MeshStandardMaterial({roughness:.85,...o});

/* ---------- Personnages ---------- */
const PEAUX=["#f2c9a5","#d79b6c","#8a5533","#4e2f20","#7fae6a","#7a9fd0","#b9bfc4"];
const sombre=(c,k)=>"#"+new T.Color(c).multiplyScalar(k).getHexString();
function coiffe(t,c){const f=sombre(c,.55),g=new T.Group;
 if(t==="capuche")g.add(m(sph(.56,14,10,),mat(c,{side:T.DoubleSide}),0,.06,-.12,{s:[1,1.08,1]}),m(cone(.3,.5,8),c,0,.52,-.36,{r:[-.8,0,0]}));
 else if(t==="chapeau")g.add(m(cyl(.86,.92,.07,20),f,0,.3,0),m(cyl(.36,.47,.5,14),f,0,.56,0),m(cyl(.48,.485,.1,14),c,0,.38,0));
 else if(t==="casque")g.add(m(new T.SphereGeometry(.53,16,8,0,PI*2,0,PI*.52),mat("#aab4ba",{metalness:.7,roughness:.35}),0,.05,0),m(box(.09,.38,.07),mat("#aab4ba",{metalness:.7,roughness:.35}),0,.02,.5),m(box(.09,.34,.8),c,0,.62,0));
 else if(t==="couronne"){g.add(m(new T.SphereGeometry(.485,14,8,0,PI*2,0,PI*.5),"#3a2416",0,.04,-.03),m(new T.CylinderGeometry(.45,.43,.18,12,1,true),mat("#e6b93c",{metalness:.6,roughness:.35,side:T.DoubleSide}),0,.36,0));for(let i=0;i<6;i++)g.add(m(cone(.07,.2,4),mat("#e6b93c",{metalness:.6,roughness:.35}),Math.cos(i*PI/3)*.44,.53,Math.sin(i*PI/3)*.44))}
 else if(t==="crete"){for(let i=0;i<6;i++)g.add(m(cone(.11,.42,5),c,0,.5-.07*Math.abs(i-1.6),.32-i*.17,{r:[-.2*i,0,0]}))}
 else if(t==="lunettes")g.add(m(new T.SphereGeometry(.49,14,8,0,PI*2,0,PI*.48),"#5b3a21",0,.05,-.04),m(cyl(.15,.15,.1,14),mat("#c98b2e",{metalness:.6}),-.18,.06,.42,{r:[PI/2,0,0]}),m(cyl(.15,.15,.1,14),mat("#c98b2e",{metalness:.6}),.18,.06,.42,{r:[PI/2,0,0]}),m(cyl(.11,.11,.12,14),lum("#6fe0e8",.7),-.18,.06,.43,{r:[PI/2,0,0]}),m(cyl(.11,.11,.12,14),lum("#6fe0e8",.7),.18,.06,.43,{r:[PI/2,0,0]}));
 else g.add(m(sph(.52,14,10),"#6b3a1d",0,.09,-.09,{s:[1,.95,.95]}),m(cyl(.3,.44,.8,10),"#6b3a1d",0,-.35,-.28));
 return g}
function perso(j){ // regarde vers +z ; les pieds sont sous la chaise
 const c=j.couleur,f=sombre(c,.6),p=PEAUX[j.peau]||PEAUX[0],tete=new T.Group,bras=[];
 tete.position.set(0,3.62,.12);
 tete.add(m(sph(.46,18,14),mat(p,{flatShading:false}),0,0,0,{s:[1,1.06,.98]}),m(sph(.055,8,6),"#15100c",-.17,.05,.42),m(sph(.055,8,6),"#15100c",.17,.05,.42),m(sph(.08,8,6),mat(p,{flatShading:false}),0,-.06,.46),coiffe(j.tete,c));
 const bouche=m(sph(.1,12,8),"#4a1712",0,-.225,.395,{s:[1,.16,.55],ombre:false});tete.add(bouche);tete.rotation.order="YXZ";
 for(const x of[-1,1]){const b=grp(m(cyl(.17,.14,.8,8),c,0,-.36,.1,{r:[-.3,0,0]}),m(cyl(.13,.12,.85,8),f,-x*.05,-.72,.6,{r:[-1.45,0,-x*.12]}),m(sph(.16,10,8),mat(p,{flatShading:false}),-x*.1,-.67,1.08));b.position.set(x*.6,3.05,0);bras.push(b)}
 const corps=grp(m(cyl(.46,.66,1.5,12),c,0,2.35,0),m(cyl(.28,.5,.24,12),f,0,3.12,0),m(cyl(.665,.68,.16,12),"#3a2416",0,1.75,0),m(sph(.1,8,6),mat("#e6b93c",{metalness:.6}),0,2.95,.4),bras,tete);
 const g=grp(corps,m(box(.36,.32,1.1),f,-.3,1.55,.45),m(box(.36,.32,1.1),f,.3,1.55,.45),m(box(.3,1.4,.32),"#2b1c14",-.3,.75,.9),m(box(.3,1.4,.32),"#2b1c14",.3,.75,.9));
 g.userData={corps,tete,bras,bouche};return g}
function chaise(){const g=grp(m(box(1.5,.16,1.4),"#6d4021",0,1.3,0),m(box(1.5,.28,.14),"#6d4021",0,3.0,-.72),m(box(1.5,.2,.12),"#6d4021",0,2.3,-.7));for(const[x,z]of[[-.66,-.66],[.66,-.66],[-.66,.6],[.66,.6]])g.add(m(box(.16,z<0?3.2:1.3,.16),"#4f2c15",x,z<0?1.6:.65,z));return g}
function maitre(){const t=new T.Group,bras=[];t.position.set(0,3.95,.15);
 const robe="#33203f",y=lum("#ffd37a",3),bouche=m(sph(.12,12,8),lum("#ff9a3e",2.4),0,-.2,.53,{s:[1,.02,.4],ombre:false});bouche.visible=false;t.add(bouche);t.rotation.order="YXZ";
 t.add(m(sph(.62,16,12),robe,0,.05,-.12,{s:[1,1.1,1]}),m(cone(.36,.8,8),robe,0,.62,-.42,{r:[-.8,0,0]}),m(sph(.49,14,10),mat("#08060b",{roughness:1}),0,-.02,.1),m(sph(.07,8,6),y,-.17,.03,.56),m(sph(.07,8,6),y,.17,.03,.56));
 for(const x of[-1,1]){const b=grp(m(cyl(.2,.34,1.1,8),robe,0,-.3,.35,{r:[-1,0,0]}),m(sph(.17,10,8),"#d8cfc0",0,-.6,.95));b.position.set(x*.75,3.2,.1);bras.push(b)}
 const corps=grp(m(cyl(.5,1,2.6,12),robe,0,2.0,0),m(new T.TorusGeometry(.55,.09,6,16),"#b98a2f",0,3.2,.02,{r:[PI/2,0,0]}),bras,t);
 const orbe=m(sph(.3,18,14),new T.MeshStandardMaterial({color:"#ffcf8a",emissive:"#ff8a3a",emissiveIntensity:1.2,roughness:.2}),0,H+.62,1.05);orbe.castShadow=false;orbe.userData.propre=true;
 const livre=grp(m(box(.7,.05,.9),"#efe6d2",-.35,H+.1,1.5,{r:[0,0,.12]}),m(box(.7,.05,.9),"#efe6d2",.35,H+.1,1.5,{r:[0,0,-.12]}));livre.position.set(-1.35,0,.1);livre.rotation.y=.4;
 const g=grp(corps,orbe,livre);g.userData={corps,tete:t,bras,orbe,bouche};return g}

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
const SALLES={
 taverne:{fond:"#1c110a",brume:.012,ciel:"#ffcf9a",terre:"#3a2010",lampe:"#ffbe73",f:()=>[sol(planches("#6b4224","#8f5c33")),mur("#a08060"),tour(14,()=>m(box(.6,9,.6),"#3d2413",0,4.5,0),PI/14),tour(14,()=>m(box(7.7,.5,.5),"#3d2413",0,8.7,0)),
  tour(7,i=>[grp(m(box(5,5.4,1.2),"#6a6158",0,2.7,0),m(box(2.6,2.6,.4),"#0e0805",0,1.6,.5),m(box(5.6,.4,1.6),"#3d2413",0,4.6,.1),flamme(-.5,.35,.7,2.4),flamme(.4,.35,.7,2.9),m(cyl(.18,.18,2,7),"#2b170b",0,.35,.8,{r:[0,0,PI/2]})),etagere(["#3f7d5a","#9c3b2e","#c99a3a","#4c6f96"],"a"),fenetre("#24466b",.9),grp(tonneau(-.8,.4),tonneau(.7,.4),tonneau(0,.4,1.55)),fenetre("#24466b",.9),etagere(["#7f2e2a","#b98a3b","#2f5a4a"],"b"),grp(m(new T.CircleGeometry(1.3,20),mat("#7e2f25"),0,4.8,.1),m(cone(.3,.7,5),"#d9d2c4",0,4.8,.4,{r:[PI/2,0,0]}))][i],.2)]},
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
 ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;
 hote.prepend(ren.domElement);ren.domElement.setAttribute("aria-hidden","true");
 const sc=new T.Scene,cam=new T.PerspectiveCamera(56,1,.1,160),hemi=new T.HemisphereLight("#fff","#333",1),lampe=new T.SpotLight("#fff",420,30,.78,.55,2),appoint=new T.DirectionalLight("#fff",.7),feu=new T.PointLight("#ff8a3a",70,24,2),lueur=new T.PointLight("#fff",9,5,2);
 lampe.position.set(0,11.5,0);lampe.target.position.set(0,0,0);lampe.castShadow=true;lampe.shadow.mapSize.set(1024,1024);lampe.shadow.bias=-.0006;lampe.shadow.normalBias=.03;appoint.position.set(6,9,8);feu.position.set(12,3,3);lueur.position.set(0,H+2.2,0);
 sc.add(hemi,lampe,lampe.target,appoint,feu,lueur);
 const bois=propre({map:planches("#9a6232","#c98d52",9),roughness:.6});
 const table=grp(m(cyl(3.05,2.95,.22,48),[mat("#5a3218"),bois,mat("#5a3218")],0,H-.11,0),m(new T.TorusGeometry(3.05,.13,8,48),"#5a3218",0,H-.1,0,{r:[PI/2,0,0]}),m(cyl(.4,.6,1.9,10),"#4f2c15",0,1.15,0),m(cyl(1.5,1.7,.25,10),"#4f2c15",0,.12,0));
 const tapis=m(new T.CircleGeometry(6.6,48),"#7a2a22",0,.02,0,{r:[-PI/2,0,0],ombre:false}),lisere=m(new T.RingGeometry(6.1,6.35,48),"#d9a84a",0,.03,0,{r:[-PI/2,0,0],ombre:false});
 const lanterne=grp(m(cone(.95,.6,10),"#3a2a1c",0,8.6,0,{ombre:false}),m(sph(.32,12,10),lum("#ffe0a0",3),0,8.25,0,{ombre:false}),m(cyl(.03,.03,6,5),"#2a1c12",0,11.8,0,{ombre:false}));
 const mj=maitre(),cMJ=chaise();for(const x of[mj,cMJ]){x.position.set(0,0,-SIEGE);sc.add(x)}cMJ.scale.set(1.15,1.3,1.1);
 const ecran=grp(m(box(1.5,.75,.06),"#7a2a22",0,H+.38,0),m(box(.9,.75,.06),"#8c3529",-1.14,H+.38,-.22,{r:[0,.55,0]}),m(box(.9,.75,.06),"#8c3529",1.14,H+.38,-.22,{r:[0,-.55,0]}));ecran.position.z=-2.25;
 sc.add(table,tapis,lisere,lanterne,ecran);
 let etat={nb:0,joueurs:[]},salle=null,nomSalle="",maq=null,cleMaq="",places=[],pions=new T.Group,des=null,lance=null,dernier=null,couleurL=new T.Color,forceL=1,orage=false;
 sc.add(pions);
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
  if(e.salle!==nomSalle){nomSalle=e.salle;const S=SALLES[e.salle]||SALLES.taverne;if(salle){sc.remove(salle);jeter(salle)}salle=grp(S.f());sc.add(salle);sc.background=new T.Color(S.fond);sc.fog=new T.FogExp2(S.fond,S.brume);hemi.color.set(S.ciel);hemi.groundColor.set(S.terre);hemi.intensity=S.jour?2:2.3;appoint.intensity=S.jour?1.5:.9;lampe.color.set(S.lampe);lanterne.visible=!S.jour;feu.intensity=["vaisseau","navire"].includes(e.salle)?0:70}
  const k=e.decor?e.decor+"|"+e.lieu:"";
  if(k!==cleMaq){cleMaq=k;if(maq){sc.remove(maq);jeter(maq);maq=null}if(k){maq=maquette(e.decor,e.lieu);maq.position.y=H;maq.scale.y=calme.matches?1:.01;sc.add(maq)}}
  const L=LUMIERES[e.lumiere]||LUMIERES.jour;couleurL.set(L[0]);forceL=L[1];orage=e.lumiere==="orage";
  places.length>e.nb&&places.splice(e.nb).forEach(p=>{sc.remove(p.g);jeter(p.g)});
  for(let i=0;i<e.nb;i++){const j=e.joueurs[i],kj=j?[j.couleur,j.tete,j.peau].join():"",a=angle(i,e.nb);let p=places[i];
   if(!p||p.k!==kj){if(p){sc.remove(p.g);jeter(p.g)}const g=grp(chaise());p=places[i]={g,k:kj,ph:i*1.7,lev:0};if(j){p.c=perso(j);p.c.position.z=.1;g.add(p.c)}sc.add(g)}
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
 let bas=0;const taille=()=>{const w=hote.clientWidth,h=hote.clientHeight;if(!w||!h)return;ren.setPixelRatio(Math.min(devicePixelRatio||1,1.75));ren.setSize(w,h);cam.aspect=w/h;if(bas)cam.setViewOffset(w,h,0,h*bas,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix();if(!libre)cadre()};
 const obs=new ResizeObserver(taille);obs.observe(hote);taille();Object.assign(cur,vis);
 /* Boucle */
 const v=new T.Vector3,q2=new T.Quaternion,pos2=new T.Vector3,mire=new T.Vector3,cam2=new T.Object3D;let kDe=0,direT=0,dit=[9,9];let av=0,tps=0,mort=false;
 const projeter=(x,y,z)=>{v.set(x,y,z).project(cam);return{x:(v.x+1)/2*100,y:(1-v.y)/2*100,ok:v.z<1}};
 const vers=(o,k,val,dt,r=5)=>o[k]+=(val-o[k])*Math.min(1,dt*r);
 function image(t){if(mort)return;requestAnimationFrame(image);if(t-av<30&&window.JDR_LEGER?.())return;const dt=Math.min(.05,(t-av)/1000||0);av=t;tps+=dt;const vie=calme.matches?0:1;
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
  if(vie){const f=1+Math.sin(tps*11)*.08+Math.sin(tps*17.3)*.07;if(feu.intensity)feu.intensity=70*f;salle?.traverse(o=>{if(o.userData.feu)o.scale.y=f+Math.sin(tps*9+o.position.x*5)*.1})}
  lueur.color.copy(couleurL);lueur.intensity=maq?16*forceL*(orage&&vie&&Math.sin(tps*1.7)>.985?6:1):0;
  if(lance){const L=lance;L.t+=dt/1.5;const k=Math.min(1,L.t),e=1-(1-k)**2.2;des.position.lerpVectors(L.dep,L.fin,e);
   const reb=Math.abs(Math.cos(k*PI*3.5))*(1-k)**1.6*1.5;des.position.y=L.fin.y+reb;const nb=Math.floor(k*3.5+.5);if(nb>L.reb&&k<1){L.reb=nb;api.choc?.(1-k)}
   q2.setFromAxisAngle(L.axe,-(1-e)*17);des.quaternion.copy(q2).multiply(L.q);
   if(k===1&&!L.vu){L.vu=1;des.userData.marquer(dernier.n);L.fini?.()}if(L.t>2.6)lance=null}
  ren.render(sc,cam);
  onImage({siege:i=>{if(i===etat.moi&&places[i]&&!places[i].g.visible)return{x:hote.clientWidth<500?84:50,y:hote.clientWidth<500?80:98,ok:true};const a=angle(i,etat.nb),r=SIEGE+.1;return projeter(Math.cos(a)*r,etat.joueurs[i]?4.55:3.3,Math.sin(a)*r)},mj:()=>projeter(0,5.25,-SIEGE)})}
 requestAnimationFrame(image);
 c.addEventListener("webglcontextlost",e=>{e.preventDefault();mort=true;api.perdu?.()});
 const api={regler,lancer,poser(n,i){if(lance||dernier?.n===n&&dernier?.i===i&&des?.visible)return;const x=preparer(n,i);dernier={n,i};des.visible=true;des.userData.marquer(n);des.position.copy(x.fin);des.quaternion.copy(x.q)},cacherDe,mode(m){mode=m;libre=false;cadre();oeil.d=3.7;Object.assign(cur,{az:vis.az})},zoom,decaler(k){bas=k;taille()}};
 return api};
/* Portrait pour la fiche de personnage */
window.creerPortrait3D=toile=>{const ren=new T.WebGLRenderer({canvas:toile,antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.setSize(toile.clientWidth||200,toile.clientHeight||200,false);ren.toneMapping=T.ACESFilmicToneMapping;
 const sc=new T.Scene,cam=new T.PerspectiveCamera(30,(toile.clientWidth||200)/(toile.clientHeight||200),.1,50),l=new T.DirectionalLight("#fff2dd",3);l.position.set(3,6,6);sc.add(new T.HemisphereLight("#fff","#776655",2),l);cam.position.set(0,3.7,6);cam.lookAt(0,3.2,0);let g=null,k="",fin=false;
 const b=t=>{if(fin)return;requestAnimationFrame(b);if(g){g.rotation.y=calme.matches?.35:Math.sin(t/1400)*.6;ren.render(sc,cam)}};requestAnimationFrame(b);
 return{maj(j){const n=[j.couleur,j.tete,j.peau].join();if(n===k)return;k=n;if(g){sc.remove(g);jeter(g)}g=perso(j);sc.add(g)},fin(){fin=true;ren.dispose();ren.forceContextLoss()}}};
window.JDR3D={salleDe,DECORS,LUMIERES:Object.keys(LUMIERES),PEAUX,TETES:["cheveux","capuche","chapeau","casque","couronne","crete","lunettes"]};
}
