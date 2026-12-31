/* Matières des objets : papier, coque laquée, acier, cuir. Tout est dessiné ou calculé ici. */
import * as THREE from './vendor/three.module.js';
const toile=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const grain=(fin,rayures)=>{const t=toile(256,256,(g,w,h)=>{const d=g.createImageData(w,h);for(let y=0;y<h;y++){let l=0;for(let x=0;x<w;x++){l=rayures?l*.94+(Math.random()-.5)*26:(Math.random()-.5)*fin;const v=128+l,i=(y*w+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}}g.putImageData(d,0,0)});t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
const F='Fraunces,Georgia,serif',S='"Instrument Sans",sans-serif',E='#14171f',B='#2349ff',C='#fffdf6';
/* un petit studio photo : c'est lui qu'on voit dans les reflets */
function studio(rendu){const s=new THREE.Scene(),k=(c,f,x,y,z,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(f),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30,24,12),new THREE.MeshBasicMaterial({color:0x6f6a72,side:THREE.BackSide})));
  k(0xffe2b8,7,9,7,3,6,9);k(0xffffff,3.5,-7,8,7,7,3);k(0xb9c8ff,2.2,-10,1,2,3,9);k(0xffffff,2.4,0,2,12,1.4,8);k(0x2a1c18,1,0,-9,0,30,30);
  const p=new THREE.PMREMGenerator(rendu),t=p.fromScene(s,.03).texture;p.dispose();return t}
const vif=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','{vec3 c=gl_FragColor.rgb*.92;gl_FragColor.rgb=mix(c,1.-(1.-.62)*exp(-(c-.62)/(1.-.62)),step(.62,c));}')};return m};
export function matieres(rendu){const env=studio(rendu),bp=grain(60),bc=grain(90),br=grain(0,1);
  const n=(o)=>vif(new THREE.MeshPhysicalMaterial({envMap:env,envMapIntensity:.55,side:THREE.DoubleSide,...o}));
  const papier=(color,o={})=>n({color,roughness:.82,bumpMap:bp,bumpScale:.35,envMapIntensity:.4,...o}),imprime=(map,o={})=>papier(0xffffff,{map,bumpMap:null,...o});
  const rayures=toile(256,256,(g,w,h)=>{g.fillStyle='#eef1ff';g.fillRect(0,0,w,h);g.strokeStyle='#7f97ff';g.lineWidth=9;for(let i=-w;i<w*2;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke()}});
  const devis=toile(1024,948,(g,w,h)=>{g.fillStyle=C;g.fillRect(0,0,w,h);g.fillStyle=B;g.fillRect(70,64,58,58);g.fillStyle=E;g.font=`800 104px ${F}`;g.fillText('Devis',160,128);g.font=`600 40px ${S}`;g.textAlign='right';g.fillText('Mme Martin',954,112);g.textAlign='left';g.fillStyle=B;g.fillRect(70,176,884,6);
    [['Pièces',620],['Main-d’œuvre',560],['Livraison',430]].forEach(([t,l],i)=>{const y=262+i*92;g.fillStyle=E;g.font=`500 42px ${S}`;g.fillText(t,70,y);g.fillStyle='#d9d4c4';g.fillRect(430,y-22,l-230,14);g.fillStyle='#8d8878';g.fillRect(854,y-26,100,20);g.fillStyle='#e9e4d5';g.fillRect(70,y+30,884,3)});
    g.fillStyle=B;g.beginPath();g.roundRect(590,548,364,110,22);g.fill();g.fillStyle='#fff';g.font=`600 46px ${S}`;g.fillText('Total',624,618);g.fillRect(800,592,118,24)});
  const mois=toile(1024,910,(g,w,h)=>{g.fillStyle=C;g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';['L','M','M','J','V'].forEach((t,c)=>{g.fillStyle='#8d8878';g.font=`600 38px ${S}`;g.fillText(t,(-.48+.24*c)/1.35*w+w/2,190)});
    for(let l=0;l<4;l++)for(let c=0;c<5;c++){const x=(-.48+.24*c)/1.35*w+w/2,y=(.54-(.2-.21*l))/1.2*h;g.fillStyle=E;g.font=`500 74px ${F}`;g.fillText(String(5+7*l+c),x,y)}});
  const tete=toile(1024,228,(g,w,h)=>{g.fillStyle='#ff8a3c';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=`800 104px ${F}`;g.fillText('Congés',w/2,h*.62)});
  const jour=i=>toile(256,230,(g,w,h)=>{g.fillStyle=B;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=`800 136px ${F}`;g.fillText(String(12+i),w/2,h*.54)});
  const soleil=toile(256,256,(g,w,h)=>{g.fillStyle='#ffd9a8';g.fillRect(0,0,w,h);g.fillStyle='#ff8a3c';g.beginPath();g.arc(128,138,56,0,7);g.fill();g.strokeStyle='#ff8a3c';g.lineWidth=11;g.lineCap='round';for(let a=Math.PI;a<6.4;a+=Math.PI/6){g.beginPath();g.moveTo(128+74*Math.cos(a),138+74*Math.sin(a));g.lineTo(128+94*Math.cos(a),138+94*Math.sin(a));g.stroke()}g.fillStyle=B;g.fillRect(0,150,w,h);g.strokeStyle='#fff';g.lineWidth=8;for(const y of[178,208]){g.beginPath();for(let x=20;x<=236;x+=4)g.lineTo(x,y+7*Math.sin(x*.09));g.stroke()}});
  const etiq=toile(256,238,(g,w,h)=>{g.fillStyle='#e7a565';g.fillRect(0,0,w,h);g.fillStyle=C;g.beginPath();g.roundRect(28,84,200,120,14);g.fill();g.fillStyle=E;g.textAlign='center';g.font=`800 62px ${F}`;g.fillText('Sarah',128,164);g.beginPath();g.arc(128,40,15,0,7);g.fill()});
  const metal=(color,o={})=>n({color,metalness:1,roughness:.3,bumpMap:br,bumpScale:.12,envMapIntensity:1.05,...o});
  const M={papierbleu:papier(0x2349ff),papierbleu2:papier(0x3355ff),papierclair:papier(0x4d6bff),papierrayures:imprime(rayures),papier:papier(0xf1ecdd),devis:imprime(devis),cire:n({color:0xe0662a,roughness:.3,clearcoat:.7,clearcoatRoughness:.25}),
    coque:n({color:0x2146f5,roughness:.42,clearcoat:.9,clearcoatRoughness:.16,bumpMap:bc,bumpScale:.12,envMapIntensity:.7}),acier:metal(0xc9ced8),laiton:metal(0xe9b161,{roughness:.26}),chrome:metal(0xe4e8ef,{roughness:.16,bumpScale:.04}),
    cuir:n({color:0xb8662f,roughness:.55,bumpMap:bc,bumpScale:.7}),encre:n({color:0x1b1f2a,roughness:.5}),gomme:n({color:0xf07a2c,roughness:.6,bumpMap:bc,bumpScale:.4}),email:n({color:0x2146f5,roughness:.3,clearcoat:1,clearcoatRoughness:.09,envMapIntensity:.8}),
    etiquette:imprime(etiq),soleil:imprime(soleil,{roughness:.4,clearcoat:.5}),mois:imprime(mois),tete:imprime(tete,{roughness:.45,clearcoat:.4})};
  for(let i=0;i<5;i++)M['jour'+i]=imprime(jour(i),{roughness:.35,clearcoat:.8,clearcoatRoughness:.15});
  M.confetti=vif(new THREE.MeshStandardMaterial({roughness:.28,metalness:.45,envMap:env,envMapIntensity:1.2,side:THREE.DoubleSide}));return M}
/* image posée de face, tranche prise au bord ; motif répété pour les grains */
export function poserUV(g,plein){g.computeBoundingBox();const b=g.boundingBox,p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(plein){const f=n.getZ(i)>.35;u[i*2]=f?(x-b.min.x)/(b.max.x-b.min.x):.01;u[i*2+1]=f?(y-b.min.y)/(b.max.y-b.min.y):.012}
  else if(Math.abs(n.getX(i))>.7){u[i*2]=z*1.7;u[i*2+1]=y*1.7}else if(Math.abs(n.getY(i))>.7){u[i*2]=x*1.7;u[i*2+1]=z*1.7}else{u[i*2]=x*1.7;u[i*2+1]=y*1.7}}g.setAttribute('uv',new THREE.BufferAttribute(u,2))}
