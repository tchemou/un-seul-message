/* « Un seul message » : le film. Repère : 1 unité = 10 cm, Y vers le haut, la caméra regarde vers -Z. */
import * as THREE from './vendor/three.module.js';
import RAPIER from './vendor/rapier.mjs';
import {MSG} from './messages.js';
import {Objets} from './objets.js?v=22';
import {Son} from './son.js?v=11';

const $=i=>document.getElementById(i),B=document.body,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const DOUX=matchMedia('(prefers-reduced-motion:reduce)').matches,MOBILE=matchMedia('(pointer:coarse)').matches,TEST=new URLSearchParams(location.search).has('test');
const ha=(a,b)=>a+Math.random()*(b-a),borne=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,u)=>a+(b-a)*u,lisse=u=>{u=borne(u);return u*u*(3-2*u)};
const ici=f=>new URL(f,import.meta.url).href;
const el=(tag,o={},...k)=>{const n=Object.assign(document.createElement(tag),o);n.append(...k);return n};
/* les mots apparaissent au rythme de la voix ; *mot* = mot fort */
const mots=(txt,duree=1,retard=0)=>{const tot=txt.length;let n=0;return txt.match(/\*[^*]+\*|[^ ]+/g).flatMap(m=>{const fort=m[0]==='*',s=el('span',{className:'mo'+(fort?' fort':''),textContent:fort?m.slice(1,-1):m});s.style.animationDelay=(retard+duree*.86*n/tot).toFixed(2)+'s';n+=m.length+1;return[s,' ']})};
const duree=k=>Son.pret[k]?.duration||1.4;
const N=MOBILE?130:210,MAX=N+60,LC=2,HC=1,EC=.09,DUREE=15,ERUPTION=2.7,RETOUR=4.8;

/* ---------- Temps du film : tout passe par ici, donc rien ne se décale si la page ralentit ---------- */
let etat='titre',T=0,tour=0,attente=[];
const plus=(s,fn)=>attente.push({t:T+s,fn,n:tour});

/* ---------- Rendu ---------- */
const toile=$('toile');
const rendu=new THREE.WebGLRenderer({canvas:toile,antialias:true,powerPreference:'high-performance'});
rendu.toneMapping=THREE.AgXToneMapping;rendu.shadowMap.enabled=true;rendu.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x02030a);
const cam=new THREE.PerspectiveCamera(41,1,.15,200);
let dpr=Math.min(devicePixelRatio||1,1.5),format='',CAM,ECH;

/* ---------- Décor : les lumières calculées par Blender, projetées sur les vraies formes ---------- */
const poids={value:new THREE.Vector4(1,1,.5,0)}; // aube, lampe, téléphone, matin
const uB={value:new THREE.Matrix4()},uT={value:0},uBrise={value:.4};
function matiere(rideau){return new THREE.ShaderMaterial({side:THREE.DoubleSide,defines:rideau?{RIDEAU:1}:{},
  uniforms:{uB,uT,uBrise,w:poids,a:{value:null},l:{value:null},t:{value:null},m:{value:null},e:{value:new THREE.Vector4(1,1,1,1)}},
  vertexShader:`uniform mat4 uB;uniform float uT,uBrise;varying vec4 vB;
  void main(){vB=uB*vec4(position,1.);vec3 p=position;
  #ifdef RIDEAU
    float h=clamp((14.-p.y)/18.,0.,1.);p.z+=(sin(uT*.8+p.x*.9)+.5*sin(uT*1.7+p.x*2.1+p.y*.3))*.22*h*uBrise;
  #endif
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform sampler2D a,l,t,m;uniform vec4 w,e;uniform float uT;varying vec4 vB;
  vec3 d(sampler2D s,vec2 u,float k){return pow(texture2D(s,u).rgb,vec3(2.2))*k;}
  void main(){vec2 u=vB.xy/vB.w*.5+.5;vec4 k=w*e;
  gl_FragColor=vec4(d(a,u,k.x)+d(l,u,k.y)+d(t,u,k.z)+d(m,u,k.w),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 q=clamp(gl_FragColor.rgb,0.,1.);q=mix(q,q*q*(3.-2.*q),mix(.12,.42,min(w.w,1.)));q=mix(vec3(dot(q,vec3(.3,.59,.11))),q,1.16);gl_FragColor.rgb=q;
  gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453+uT*7.)-.5)*2.6/255.;}`})}
const mFond=matiere(false),mRideau=matiere(true),mObj=matiere(false);
const charge=new THREE.TextureLoader(),cache={};
const image=async(u,n=3)=>{try{const x=await charge.loadAsync(ici(u));x.colorSpace=THREE.NoColorSpace;x.generateMipmaps=false;x.minFilter=THREE.LinearFilter;return x}catch(e){if(n<=1)throw e;await new Promise(r=>setTimeout(r,800));return image(u,n-1)}};
const vide=new THREE.DataTexture(new Uint8Array(4),1,1);vide.needsUpdate=true;let suiteOK=false;
const formatDe=()=>innerWidth>=innerHeight?'paysage':'portrait';
const nuitDe=f=>(cache[f]??=Promise.all(['fond','obj'].flatMap(q=>['aube','lampe','tel'].map(c=>image(`lumieres/${f}-${q}-${c}.jpg`)))));
async function matinDe(f){const t=await(cache[f+'m']??=Promise.all(['fond','obj'].map(q=>image(`lumieres/${f}-${q}-matin.jpg`))));if(f!==format)return;t.forEach(x=>rendu.initTexture(x));mFond.uniforms.m.value=mRideau.uniforms.m.value=t[0];mObj.uniforms.m.value=t[1]}
async function habiller(f){
  const tx=await nuitDe(f);if(f!==format)return;
  const met=(M,q,i)=>{['a','l','t'].forEach((n,k)=>M.uniforms[n].value=tx[i+k]);M.uniforms.m.value=vide;M.uniforms.e.value.set(...['aube','lampe','tel','matin'].map(c=>ECH[`${f}-${q}-${c}`]))};
  met(mFond,'fond',0);met(mRideau,'fond',0);met(mObj,'obj',3);if(suiteOK)matinDe(f).catch(()=>{});
  const c=new THREE.PerspectiveCamera(CAM[f].fov,CAM[f].aspect,.1,500);c.position.copy(P0);c.lookAt(C0);c.updateMatrixWorld();uB.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)}
let P0=V(0,0,0),C0=V(0,0,0),fovBase=41;
function taille(){const W=innerWidth,H=innerHeight,r=W/H;rendu.setPixelRatio(dpr);rendu.setSize(W,H,false);cam.aspect=r;
  const f=r>=1?'paysage':'portrait',C=CAM[f],hx=Math.tan(C.fov/2*Math.PI/180)*C.aspect*.9;
  fovBase=Math.min(C.fov-(f==='paysage'?6:10),2*Math.atan(hx/r)*180/Math.PI);cam.updateProjectionMatrix();
  if(f!==format){format=f;return habiller(f)}}

/* petit lecteur du fichier de formes */
async function formes(f='chambre.glb'){const b=await(await fetch(ici(f))).arrayBuffer(),d=new DataView(b),n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),o=28+n,G={};
  const lire=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType],k=a.type==='VEC3'?3:1,p=o+(v.byteOffset||0)+(a.byteOffset||0);return new THREE.BufferAttribute(new T(b.slice(p,p+a.count*k*T.BYTES_PER_ELEMENT)),k)};
  for(const x of j.nodes){const p=j.meshes[x.mesh].primitives[0],g=new THREE.BufferGeometry();g.setAttribute('position',lire(p.attributes.POSITION));g.setAttribute('normal',lire(p.attributes.NORMAL));g.setIndex(lire(p.indices));G[x.name.slice(2)]=g}return G}

/* ---------- L'écran du téléphone ---------- */
const ce=document.createElement('canvas');ce.width=320;ce.height=680;const te=new THREE.CanvasTexture(ce);te.colorSpace=THREE.SRGBColorSpace;te.anisotropy=8;
let vuEcran='';
function ecran(mode,n=0,qui=''){const k=mode+n;if(k===vuEcran)return;vuEcran=k;const g=ce.getContext('2d'),nuit=mode==='jeu';
  const d=g.createLinearGradient(0,0,0,680);if(mode==='noir'){d.addColorStop(0,'#04050a');d.addColorStop(1,'#04050a')}else{d.addColorStop(0,'#5E7BFF');d.addColorStop(1,'#1B37D8')}g.fillStyle=d;g.fillRect(0,0,320,680);
  if(mode!=='noir'){g.fillStyle='#fff';g.textAlign='center';
    if(mode==='veille'||mode==='tard'){g.font='600 38px "Instrument Sans"';g.fillText('Lundi',160,250);g.font='800 128px Fraunces';g.fillText(mode==='tard'?'7:04':'6:59',160,375)}
    else if(mode==='reveil'){g.font='600 38px "Instrument Sans"';g.fillText('Lundi',160,150);g.font='800 128px Fraunces';g.fillText('7:00',160,275);g.beginPath();g.roundRect(40,500,240,84,42);g.fill();g.fillStyle='#2349FF';g.font='600 34px "Instrument Sans"';g.fillText('Éteindre',160,554)}
    else{g.font=`800 ${n>99?150:190}px Fraunces`;g.fillText(n,160,360);g.font='600 38px "Instrument Sans"';g.fillText(n>1?'messages':'message',160,430);if(qui&&nuit){g.font='500 30px "Instrument Sans"';g.fillText(qui,160,560,280)}}}
  te.needsUpdate=true}

/* ---------- Les messages, dessinés dans une seule grande image ---------- */
const COL=4,LIG=9,CW=512,CH=256;
function dessiner(g,x,y,[qui,canal,txt,st]){const F={bleu:['#2349FF','#fff'],nuit:['#262D42','#FAF6EA']}[st]||['#FAF6EA','#0B0D12'];g.save();g.translate(x,y);g.beginPath();g.rect(0,0,CW,CH);g.clip();g.fillStyle=F[0];g.fillRect(0,0,CW,CH);g.fillStyle=F[1];
  g.textAlign='left';g.font='600 31px "Instrument Sans"';g.fillText(qui,34,58,290);g.textAlign='right';g.globalAlpha=.7;g.font='500 27px "Instrument Sans"';g.fillText(canal,CW-34,58);g.globalAlpha=1;g.textAlign='left';
  const gros=st==='gros';let c=gros?56:39;const lignes=()=>{g.font=gros?`800 ${c}px Fraunces`:`500 ${c}px "Instrument Sans"`;const L=[''];for(const m of txt.split(' ')){const e=(L.at(-1)+' '+m).trim();if(g.measureText(e).width>CW-68&&L.at(-1))L.push(m);else L[L.length-1]=e}return L};
  let L=lignes();while(L.length*c*1.16>150){c-=2;L=lignes()}L.forEach((s,i)=>g.fillText(s,34,70+c*1.06+i*c*1.16));g.restore()}
function atlas(){const c=document.createElement('canvas');c.width=COL*CW;c.height=LIG*CH;const g=c.getContext('2d');MSG.forEach((m,i)=>dessiner(g,i%COL*CW,Math.floor(i/COL)*CH,m));return c}
function texture(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,rendu.capabilities.getMaxAnisotropy());return t}
function plaque(){const w=LC/2,h=HC/2,r=.17,s=new THREE.Shape();s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);
  const g=new THREE.ExtrudeGeometry(s,{depth:EC-.04,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelOffset:-.02,bevelSegments:1,curveSegments:4});g.translate(0,0,-(EC-.04)/2);
  const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i)/LC+.5;u.setXY(i,borne(n.getZ(i)<-.5?1-x:x,.012,.988),borne(p.getY(i)/HC+.5,.02,.98))}g.clearGroups();return g}

let G,monde,file,cartes=[],tas,cases,lampe={},phare={},marée,ecouteT=0,un3d,tasseCafe,vapeur,poussiere,telM,ecranM,ombre;
const lum={};
const PT=V(.35,.1,.1); // centre du téléphone

function monter(){
  const fixe=(g,m)=>{const x=new THREE.Mesh(g,m);x.frustumCulled=false;scene.add(x);return x};
  fixe(G.piece,mFond);fixe(G.rideaux,mRideau);const ville=fixe(new THREE.PlaneGeometry(240,160).translate(0,0,-60),mFond);ville.renderOrder=5;
  fixe(G.tasse,mObj);fixe(G.livres,mObj);
  lampe.m=fixe(G.lampe,mObj);lampe.m.matrixAutoUpdate=false;lampe.c=V(2.75,.9,-1.55);
  telM=fixe(G.tel,mObj);telM.matrixAutoUpdate=false;
  { const p=G.ecran.attributes.position,u=new Float32Array(p.count*2),c=Math.cos(.16),s=Math.sin(.16);for(let i=0;i<p.count;i++){const x=p.getX(i)-.35,y=-(p.getZ(i)-.1);u[i*2]=(c*x-s*y)/.8+.5;u[i*2+1]=(s*x+c*y)/1.7+.5}G.ecran.setAttribute('uv',new THREE.BufferAttribute(u,2)) }
  ecranM=fixe(G.ecran,new THREE.MeshBasicMaterial({map:te,toneMapped:false}));ecranM.matrixAutoUpdate=false;

  lum.ciel=new THREE.HemisphereLight(0x7f92e0,0x2a1c18,1);lum.fen=new THREE.DirectionalLight(0x8fa6ff,1);lum.fen.position.set(4,13,-5);lum.fen.target.position.set(0,0,0);
  lum.fen.castShadow=true;lum.fen.shadow.mapSize.set(1024,1024);Object.assign(lum.fen.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:30});lum.fen.shadow.bias=-.002;lum.fen.shadow.radius=4;
  lum.face=new THREE.DirectionalLight(0xc9d2ff,.8);lum.face.position.set(-2,5,10);lum.lampe=new THREE.PointLight(0xff9a48,40,0,1.8);lum.lampe.position.set(2.75,1.2,-1.55);lum.tel=new THREE.PointLight(0x86a0ff,0,0,1.6);lum.tel.position.set(.35,.7,.1);
  scene.add(lum.ciel,lum.fen,lum.fen.target,lum.face,lum.lampe,lum.tel);
  ombre=new THREE.Mesh(new THREE.PlaneGeometry(8.5,5.5).rotateX(-Math.PI/2).translate(0,.012,-.3),new THREE.ShadowMaterial({opacity:.55}));ombre.receiveShadow=true;ombre.renderOrder=1;scene.add(ombre);

  const g=plaque();cases=new THREE.InstancedBufferAttribute(new Float32Array(MAX*2),2);g.setAttribute('aCase',cases);
  const m=new THREE.MeshStandardMaterial({map:texture(atlas()),roughness:.55});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aCase;').replace('#include <uv_vertex>',`#include <uv_vertex>\nvMapUv=aCase+uv*vec2(${(1/COL).toFixed(6)},${(1/LIG).toFixed(6)});`)};
  tas=new THREE.InstancedMesh(g,m,MAX);tas.frustumCulled=false;tas.castShadow=tas.receiveShadow=true;tas.boundingSphere=new THREE.Sphere(V(0,0,0),500);tas.instanceMatrix.setUsage(THREE.DynamicDrawUsage);tas.count=0;scene.add(tas);

  const c=document.createElement('canvas');c.width=CW;c.height=CH;dessiner(c.getContext('2d'),0,0,['Votre assistant','7 h','Un seul message.','bleu']);
  un3d=new THREE.Mesh(plaque(),new THREE.MeshStandardMaterial({map:texture(c),roughness:.5,transparent:true}));un3d.visible=false;un3d.castShadow=true;scene.add(un3d);

  tasseCafe=new THREE.Mesh(new THREE.CircleGeometry(.418,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x4a2412,toneMapped:false}));tasseCafe.position.set(-1.75,.1,.35);tasseCafe.visible=false;scene.add(tasseCafe);
  vapeur=new THREE.Mesh(new THREE.PlaneGeometry(2.1,4).translate(0,2,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT,f:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float uT,f;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
    void main(){float y=v.y;float x=(v.x-.5)+(n(vec2(y*2.4-uT*.55,uT*.12))-.5)*.75*y;float w=mix(.13,.3,y);float d=exp(-x*x/(w*w));float s=n(vec2(x*9.,y*3.6-uT*.9))*.65+n(vec2(x*19.+4.,y*7.-uT*1.4))*.35;
    float a=d*smoothstep(.26,.66,s)*smoothstep(0.,.07,y)*pow(1.-y,1.3);gl_FragColor=vec4(1.,.97,.92,a*f);}`}));vapeur.position.set(-1.75,.8,.35);vapeur.renderOrder=8;scene.add(vapeur);
  const K=140,pp=new Float32Array(K*3),ph=new Float32Array(K);for(let i=0;i<K;i++){pp.set([ha(-6,7),ha(-.5,7),ha(-9,4)],i*3);ph[i]=Math.random()*99}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('ph',new THREE.BufferAttribute(ph,1));
  poussiere=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT,f:{value:0},s:{value:1}},vertexShader:'attribute float ph;uniform float uT,s;varying float k;void main(){vec3 p=position+vec3(sin(uT*.21+ph),sin(uT*.17+ph*2.),cos(uT*.19+ph))*.6;vec4 q=modelViewMatrix*vec4(p,1.);k=.5+.5*sin(uT*.9+ph*5.);gl_PointSize=s*34./-q.z;gl_Position=projectionMatrix*q;}',
    fragmentShader:'uniform float f;varying float k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.86,.6,smoothstep(.5,0.,d)*k*f);}'}));poussiere.frustumCulled=false;poussiere.renderOrder=7;scene.add(poussiere)}

/* ---------- Le chat : des images rendues par Blender (poils compris), une par lumière, rééclairées en direct ---------- */
let chatJ;const imgChat={},lireChat=(n,c)=>imgChat[n+c]??=image(`chat/${n}-${c}.webp`);
const prechauffer=()=>{chatJ??=fetch(ici('chat/chat.json')).then(r=>r.json());for(const n of['corps','tete','queue'])for(const c of['aube','lampe'])lireChat(n,c).catch(()=>{});nuitDe(formatDe()).catch(()=>{})};
const chat={assis:null,dort:null,tete:6,vers:6,queue:0,saut:0,caresse:0,coup:0};
async function monterChat(partie){
  prechauffer();const J=await chatJ,K={aube:1.8/4,lampe:1.7/2,tel:1/8,matin:2**1.5};
  const piece=async(n,vue,prof,ordre)=>{const j=J[n],v=J[vue],d=V(v.dir[0],v.dir[2],-v.dir[1]),L=(prof-CAM.pos[1])/v.dir[1],h=L*Math.tan(v.champ/2*Math.PI/180),[x0,y0,x1,y1]=j.cadre;
    const lums=vue==='assis'?['aube','lampe']:['aube','lampe','tel','matin'],tx=await Promise.all(lums.map(c=>lireChat(n,c)));
    const g=new THREE.PlaneGeometry(1,1,1,12);g.translate(.5,.5,0);g.scale((x1-x0)*h,(y1-y0)*h,1);g.translate(x0*h,y0*h,0);
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{w:poids,k:{value:new THREE.Vector4(K.aube,K.lampe,K.tel,K.matin)},a:{value:tx[0]},l:{value:tx[1]},t:{value:tx[2]||vide},m:{value:tx[3]||vide},g:{value:new THREE.Vector2(j.col,j.lig)},n:{value:j.n},f:{value:0},bas:{value:y0*h},souffle:{value:0},fondu:{value:1}},
      vertexShader:'uniform float bas,souffle;varying vec2 v;void main(){v=uv;vec3 p=position;p.y=bas+(p.y-bas)*(1.+souffle);p.x*=1.+souffle*.35*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader:`uniform sampler2D a,l,t,m;uniform vec4 w,k;uniform vec2 g;uniform float n,f,fondu;varying vec2 v;
      vec3 li(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
      vec4 lu(float i){i=mod(i,n);vec2 u=vec2(mod(i,g.x)+clamp(v.x,.004,.996),g.y-1.-floor(i/g.x)+clamp(v.y,.004,.996))/g;vec4 A=texture2D(a,u);return vec4(li(A.rgb)*w.x*k.x+li(texture2D(l,u).rgb)*w.y*k.y+li(texture2D(t,u).rgb)*w.z*k.z+li(texture2D(m,u).rgb)*w.w*k.w,A.a);}
      void main(){vec4 A=lu(floor(f)),C=lu(floor(f)+1.);float q0=smoothstep(.25,.75,fract(f));vec4 c=mix(vec4(A.rgb*A.a,A.a),vec4(C.rgb*C.a,C.a),q0);if(c.a<.01)discard;
      gl_FragColor=vec4(c.rgb/c.a,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 q=clamp(gl_FragColor.rgb,0.,1.);q=mix(q,q*q*(3.-2.*q),mix(.12,.42,min(w.w,1.)));q=mix(vec3(dot(q,vec3(.3,.59,.11))),q,1.16);gl_FragColor=vec4(q,c.a*fondu);}`});
    const o=new THREE.Mesh(g,m);o.position.copy(P0).addScaledVector(d,L);const c=new THREE.PerspectiveCamera();c.position.copy(P0);c.lookAt(o.position);o.quaternion.copy(c.quaternion);o.renderOrder=6+ordre*.1;o.userData.y=o.position.y;o.frustumCulled=false;scene.add(o);return o};
  if(partie==='dort'){const d=await piece('dort','couche',.3,0);d.visible=false;chat.dort=d;return}
  chat.assis=await Promise.all([piece('corps','assis',10.5,0),piece('tete','assis',10.5,1),piece('queue','assis',10.5,2)])}
function animerChat(dt){if(!chat.assis)return;const nuit=etat==='titre'||etat==='jeu'||etat==='calme';chat.assis.forEach(o=>o.visible=nuit);if(chat.dort)chat.dort.visible=!nuit;
  if(nuit){const pluie=etat==='jeu';let v=6-5*borne(sx*1.25,-1,1);if(etat==='titre'&&Math.abs(sx)<.08)v=6+4.5*Math.sin(T*.35)*lisse(Math.sin(T*.7)*2);
    if(pluie){const c=cartes[cartes.length-1];if(c&&cartes.length%3===0)chat.vers=6-Math.sign(c.b.translation().x+1.35)*ha(3.5,5.9);if(lampe.tombe&&lampe.age<1.6)chat.vers=.15;v=chat.vers}
    chat.tete+=(borne(v,0,11.99)-chat.tete)*(1-Math.exp(-dt*(pluie?9:3)));chat.queue=(chat.queue+dt*(pluie?mix(5,15,borne(t/12)):3.4))%12;chat.saut=Math.max(0,chat.saut-dt/.42);
    const h=DOUX?0:Math.sin(chat.saut*Math.PI)*.75,b=.008*Math.sin(T*2.1);chat.assis[1].material.uniforms.f.value=chat.tete;chat.assis[2].material.uniforms.f.value=chat.queue;
    chat.assis.forEach((o,i)=>{o.position.y=o.userData.y+h+(i===1?b*2.4:0);if(i===0)o.material.uniforms.souffle.value=b+(chat.saut>0?.12*Math.sin(chat.saut*Math.PI):0)})}
  else if(chat.dort){chat.caresse=Math.max(0,chat.caresse-dt/2.5);chat.dort.material.uniforms.souffle.value=.022*Math.sin(T*1.7)*(1+.3*chat.caresse)+.004*Math.sin(T*150)*chat.caresse}}
const surChat=e=>{if(!chat.dort?.visible||!(etat==='matin'||etat==='fin')||e.target.closest?.('button,a,#panneau'))return false;P2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);rayon.setFromCamera(P2,cam);return rayon.intersectObject(chat.dort).length>0};
addEventListener('pointerdown',e=>{if(surChat(e)){chat.caresse=1;Son.ronron(3.6,.5);navigator.vibrate?.([30,30,30,30,30,30,30,30,30])}});
addEventListener('pointermove',e=>{B.style.cursor=surChat(e)?'grab':''});

/* ---------- Physique ---------- */
const R=RAPIER;
function creerMonde(){monde?.free();file?.free();monde=new R.World({x:0,y:-42,z:0});file=new R.EventQueue(true);cartes=[];tas.count=0;
  const mur=(x,y,z,a,b,c)=>monde.createCollider(R.ColliderDesc.cuboid(a,b,c).setTranslation(x,y,z).setFriction(.5));
  mur(0,-.7,-.3,4.3,.7,2.8);mur(-9,10,0,1,20,14);mur(9.5,10,0,1,20,14);mur(0,10,-11.6,14,20,1);mur(0,10,8,14,20,1);
  mur(-2.75,.32,-1.38,1.05,.32,1.35);monde.createCollider(R.ColliderDesc.cylinder(.47,.5).setTranslation(-1.75,.47,.35));
  marée=monde.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-6,0));monde.createCollider(R.ColliderDesc.cuboid(14,.5,14),marée);
  phare=monde.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(PT.x,.05,PT.z).setRotation(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),-.16)));monde.createCollider(R.ColliderDesc.cuboid(.43,.05,.88),phare);
  lampe.b=monde.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(lampe.c.x,lampe.c.y,lampe.c.z));const L=(d,y)=>monde.createCollider(d.setTranslation(0,y-.9,0).setDensity(.5).setFriction(.6),lampe.b);
  L(R.ColliderDesc.cylinder(.06,.63),.06);L(R.ColliderDesc.cylinder(.65,.14),.7);L(R.ColliderDesc.cylinder(.22,1.08),1.5);L(R.ColliderDesc.cylinder(.22,.8),1.94);lampe.tombe=false;lampe.w=1;
  marée.filtre=0}
const GROUPE=(a,b)=>(a<<16)|b;
function naitre(){if(cartes.length>=MAX)return;const i=cartes.length,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(ha(-1.2,-.2),ha(-.6,.6),ha(-.6,.6))),x=borne(i/N);
  const b=monde.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(PT.x+ha(-.1,.1),.35,PT.z+ha(-.3,.3)).setRotation(q).setLinvel(ha(-5.5,5.5),ha(13,17+5*x),ha(-5.5,3.4)).setAngvel({x:ha(-7,7),y:ha(-5,5),z:ha(-6,6)}).setAngularDamping(.6));
  const c=monde.createCollider(R.ColliderDesc.cuboid(LC/2,HC/2,EC/2).setFriction(.45).setRestitution(.18).setDensity(.6).setCollisionGroups(GROUPE(2,0)).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),b);
  const k=i%MSG.length;cases.setXY(i,k%COL/COL,1-(Math.floor(k/COL)+1)/LIG);cases.needsUpdate=true;cartes.push({b,c,age:0,solide:false,k});
  notifier(k,i);document.title=`(${i+1}) Lundi, 7 h`}
const SONS={SMS:0,Mail:1,'Équipe':2,Alerte:3,Rappel:3,'Appel manqué':4,'Message vocal':4,Photo:0};
let impulsion=0,vibre=0,secousse=0,dernierSon=0,dernierChoc=0;
function notifier(k,i){const x=borne(i/N);Son.foule(String(k),x,ha(-.7,.7));impulsion=1;vibre=Math.max(vibre,.3);ecran('jeu',i+1,MSG[k][0]);
  if(T-dernierSon>.07){dernierSon=T;Son.notif(SONS[MSG[k][1]],ha(-.6,.6),x)}if(navigator.vibrate&&i%3===0)navigator.vibrate(16)}
const rayon=new THREE.Raycaster(),P2=new THREE.Vector2();
function toucher(ev){P2.set(ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2);rayon.setFromCamera(P2,cam);
  if(etat==='titre'){if(pret&&rayon.intersectObject(telM).length)$('go').onclick();return}
  if(etat!=='jeu'||phase!=='pluie')return;const h=rayon.intersectObject(tas)[0];if(!h)return;touche=true;const c=cartes[h.instanceId],s=h.point.x<cam.position.x?-1:1;
  c.b.setLinvel({x:s*ha(9,15),y:ha(13,18),z:ha(-6,-1)},true);c.b.setAngvel({x:ha(-12,12),y:ha(-12,12),z:ha(-12,12)},true);Son.envol(s*.6);plus(.14,()=>etat==='jeu'&&naitre());plus(.32,()=>etat==='jeu'&&naitre())}
toile.addEventListener('pointerdown',toucher);

/* ---------- Mémoire du film, pour le rejouer à l'envers ---------- */
let bande=[],finBande=0,prevus=0;const PASB=1/30;
function enregistrer(){const n=cartes.length,a=new Float32Array(9+n*8),p=lampe.b.translation(),q=lampe.b.rotation();a.set([p.x,p.y,p.z,q.x,q.y,q.z,q.w,lampe.w,n]);
  cartes.forEach((c,i)=>{const p=c.b.translation(),q=c.b.rotation();a.set([p.x,p.y,p.z,q.x,q.y,q.z,q.w,grandeur(c.age)],9+i*8)});bande.push(a)}
const grandeur=a=>lisse(a/.38)*.92+.08;

/* ---------- Déroulé ---------- */
let phase='',t=0,ruee=0,lent=1,tr=0,calmeT=0,tj=0,pret=false,cafeNiv=0,cafeBut=0,finT=0,acBande=0,visN=0;
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),S3=V(1,1,1),A=V(0,0,0),U1=V(1,1,1),U0=V(0,0,0);
/* 6 h 59 : le calme. Un clic, et il est 7 h : le réveil sonne jusqu'à ce qu'on l'éteigne. */
let sonne=false,sonneT=0,sonneN=0;
const allumerSon=()=>{if(Son.a){Son.out.disconnect();Son.a.close()}Son.init();Son.a.resume();Son.out.gain.value=Son.on?1:0};
const ondes=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.93,1,72),new THREE.MeshBasicMaterial({color:0x7d96ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.position.set(PT.x,PT.y+.05,PT.z);m.visible=false;scene.add(m);return m});
function sonner(){if(!pret||sonne)return;allumerSon();Object.keys(Son.brut).forEach(k=>Son.decoder(k));sonne=true;sonneT=0;sonneN=0;chat.saut=1;ecran('reveil');$('heure').textContent='7\u00a0h.';$('go').textContent='Éteindre le réveil';B.classList.add('sonne')}
function sonnerie(dt){const p=1.15;if(sonneN===0||sonneT>=sonneN*p){Son.sonner(sonneN);impulsion=1.5;if(!DOUX)secousse=Math.max(secousse,Math.min(.3,.12+sonneN*.04));navigator.vibrate?.([110,45,110,45,110,45,110]);sonneN++}
  sonneT+=dt;const u=sonneT%p,fort=u<.66?1:0;if(fort)vibre=Math.max(vibre,.2);const s=DOUX?0:fort*(.6+.4*Math.min(1,sonneN/4));
  $('titre').querySelector('h1').style.transform=s?`translate(${Math.sin(T*113)*5*s}px,${Math.cos(T*91)*3*s}px) rotate(${Math.sin(T*83)*.5*s}deg)`:'';$('go').style.transform=s?`translate(${Math.sin(T*127)*3*s}px,0) rotate(${Math.sin(T*101)*1.1*s}deg)`:'';
  ondes.forEach((m,i)=>{const v=(u-i*.16)/.85;m.visible=v>0&&v<1;if(m.visible){m.scale.setScalar(.45+v*3.4);m.material.opacity=.6*(1-v)*(1-v)}})}
function finSonnerie(){sonne=false;ondes.forEach(m=>m.visible=false);$('titre').querySelector('h1').style.transform=$('go').style.transform='';navigator.vibrate?.(0);vibre=0;secousse=0;Son.eteindre()}
let moteur=false,attendu=false,touche=false;
function demarrer(){if(!pret)return;if(!moteur){if(!attendu){attendu=true;$('go').textContent='Encore un instant…';if(sonne)finSonnerie();else allumerSon()}return}
  tour++;touche=false;attente=[];$('heure').textContent='7\u00a0h.';if(sonne)finSonnerie();else if(!attendu){allumerSon();Son.eteindre()}attendu=false;Object.keys(Son.brut).forEach(k=>Son.decoder(k));plus(.5,()=>Son.dire('lundi'));
  if(MOBILE&&typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission().catch(()=>{});
  creerMonde();bande=[];prevus=0;ob?.vider();acBande=0;t=0;ruee=0;lent=1;cafeNiv=cafeBut=0;tj=0;phase='pluie';etat='jeu';un3d.visible=false;B.className='jeu';$('mot').textContent='';$('trier').tabIndex=-1;$('panneau').replaceChildren();$('fin').replaceChildren();$('fin').hidden=$('panneau').hidden=true;ecran('jeu',0)}
$('go').onclick=()=>{if(!attendu)(sonne?demarrer:sonner)()};
function tomberLampe(){lampe.tombe=true;lampe.b.setBodyType(R.RigidBodyType.Dynamic,true);lampe.b.applyImpulse({x:2.6*lampe.b.mass(),y:1.5*lampe.b.mass(),z:2*lampe.b.mass()},true);lampe.b.setAngvel({x:2.2,y:.6,z:-4.4},true);Son.choc(.5,1.6);secousse=1;chat.saut=1}
function viser(){ /* pendant la ruée, chaque message rejoint une place dans l'air, autour de la caméra */
  const h=Math.tan(cam.fov/2*Math.PI/180),n=cartes.length,g=.618034;
  cartes.forEach((c,i)=>{const u=(i*g)%1,v=(i*g*g*1.7+.13)%1;let X=(u*2-1)*1.12,Y=(v*2-1)*1.1;const pres=i%14===0,d=pres?ha(4,5):mix(5.4,14,Math.pow((i*.7548)%1,.62));
    {const r=Math.hypot(X,Y)||1,k=Math.max(1,(pres?1.02:d<8?.62:.3)/r);X*=k;Y*=k}
    c.but=V(X*h*cam.aspect*d,Y*h*d,-d).applyMatrix4(cam.matrixWorld);c.but.y=Math.max(c.but.y,-1.5);c.but.z=Math.max(c.but.z,-10);
    c.bq=cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(ha(-.55,.55),ha(-.7,.7),ha(-.5,.5))));c.c.setCollisionGroups(GROUPE(2,0));c.b.setGravityScale(0,true);c.ph=ha(0,9);c.raide=ha(3,6)})}
function physique(dt){
  for(const c of cartes){c.age+=dt;if(!c.solide&&c.age>.24&&phase==='pluie'){c.solide=true;c.c.setCollisionGroups(GROUPE(2,3))}}
  if(phase==='ruee')for(const c of cartes){const p=c.b.translation(),v=c.b.linvel(),k=c.raide*lisse(ruee/.8),am=Math.exp(-3.2*dt*lisse(ruee/.8)),r=(1-ruee/ERUPTION)*26;
    A.set((c.but.x-p.x)*k,(c.but.y-p.y)*k,(c.but.z-p.z)*k);const tx=-(p.z-1)*.12*r,tz=(p.x-.3)*.12*r;
    c.b.setLinvel({x:v.x*am+(A.x+tx)*dt*3,y:v.y*am+(A.y+r*.35)*dt*3,z:v.z*am+(A.z+tz)*dt*3},true);
    const q=c.b.rotation();Q.set(q.x,q.y,q.z,q.w).invert();Q2.copy(c.bq).multiply(Q);if(Q2.w<0)Q2.set(-Q2.x,-Q2.y,-Q2.z,-Q2.w);const an=2*Math.acos(borne(Q2.w,-1,1)),s=Math.sin(an/2)||1,w=c.b.angvel(),e=borne(dt*4*ruee/ERUPTION);
    c.b.setAngvel({x:mix(w.x,Q2.x/s*an*3,e),y:mix(w.y,Q2.y/s*an*3,e),z:mix(w.z,Q2.z/s*an*3,e)},true)}
  const p=borne((t-.7)/DUREE);marée.setNextKinematicTranslation({x:0,y:mix(-6,-1.75,lisse((p-.35)/.65)),z:0});
  monde.timestep=dt;monde.step(file);
  file.drainCollisionEvents((a,b,d)=>{if(!d||phase!=='pluie'||T-dernierChoc<.055)return;const c=monde.getCollider(a)?.parent(),e=monde.getCollider(b)?.parent();let f=0,x=0;for(const o of[c,e])if(o?.isDynamic()){const v=o.linvel(),n=Math.hypot(v.x,v.y,v.z);if(n>f){f=n;x=o.translation().x}}
    if(f>5){dernierChoc=T;const n=borne(f/22);Son.choc(borne(x/6,-.8,.8),n*(1-.4*borne(cartes.length/N)));secousse=Math.min(1,secousse+.1*n)}})}
function respirer(){etat='calme';calmeT=0;finBande=bande.length-1;Son.silence();navigator.vibrate?.(0);B.className='calme';$('mot').setAttribute('aria-label','Respirez.');$('mot').replaceChildren(...[...'Respirez.'].map((c,i)=>{const s=el('span',{className:'mo',textContent:c});s.style.animationDelay=(1.35+i*.085)+'s';return s}));plus(1.5,()=>Son.dire('respirez'));document.title='Respirez.';ecran('noir');
  plus(3.6,async()=>{const n=tour;await suite;if(etat!=='calme'||n!==tour)return;B.classList.add('choix');$('trier').tabIndex=0;$('trier').focus({preventScroll:true})})}
$('trier').onclick=()=>{if(etat!=='calme'||!B.classList.contains('choix'))return;etat='retour';tr=0;visN=cartes.length;B.className='retour';$('trier').tabIndex=-1;Son.aspire(RETOUR)};
function rembobiner(dt){tr+=dt;const u=borne(tr/RETOUR),s=finBande*(1-(u<.5?.5*Math.pow(2*u,2.4):1-.5*Math.pow(2-2*u,1.35))),i=Math.floor(s),a=bande[i],b=bande[Math.min(finBande,i+1)],f=s-i;poser(a,b,f);
  const n=a[8];if(n<visN){impulsion=1;const x=1-n/cartes.length;for(let k=Math.floor(visN/5);k>Math.floor(n/5);k--)Son.avale(x,ha(-.5,.5));visN=n;ecran('jeu',n)}
  secousse=DOUX?0:.12*Math.sin(u*Math.PI);if(u>=1){tas.count=0;etat='matin';B.className='matin';lampe.w=1;ecran('noir');plus(.55,matin)}}
function poser(a,b,f){lampe.w=mix(a[7],b[7],f);placerLampe(a,b,f);const n=a[8];tas.count=n;
  for(let i=0;i<n;i++){const o=9+i*8;lit(a,b,f,o);const s=mix(a[o+7],b[o+7],f);M4.compose(A,Q,S3.setScalar(s));tas.setMatrixAt(i,M4)}tas.instanceMatrix.needsUpdate=true}
function lit(a,b,f,o){A.set(mix(a[o],b[o],f),mix(a[o+1],b[o+1],f),mix(a[o+2],b[o+2],f));Q.set(a[o+3],a[o+4],a[o+5],a[o+6]);Q2.set(b[o+3],b[o+4],b[o+5],b[o+6]);Q.slerp(Q2,f)}
const MP=new THREE.Matrix4();
function placerLampe(a,b,f){lit(a,b,f,0);lampe.m.matrix.compose(A,Q,U1).multiply(MP.makeTranslation(-lampe.c.x,-lampe.c.y,-lampe.c.z));lampe.m.matrixWorldNeedsUpdate=true;lum.lampe.position.set(0,.3,0).applyQuaternion(Q).add(A)}

/* ---------- Le matin ---------- */
const DECISIONS=[
 {q:'Mme Martin attend *son devis.*',p:'Il est prêt, à vos tarifs habituels.',c:['Envoyer','Le relire d’abord'],r:['C’est envoyé.','Il vous attend dans vos brouillons.']},
 {q:'Sarah voudrait partir *du 12 au 16.*',p:'Personne d’autre n’est absent cette semaine-là.',c:['Accepter','En parler avec elle'],r:['Sarah est prévenue.','Un moment est réservé avec elle.']},
 {q:'La machine 2 est *en panne.*',p:'Un réparateur est disponible ce matin.',c:['Le faire venir','Appeler Karim'],r:['Il est en route.','Karim attend votre appel.']}];
let ob=null,vol=-1,volA=V(0,0,0);
function matin(){tj=1e-6;Son.aurore();document.title='(1) Lundi, 7 h';
  plus(2.1,()=>{ecran('un',1);impulsion=1;Son.accord(0);vol=0;un3d.visible=true});
  plus(3.7,()=>{Son.dire('lu',.25);const p=$('panneau');p.hidden=false;page('Votre assistant','1 message',`J’ai lu vos ${cartes.length} messages. *Trois* ont besoin de vous.`,'Le reste est classé. Rien n’est parti sans votre accord.',[['Voir les trois',()=>decider(0)]],'lu')})}
function page(qui,ou,h,p,ch,voix){const z=el('div',{className:'ch'});let pris=false;ch.forEach(([t,fn])=>z.append(el('button',{textContent:t,onclick(){if(!pris){pris=true;fn()}}})));
  $('panneau').replaceChildren(el('div',{className:'qui'},el('span',{textContent:qui}),el('span',{textContent:ou})),el('div',{className:'entre'},el('h2',{},...mots(h,duree(voix),.25)),el('p',{textContent:p}),z));plus(.6,()=>z.isConnected&&z.firstChild.focus({preventScroll:true}))}
function decider(i){const D=DECISIONS[i];Son.dire('q'+i,.2);ob?.entrer(i);Son.jaillir();impulsion=1;vibre=.25;if(i===0)Son.accord(0);
  page('Votre assistant',`${i+1} sur 3`,D.q,D.p,D.c.map((t,k)=>[t,()=>{Son.accord(i);cafeBut=(i+1)/3;ob?.choisir(k);if(k===0&&i<2)plus(i?.35:1,()=>Son.envol(-.3));if(k===0&&i===2)plus(.35,()=>Son.moteur());Son.dire(`r${i}${k}`,.1);const P=$('panneau');P.querySelector('p').className='rep';P.querySelector('p').replaceChildren(...mots(D.r[k],duree(`r${i}${k}`),.05));P.querySelector('.ch').style.visibility='hidden';
    plus(2,()=>{if(i<2)return decider(i+1);P.classList.add('parti');plus(.6,()=>{P.hidden=true;P.classList.remove('parti');cafe()})})}]),'q'+i)}
function cafe(){etat='fin';ob?.feter();finT=0;Son.cafe();plus(2.2,()=>Son.ronron(9,.22));document.title='Bon café.';ecran('tard');impulsion=1;plus(.4,()=>Son.dire('quatre'));plus(4,()=>Son.dire('cafe'));plus(7.7,()=>Son.dire('fin'));B.className='matin fin';const f=$('fin');f.hidden=false;f.replaceChildren(el('div',{className:'entre'},el('h2',{},...mots('Lundi, *7\u00a0h\u00a004.*',duree('quatre'),.3))));
  plus(3.7,()=>f.replaceChildren(el('div',{className:'entre'},el('h2',{},...mots('C’est tout. *Bon café.*',duree('cafe'),.3)))));
  plus(7.3,()=>f.replaceChildren(el('div',{className:'entre'},el('h2',{className:'q'},...mots('Et si *vos matins* ressemblaient à ça\u00a0?',duree('fin'),.4)),
    el('div',{className:'ac'},el('a',{href:'https://axem-ia.fr',target:'_blank',rel:'noopener',textContent:'Parler à AXEM IA'}),el('button',{textContent:'Revivre ce lundi',onclick:demarrer})),
    el('div',{className:'sig'},el('img',{src:ici('logo-axem-ia-encre.png'),alt:'AXEM IA',width:96,height:27}),el('a',{href:'etapes.html',textContent:'Comment je l’ai fait'})))))}

/* ---------- Regard : souris, doigt ou inclinaison du téléphone ---------- */
let rx=0,ry=0,sx=0,sy=0,zoom=1,lx=0,ly=0,ref=null,versTasse=0;
addEventListener('pointermove',e=>{rx=e.clientX/innerWidth*2-1;ry=e.clientY/innerHeight*2-1});
addEventListener('deviceorientation',e=>{if(e.gamma==null)return;ref??=[e.gamma,e.beta];rx=borne((e.gamma-ref[0])/22,-1,1);ry=borne((e.beta-ref[1])/22,-1,1)});
function filmer(dt){const k=1-Math.exp(-dt*(etat==='calme'?2.2:3.5));sx+=(rx-sx)*k;sy+=(ry-sy)*k;
  const pluie=phase==='pluie'&&etat==='jeu',x=borne(t/7);const bz=etat==='jeu'?(pluie?mix(.74,1,lisse(x)):1):etat==='retour'?mix(1,.86,lisse(tr/RETOUR)):etat==='fin'?(format==='portrait'?.6:.88):etat==='matin'?mix(.86,1,lisse(tj/4)):1;
  zoom+=(bz-zoom)*(1-Math.exp(-dt*2.4));versTasse+=((etat==='fin'&&format==='portrait'?1:0)-versTasse)*(1-Math.exp(-dt*1.8));const bas=(1-zoom)*(etat==='fin'?(format==='portrait'?0:1):5);
  const am=etat==='calme'?.85*lisse(calmeT/2)+.3:.3,ox=sx*am+Math.sin(T*.31)*.06,oy=-sy*am*.55+Math.sin(T*.23)*.04,s=DOUX?0:secousse;
  cam.position.set(P0.x+ox,P0.y+oy,P0.z-(etat==='calme'?.25*lisse(calmeT/6):0));
  cam.lookAt(C0.x+ox*.35+Math.sin(T*71)*s*.06,C0.y+oy*.3-bas+Math.cos(T*83)*s*.06,C0.z);
  if(versTasse>.001){A.set(0,0,-1).applyQuaternion(cam.quaternion).multiplyScalar(10).add(cam.position).lerp(U0.set(-1.4+ox*.35,-1.9,-.8),lisse(versTasse));cam.lookAt(A)}
  const f=fovBase*zoom;if(Math.abs(cam.fov-f)>.001){cam.fov=f;cam.updateProjectionMatrix()}cam.updateMatrixWorld()}

function pas(dt){T+=dt;uT.value=T;
  for(let i=attente.length-1;i>=0;i--){const a=attente[i];if(a.n!==tour)attente.splice(i,1);else if(T>=a.t){attente.splice(i,1);a.fn()}}
  if(sonne)sonnerie(dt);
  if(etat==='jeu'){
    if(phase==='pluie'){t+=dt;$('indice').classList.toggle('la',t>3.2&&t<11&&!touche);const p=borne((t-.7)/DUREE);let g=0;while(t>.7&&g++<6&&prevus<N&&prevus/N<=Math.pow(p,2.1)){prevus++;naitre()}
      if(!lampe.tombe&&p>.5)tomberLampe();Son.tension(borne(p*.95));if(p>=1){phase='ruee';ruee=0;viser();Son.souffle(Son.a.currentTime,ERUPTION,.28,160,2600,Son.bus,.7)}}
    else{ruee+=dt;secousse=Math.max(secousse,.8*lisse(ruee));Son.tension(1);if(ruee>=ERUPTION)respirer()}
    if(lampe.tombe){lampe.age=(lampe.age||0)+dt;lampe.w=lampe.age>1.5?.0:(Math.sin(lampe.age*47)+Math.sin(lampe.age*31)>-.4?1:.12)*(1-lampe.age/2)}else lampe.age=0;
    physique(dt);acBande+=dt;if(acBande>=PASB||etat==='calme'){acBande%=PASB;enregistrer();if(etat==='calme')finBande=bande.length-1}
    const a=[...'xyz'].map(k=>lampe.b.translation()[k]),q=lampe.b.rotation(),L=[...a,q.x,q.y,q.z,q.w];placerLampe(L,L,0);
    tas.count=cartes.length;cartes.forEach((c,i)=>{const p=c.b.translation(),q=c.b.rotation();M4.compose(A.set(p.x,p.y,p.z),Q.set(q.x,q.y,q.z,q.w),S3.setScalar(grandeur(c.age)));tas.setMatrixAt(i,M4)});tas.instanceMatrix.needsUpdate=true}
  else if(etat==='calme'){calmeT+=dt;const a=bande[finBande],d=lisse(calmeT/3)*(DOUX?0:.07);for(let i=0;i<a[8];i++){const o=9+i*8,h=cartes[i].ph;A.set(a[o]+Math.sin(T*.5+h)*d,a[o+1]+Math.sin(T*.42+h*2)*d,a[o+2]);Q.set(a[o+3],a[o+4],a[o+5],a[o+6]);M4.compose(A,Q,S3.setScalar(a[o+7]));tas.setMatrixAt(i,M4)}tas.instanceMatrix.needsUpdate=true}
  else if(etat==='retour')rembobiner(dt);
  if(tj>0)tj+=dt;
  /* lumières */
  impulsion*=Math.exp(-dt*5);vibre=Math.max(0,vibre-dt);secousse*=Math.exp(-dt*5);
  const j=lisse(tj/3.6),calme=etat==='calme'?lisse(calmeT/3):0,allume=vuEcran.startsWith('noir')?0:1;
  poids.value.set((1-j)*(1.25+.6*calme),lampe.w*(1-lisse(tj/1.6)),allume*(1-j)*(.22+.55*impulsion),j*1.22);uBrise.value=mix(.35,1,j);
  lum.ciel.intensity=mix(1.5+1.1*calme,2.6,j);lum.ciel.color.setHex(0x7f92e0).lerp(new THREE.Color(0xfff0dc),j);
  lum.fen.intensity=mix(1.6,4.5,j);lum.fen.color.setHex(0x8fa6ff).lerp(new THREE.Color(0xffc98a),j);lum.face.intensity=mix(1.9+1.5*calme,2.2,j);lum.face.color.setHex(0xfff1e2).lerp(new THREE.Color(0xfff2e0),j);
  lum.lampe.intensity=26*lampe.w*(1-lisse(tj/1.6));lum.tel.intensity=allume*(1-j)*(3+16*impulsion);
  /* téléphone */
  const am=DOUX?0:borne(vibre*5)*(etat==='retour'?0:1),bx=Math.sin(T*118)*.018*am,ba=Math.sin(T*97)*.02*am;MP.makeRotationY(ba).setPosition(PT.x+bx,sonne?Math.abs(Math.sin(T*61))*.045*am:0,PT.z);telM.matrix.copy(MP).multiply(M4.makeTranslation(-PT.x,0,-PT.z));telM.matrixWorldNeedsUpdate=true;ecranM.matrix.copy(telM.matrix);ecranM.matrixWorldNeedsUpdate=true;
  /* matin */
  cafeNiv+=(cafeBut-cafeNiv)*(1-Math.exp(-dt*2.2));tasseCafe.visible=cafeNiv>.01;tasseCafe.position.y=mix(.12,.8,cafeNiv);vapeur.material.uniforms.f.value=.95*lisse((cafeNiv-.25)/.7);vapeur.rotation.y=Math.atan2(cam.position.x+1.75,cam.position.z-.35);
  poussiere.material.uniforms.f.value=.42*j;poussiere.visible=j>0;poussiere.material.uniforms.s.value=innerHeight*dpr/800;
  if(vol>=0){vol+=dt/1.6;const u=lisse(vol);const mob=innerWidth/innerHeight<1;{const W=innerWidth,l=Math.min(500,W-32),d=borne(W*.06,20,110);A.set(mob?0:1-2*(d+l/2)/W,mob?-.42:0,.5)}A.unproject(cam).sub(cam.position).normalize().multiplyScalar(4.2).add(cam.position);
    un3d.position.lerpVectors(PT,A,u);un3d.position.y+=Math.sin(u*Math.PI)*1.1;Q.setFromEuler(new THREE.Euler(-1.5,0,-.16));un3d.quaternion.copy(Q).slerp(cam.quaternion,lisse(vol*1.15));if(!DOUX)un3d.rotateY(Math.PI*2*lisse(vol));un3d.scale.setScalar(mix(.35,.95,u));un3d.material.opacity=1-lisse((vol-1.02)/.14);if(vol>1.2){vol=-1;un3d.visible=false}}
  animerChat(dt);filmer(dt);ob?.pas(dt,T,cam,innerWidth,innerHeight)}

/* ---------- Boucle et qualité automatique ---------- */
let avant=0,moy=16,nb=0;
function boucle(now){const reel=(now-avant)/1000;avant=now;if(reel<.4){moy+=(reel*1000-moy)*.06;if(++nb>45&&moy>27&&dpr>.6){dpr=Math.max(.6,dpr*.82);nb=0;moy=20;taille()}}
  pas(Math.min(reel,1/28));rendu.render(scene,cam);requestAnimationFrame(boucle)}
$('son').onclick=()=>{Son.on=!Son.on;$('son').textContent=Son.on?'Couper le son':'Remettre le son';if(Son.a)Son.out.gain.setTargetAtTime(Son.on?1:0,Son.a.currentTime,.02)};
addEventListener('visibilitychange',()=>{if(Son.a&&(sonne||etat!=='titre'))document.hidden?Son.a.suspend():Son.a.resume()});

/* le moteur physique, compressé ; version simple pour les vieux navigateurs */
globalThis.rapierWasm=async()=>{const lire=async n=>{const r=await fetch(ici('vendor/'+n));if(!r.ok)throw Error(n);return r};
  if('DecompressionStream'in self)try{return await new Response((await lire('rapier.bin')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}catch{}
  return(await lire('rapier.wasm')).arrayBuffer()};
/* tout ce qui n'est pas visible au début arrive pendant que l'écran titre est déjà là */
let finSuite;const suite=new Promise(r=>finSuite=r);
const redire=async(f,n=3)=>{try{return await f()}catch(e){if(n<=1)throw e;await new Promise(r=>setTimeout(r,900));return redire(f,n-1)}};
async function charger2(){const m=R.init().then(()=>{creerMonde();moteur=true;if(attendu)demarrer()});Son.charger();
  await m;suiteOK=true;await Promise.allSettled([matinDe(format),monterChat('dort'),redire(()=>formes('objets.glb')).then(o=>{ob=new Objets(scene,o,PT,DOUX,rendu)})]);
  await rendu.compileAsync(scene,cam);finSuite()}

(async()=>{
  prechauffer();
  const j=f=>fetch(ici(f)).then(r=>{if(!r.ok)throw Error(f);return r.json()});
  const polices=Promise.race([Promise.all(['800 60px Fraunces','500 30px "Instrument Sans"','600 30px "Instrument Sans"'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,4000))]).catch(()=>{});
  [CAM,ECH,G]=await Promise.all([j('camera.json'),j('lumieres/echelles.json'),formes(),polices]);
  P0=V(CAM.pos[0],CAM.pos[2],-CAM.pos[1]);C0=V(CAM.cible[0],CAM.cible[2],-CAM.cible[1]);
  monter();lampe.tombe=false;lampe.w=1;ecran('veille');const L=[lampe.c.x,lampe.c.y,lampe.c.z,0,0,0,1];placerLampe(L,L,0);await Promise.all([taille(),monterChat()]);addEventListener('resize',taille);
  filmer(1);await rendu.compileAsync(scene,cam);pret=true;$('go').disabled=false;$('go').textContent='Commencer, avec le son';B.className='titre';performance.mark('pret');
  const s=charger2().then(()=>performance.mark('complet'));s.catch(e=>{console.error(e);if(!TEST)location.replace('etape-2.html')});if(TEST||location.search.includes('mesure'))await s;
  if(TEST||location.search.includes('mesure'))window.film={pas,rendre:()=>rendu.render(scene,cam),avance(s,d=1/60){for(let k=0;k<s/d;k++)pas(d);rendu.render(scene,cam);return this.etat()},etat:()=>({etat,phase,t:+t.toFixed(2),n:cartes.length,dpr,moy:+moy.toFixed(1),bande:bande.length,format,lampe:lampe.tombe}),scene,cam,demarrer,rendu,poids,lum,Son,chat,sonner,get ob(){return ob}};
  if(!TEST)requestAnimationFrame(n=>{avant=n;boucle(n)});else rendu.render(scene,cam)
})().catch(e=>{console.error(e);if(!TEST)location.replace('etape-2.html')});
