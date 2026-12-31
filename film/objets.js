/* Les objets des trois décisions : ils sortent du téléphone, attendent, puis réagissent au choix. */
import * as THREE from './vendor/three.module.js';
import {matieres,poserUV} from './matieres.js?v=22';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),b01=v=>Math.max(0,Math.min(1,v)),lisse=u=>{u=b01(u);return u*u*(3-2*u)},ressort=u=>u<=0?0:u>=1?1:1-Math.pow(2,-9*u)*Math.cos(u*13);
const COUL={bleu:0x2349ff,bleuclair:0x6b88ff,creme:0xfaf6ea,encre:0x14171f,roux:0xe8893f,gris:0xc4bca8};
export class Objets{
  constructor(scene,G,depart,calme,rendu){this.scene=scene;this.dep=depart;this.calme=calme;this.i=-1;this.p={};this.g=[0,1,2].map(()=>{const g=new THREE.Group();g.visible=false;scene.add(g);return g});
    const mat=matieres(rendu);
    for(const n in G){const[o,q,c]=n.split('-');poserUV(G[n],!!mat[c].map&&c!=='papierrayures');const m=new THREE.Mesh(G[n],mat[c]);m.castShadow=m.receiveShadow=true;this.p[o+'-'+q]=m}
    const P=this.p,dans=(g,...L)=>L.forEach(n=>g.add(P[n]));
    this.rabat=new THREE.Group();this.rabat.position.set(0,.6,.09);this.rabat.add(P['devis-rabat']);this.feuille=new THREE.Group();dans(this.feuille,'devis-feuille');
    dans(this.g[0],'devis-dos','devis-doublure','devis-cotes','devis-poche','devis-sceau');this.g[0].add(this.rabat,this.feuille);
    this.valise=new THREE.Group();dans(this.valise,...Object.keys(P).filter(n=>n.startsWith('conges-')));this.cal=new THREE.Group();dans(this.cal,...Object.keys(P).filter(n=>/^calendrier-(?!j\d)/.test(n)));
    this.jours=[0,1,2,3,4].map(i=>{const m=P['calendrier-j'+i];m.position.set(-.48+.24*i,-.01,.06);this.cal.add(m);return m});this.g[1].add(this.valise,this.cal);
    P['machine-grand'].add(P['machine-moyeu'],P['machine-boulons']);P['machine-petit'].add(P['machine-bague']);P['machine-cle'].add(P['machine-manche']);dans(this.g[2],'machine-grand','machine-petit','machine-axe1','machine-axe2','machine-cle');const a=Math.PI/6,D=1.25,x0=-.42,y0=-.28;this.a0=7.5*Math.PI/180;
    P['machine-grand'].position.set(x0,y0,0);P['machine-axe1'].position.set(x0,y0,0);for(const n of['machine-petit','machine-axe2'])P[n].position.set(x0+D*Math.cos(a),y0+D*Math.sin(a),0);
    /* confettis */
    const N=this.N=130,geo=new THREE.PlaneGeometry(.15,.085);this.conf=new THREE.InstancedMesh(geo,mat.confetti,N);this.conf.frustumCulled=false;this.conf.visible=false;const cs=[COUL.bleu,COUL.bleuclair,COUL.creme,COUL.roux];
    this.grains=[...Array(N)].map((_,k)=>{this.conf.setColorAt(k,new THREE.Color(cs[k%4]));return{p:V(0,0,0),v:V(0,0,0),r:Math.random()*6,w:4+Math.random()*7,q:new THREE.Vector3().randomDirection()}});scene.add(this.conf);this.tc=-1;this.vh=V(0,0,0);this.A=V(0,0,0);this.pos=V(0,0,0);this.fen=V(.2,8.9,-12);this.loin=V(-3,17,-56)}
  vider(){this.i=-1;this.g.forEach(g=>g.visible=false);this.tc=-1;this.conf.visible=false}
  entrer(i){this.g.forEach((g,k)=>g.visible=k===i);this.i=i;this.t=0;this.ch=-1;this.sens=0;this.rot=0;this.vit=0}
  choisir(k){this.ch=k;this.t2=0;this.t0=this.t}
  feter(){this.tc=0;this.conf.visible=true;for(const c of this.grains){c.p.copy(this.dep);const a=Math.random()*6.283,r=1+Math.random()*3.6;c.v.set(Math.cos(a)*r,7+Math.random()*7,Math.sin(a)*r*.7-.6)}}
  /* place libre à l'écran, à gauche du panneau ou au-dessus de lui */
  viser(cam,W,H){const l=Math.min(500,W-32),h=Math.tan(cam.fov*Math.PI/360),d=6.4,u=2*d*h/H;let x,y,s,bas=H*.6;const[ht,pd]=[[1.72,.85],[1.5,1.05],[1.35,1.3]][this.i];
    if(W<H){x=W/2;y=H*.25;s=Math.min(1.1,W*.66*u/[2,2.65,2.35][this.i]);bas=(this.pan??=document.getElementById('panneau')).getBoundingClientRect().top-14||H*.5}else{const bord=W-Math.max(20,Math.min(110,W*.06))-l;const l3=[1.95,2.65,2.35][this.i];s=Math.min(1.02,bord*.56*u/l3);x=bord-Math.max(18,bord*.04)-l3*s/u/2;y=H*.32}
    /* l'objet entier reste à l'écran, avec une marge */const m=Math.max(14,H*.025);bas=Math.max(bas,H*.15);s=Math.min(s,(bas-m)*u/(ht+pd));y=Math.min(Math.max(y,m+ht*s/u),bas-pd*s/u);
    this.ech=s;this.vh.set((x/W*2-1)*h*cam.aspect*d,(1-y/H*2)*h*d,-d).applyMatrix4(cam.matrixWorld)}
  pas(dt,T,cam,W,H){
    if(this.tc>=0){this.tc+=dt;const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=V(1,1,1),f=1-lisse((this.tc-5.5)/2);for(let k=0;k<this.N;k++){const c=this.grains[k];c.v.y-=7.5*dt;const am=Math.exp(-dt*(c.v.y<0?2.6:.9));c.v.multiplyScalar(am);c.v.x+=Math.sin(T*2+c.r)*dt*1.2;c.p.addScaledVector(c.v,dt);if(c.p.y<.03&&Math.abs(c.p.x)<4.3&&c.p.z>-3&&c.p.z<2.5){c.p.y=.03;c.v.set(0,0,0)}else c.r+=c.w*dt;Q.setFromAxisAngle(c.q,c.r);if(c.p.y<=.03)Q.setFromAxisAngle(V(1,0,0),-1.57);M.compose(c.p,Q,S.setScalar(Math.max(.001,f)));this.conf.setMatrixAt(k,M)}this.conf.instanceMatrix.needsUpdate=true;if(f<=0){this.conf.visible=false;this.tc=-1}}
    if(this.i<0)return;const g=this.g[this.i],P=this.p;this.t+=dt;this.viser(cam,W,H);const t=this.t,e=this.calme?lisse(t/.6):ressort(t/1.15),c=this.ch>=0?(this.t2+=dt):-1;
    this.pos.lerpVectors(this.dep,this.vh,Math.min(1.06,e));this.pos.y+=Math.sin(b01(t/.7)*Math.PI)*.5+Math.sin(T*1.6)*.05;let ech=this.ech*Math.max(.02,e),ry=-.22+Math.sin(T*.9)*.16,rx=.06,rz=Math.sin(T*1.1)*.03;if(!this.calme)ry+=(1-lisse(t/1))*-6.283;
    /* gestes propres à chaque objet */
    let part=0,fen=this.ch===0&&this.i<2;
    if(this.i===0){const clos=this.ch===0?lisse(c/.35):0;this.feuille.position.y=(.05+.72*ressort((t-.45)/.8))*(1-clos)-.02*clos;const pli=this.ch===0?lisse((c-.25)/.35):0;this.rabat.rotation.x=Math.PI*pli;this.rabat.position.z=.09*pli;this.feuille.visible=P['devis-doublure'].visible=pli<.95;this.feuille.scale.set(1-.04*clos,1-.3*clos,1);P['devis-sceau'].scale.setScalar(Math.max(.001,this.ch===0?ressort((c-.55)/.45):0));P['devis-sceau'].position.z=.07;part=this.ch<0?0:this.ch===0?(c-.95)/1:(c-.25)/.8}
    if(this.i===1){this.valise.position.set(-.55,-.1,.2);this.valise.scale.setScalar(.92);this.cal.position.set(.62,.12,-.1);this.cal.rotation.y=-.12;this.jours.forEach((m,k)=>m.scale.setScalar(Math.max(.001,ressort((t-.9-k*.16)/.5))));part=this.ch<0?0:(c-.25)/1;if(this.ch===0){const h=lisse(c/.3);this.valise.rotation.z=.18*h;this.cal.scale.setScalar(Math.max(.001,1-lisse((c-.2)/.45)))}else{this.valise.rotation.z=0;this.cal.scale.setScalar(1)}}
    if(this.i===2){const marche=this.ch===0;if(marche&&c>.35)this.vit+=(5.5-this.vit)*(1-Math.exp(-dt*4));this.rot+=this.vit*dt;const bloque=marche&&c>.35?0:(T%1.3<.32?Math.sin(T*70)*.035:0);P['machine-grand'].rotation.z=this.rot+bloque;P['machine-petit'].rotation.z=this.a0-1.5*(this.rot+bloque*.6);const k=P['machine-cle'];k.scale.setScalar(.72);k.position.set(.72,-.55,.3);k.rotation.z=-.7+(marche?-.9*Math.sin(b01(c/.4)*Math.PI):0);part=this.ch<0?0:marche?(c-1.25)/.6:(c-.25)/.7}
    if(part>0){part=b01(part);if(fen){const u=part*part*(1.6-.6*part),k=1-u;this.A.copy(this.pos);if(u<.6){const q=u/.6;this.pos.lerpVectors(this.A,this.fen,q);this.pos.y+=Math.sin(q*Math.PI)*.8}else this.pos.lerpVectors(this.fen,this.loin,(u-.6)/.4);rz+=-.5*lisse(part*2);ry+=.5*part;ech*=.5+.5*k}else{const u=part*part;this.pos.lerp(this.dep,u);this.pos.y+=Math.sin(u*Math.PI)*.6;ech*=1-u*.97;ry+=u*5}if(part>=1)g.visible=false}
    g.position.copy(this.pos);g.scale.setScalar(ech);g.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)))}
}
