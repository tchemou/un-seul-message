/* Tous les sons sont fabriqués par le code : aucun fichier audio. */
export const Son={on:true,
 init(){const a=this.a=new(window.AudioContext||webkitAudioContext)(),c=a.createDynamicsCompressor();this.out=a.createGain();this.an=a.createAnalyser();
  c.threshold.value=-16;c.ratio.value=6;c.attack.value=.003;this.bus=a.createGain();this.bus.gain.value=.8;
  const n=a.sampleRate*2.4|0,ir=a.createBuffer(2,n,a.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}
  this.rev=a.createConvolver();this.rev.buffer=ir;const w=a.createGain();w.gain.value=.22;this.bus.connect(c);this.bus.connect(this.rev);this.rev.connect(w).connect(c);c.connect(this.out).connect(this.an).connect(a.destination);
  this.br=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=this.br.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  /* nappe de tension */
  this.f=a.createBiquadFilter();this.f.type='lowpass';this.f.frequency.value=90;this.f.Q.value=5;this.nap=a.createGain();this.nap.gain.value=0;
  this.osc=[55,55.4,82.6,116.5].map(h=>{const o=a.createOscillator();o.type='sawtooth';o.frequency.value=h;o.connect(this.f);o.start();return o});this.f.connect(this.nap).connect(this.bus)},
 env(v,d,t,at=.004){const g=this.a.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+d);return g},
 pan(p){const n=this.a.createStereoPanner?this.a.createStereoPanner():this.a.createGain();if(n.pan)n.pan.value=p;n.connect(this.bus);return n},
 cloche(h,t,d,v,to,r=3.5,i=1.6){const a=this.a,o=a.createOscillator(),m=a.createOscillator(),mg=a.createGain(),g=this.env(v,d,t);o.frequency.value=h;m.frequency.value=h*r;
  mg.gain.setValueAtTime(h*i,t);mg.gain.exponentialRampToValueAtTime(.01,t+d*.5);m.connect(mg).connect(o.frequency);o.connect(g).connect(to);o.start(t);m.start(t);o.stop(t+d);m.stop(t+d)},
 souffle(t,d,v,f0,f1,to,q=.8){const s=this.a.createBufferSource(),f=this.a.createBiquadFilter(),g=this.env(v,d,t,Math.min(.3,d*.35));s.buffer=this.br;s.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);s.connect(f).connect(g).connect(to);s.start(t);s.stop(t+d)},
 choc(p,force){const a=this.a,t=a.currentTime,to=this.pan(p),o=a.createOscillator(),g=this.env(.34*force,.17,t,.002);o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(46,t+.12);o.connect(g).connect(to);o.start(t);o.stop(t+.2);
  const s=a.createBufferSource(),f=a.createBiquadFilter(),h=this.env(.13*force,.06,t,.001);s.buffer=this.br;f.type='lowpass';f.frequency.value=1700;s.connect(f).connect(h).connect(to);s.start(t,Math.random()*.8);s.stop(t+.08)},
 vibre(p,v){const a=this.a,t=a.currentTime,to=this.pan(p);[0,.15].forEach(q=>{const o=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();o.type='sawtooth';o.frequency.value=152;f.type='lowpass';f.frequency.value=430;
  g.gain.setValueAtTime(0,t+q);g.gain.linearRampToValueAtTime(v,t+q+.012);g.gain.setValueAtTime(v,t+q+.09);g.gain.linearRampToValueAtTime(0,t+q+.12);o.connect(f).connect(g).connect(to);o.start(t+q);o.stop(t+q+.13)})},
 /* au début les notifications sont justes, puis de plus en plus fausses */
 notif(k,p,x){const t=this.a.currentTime,to=this.pan(p),faux=1+(Math.random()-.5)*.13*x*x,v=.13*(1-.5*x),G=[587.3,659.3,784,880,987.8,1174.7],n=i=>G[i%6]*faux;
  if(k===0){this.cloche(n(1),t,.5,v,to);this.cloche(n(4),t+.09,.7,v,to)}
  if(k===1)this.cloche(n(5),t,1,v*.8,to,2.76,1.1);
  if(k===2)[0,2,3].forEach((i,q)=>this.cloche(n(i),t+q*.065,.26,v,to,2,.8));
  if(k===3){this.cloche(n(3),t,.13,v,to,1,2);this.cloche(n(3),t+.13,.18,v,to,1,2)}
  if(k===4)this.vibre(p,.11)},
 tension(x){const t=this.a.currentTime;this.nap.gain.setTargetAtTime(.17*x*x,t,.25);this.f.frequency.setTargetAtTime(90+2300*x*x*x,t,.25);this.osc.forEach((o,i)=>o.detune.setTargetAtTime(x*x*(i%2?170:320),t,.3))},
 reveil(){const t=this.a.currentTime;this.cloche(440,t,.35,.1,this.bus,1,.5)},
 envol(p){const t=this.a.currentTime;this.souffle(t,.26,.2,700,3600,this.pan(p),1.2)},
 /* l'aspiration : un souffle qui monte, une gamme qui grimpe */
 aspire(d){const t=this.a.currentTime,s=this.a.createBufferSource(),f=this.a.createBiquadFilter(),g=this.a.createGain();s.buffer=this.br;s.loop=true;f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(180,t);f.frequency.exponentialRampToValueAtTime(5200,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+d*.92);g.gain.linearRampToValueAtTime(0,t+d);s.connect(f).connect(g).connect(this.bus);s.start(t);s.stop(t+d+.05);
  const o=this.a.createOscillator(),h=this.a.createGain();o.frequency.setValueAtTime(55,t);o.frequency.exponentialRampToValueAtTime(220,t+d);h.gain.setValueAtTime(.0001,t);h.gain.exponentialRampToValueAtTime(.16,t+d*.9);h.gain.linearRampToValueAtTime(0,t+d);o.connect(h).connect(this.bus);o.start(t);o.stop(t+d+.05)},
 avale(x,p){const G=[0,2,4,7,9],n=Math.floor(x*19),h=146.8*Math.pow(2,(G[n%5]+12*Math.floor(n/5))/12);this.cloche(h,this.a.currentTime,.3,.055,this.pan(p),2,.7)},
 aurore(){const a=this.a,t=a.currentTime,o=a.createOscillator(),g=this.env(.42,1.3,t,.004);o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(36,t+.6);o.connect(g).connect(this.bus);o.start(t);o.stop(t+1.4);
  [293.7,440,587.3,740,1108.7].forEach((h,i)=>this.cloche(h,t+.05+i*.075,3.4,.075,this.bus,2,.5));this.souffle(t,1.6,.1,3000,500,this.bus,.5);for(let k=0;k<5;k++)this.oiseau(t+2+k*3.1+Math.random()*1.4)},
 oiseau(t){const to=this.pan(Math.random()*1.4-.7),b=2300+Math.random()*900;for(let k=0;k<2+Math.random()*3;k++){const o=this.a.createOscillator(),q=t+k*.13,g=this.env(.016,.1,q,.015);o.frequency.setValueAtTime(b,q);o.frequency.exponentialRampToValueAtTime(b*(k%2?.8:1.35),q+.08);o.connect(g).connect(to);o.start(q);o.stop(q+.12)}},
 accord(i){const t=this.a.currentTime;[[293.7,370,440],[329.6,392,493.9],[277.2,440,659.3]][i].forEach((h,k)=>this.cloche(h,t+k*.05,1.5,.085,this.bus,2,.6))},
 cafe(){const t=this.a.currentTime;this.cloche(2490,t,.5,.06,this.bus,1.51,.8);this.cloche(2960,t+.16,.8,.04,this.bus,1.51,.8);[146.8,293.7,440,554.4,740].forEach((h,i)=>this.cloche(h,t+.5+i*.11,4,.075,this.bus,2,.4))},
 /* le ronron : un souffle grave haché 25 fois par seconde, qui suit la respiration */
 ronron(d,v){const a=this.a;if(!a)return;const t=a.currentTime,s=a.createBufferSource(),f=a.createBiquadFilter(),h=a.createGain(),l=a.createOscillator(),lg=a.createGain(),r=a.createGain(),b=a.createOscillator(),bg=a.createGain(),g=a.createGain();
  s.buffer=this.br;s.loop=true;f.type='lowpass';f.frequency.value=260;f.Q.value=1.2;l.type='sawtooth';l.frequency.value=25;h.gain.value=.5;lg.gain.value=.5;l.connect(lg).connect(h.gain);r.gain.value=.65;b.frequency.value=.55;bg.gain.value=.35;b.connect(bg).connect(r.gain);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.4);g.gain.setValueAtTime(v,t+d-1);g.gain.linearRampToValueAtTime(0,t+d);s.connect(f).connect(h).connect(r).connect(g).connect(this.pan(-.45));[s,l,b].forEach(o=>{o.start(t);o.stop(t+d)})},
 silence(){const a=this.a,t=a.currentTime;this.nap.gain.cancelScheduledValues(t);this.nap.gain.setTargetAtTime(0,t,.012);this.bus.gain.setTargetAtTime(0,t,.014);
  const b=this.bus=a.createGain();b.gain.value=.8;b.connect(this.rev);b.connect(this.out);
  this.souffle(t+.9,2.6,.1,320,900,b,.6);[146.8,220,293.7,370,554.4].forEach((h,i)=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=h;g.gain.setValueAtTime(0,t+1+i*.22);g.gain.linearRampToValueAtTime(.055,t+3.2+i*.22);g.gain.linearRampToValueAtTime(0,t+10);o.connect(g).connect(b);o.start(t+1);o.stop(t+10.1)})}
};
