/* Bruitages synthétisés (Web Audio) : aucun fichier son à télécharger. M : couper */
const SON={
  ctx:null, sortie:null, fx:null, amb:null, bus:null, bruit:null, muet:false, attente:2,
  activer(){
    if(!this.ctx){
      const c=this.ctx=new (window.AudioContext||window.webkitAudioContext)();
      this.sortie=c.createGain();this.sortie.connect(c.destination);
      this.fx=c.createGain();this.amb=c.createGain();this.fx.connect(this.sortie);this.amb.connect(this.sortie);
      this.regler();
      this.bruit=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const d=this.bruit.getChannelData(0);
      for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    }
    if(this.ctx.state==='suspended')this.ctx.resume();
  },
  couper(){this.muet=!this.muet;this.regler()},
  regler(){
    if(!this.ctx)return;
    this.sortie.gain.value=this.muet?0:REGLAGES.general/100*.8;
    this.fx.gain.value=REGLAGES.bruitages/100;this.amb.gain.value=REGLAGES.ambiance/100;
  },
  env(source,duree,vol,quand,filtre){
    const c=this.ctx, t=c.currentTime+quand, v=c.createGain();
    v.gain.setValueAtTime(.0001,t);
    v.gain.exponentialRampToValueAtTime(vol,t+.01);
    v.gain.exponentialRampToValueAtTime(.0001,t+duree);
    if(filtre){source.connect(filtre);filtre.connect(v)}else source.connect(v);
    v.connect(this.bus||this.fx);source.start(t);source.stop(t+duree);
  },
  note(f1,f2,duree,type='square',vol=.2,quand=0){
    if(!this.ctx)return;
    const o=this.ctx.createOscillator(), t=this.ctx.currentTime+quand;
    o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+duree);
    this.env(o,duree,vol,quand);
  },
  souffle(f1,f2,duree,vol=.3){
    if(!this.ctx)return;
    const s=this.ctx.createBufferSource(), f=this.ctx.createBiquadFilter(), t=this.ctx.currentTime;
    s.buffer=this.bruit;f.type='bandpass';
    f.frequency.setValueAtTime(f1,t);f.frequency.exponentialRampToValueAtTime(f2,t+duree);
    this.env(s,duree,vol,0,f);
  },
  bois(){this.note(190,80,.1,'triangle',.5);this.souffle(700,250,.08,.4)},
  metal(){this.note(1900,1500,.12,'square',.12);this.note(2600,2300,.18,'triangle',.15);this.souffle(3000,1500,.05,.3)},
  epee(){this.souffle(600,3500,.18,.5)},
  impact(){this.souffle(900,200,.12,.7);this.note(180,70,.12)},
  mort(){this.note(500,60,.35,'sawtooth');this.souffle(1500,200,.3)},
  blesse(){this.note(300,90,.3,'sawtooth',.35)},
  pas(){this.souffle(400+Math.random()*250,200,.07,.18)},
  cle(){[880,1175,1568].forEach((f,i)=>this.note(f,f,.15,'square',.15,i*.09))},
  coeur(){[523,659,784].forEach((f,i)=>this.note(f,f,.22,'triangle',.3,i*.1))},
  porte(){this.note(110,55,.6,'sawtooth',.25);this.souffle(300,100,.6,.6)},
  salle(){this.souffle(200,900,.35,.25)},
  gagne(){[523,659,784,1047,784,1047].forEach((f,i)=>this.note(f,f,.25,'square',.2,i*.14))},
  perdu(){[392,330,262,196].forEach((f,i)=>this.note(f,f*.97,.4,'triangle',.35,i*.25))},
  ambiance(dt,donjon){ // oiseaux dehors, gouttes sous terre
    this.attente-=dt;
    if(this.attente>0)return;
    this.attente=1.5+Math.random()*3;
    this.bus=this.amb;
    if(donjon)this.note(1400,500,.12,'sine',.15);
    else for(let i=0;i<3;i++){const f=2200+Math.random()*900;this.note(f,f*1.3,.08,'sine',.06,i*.11)}
    this.bus=null;
  }
};
addEventListener('pointerdown',()=>SON.activer());
