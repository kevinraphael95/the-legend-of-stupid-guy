/* Une façon de se battre par boss. Étages : cyclope, crabe, encapuchonné, puis ça recommence */
function tirer(o,angle,vitesse=4,plus={}){
  salle.boules.push({x:o.x,y:o.y,dx:Math.cos(angle)*vitesse,dy:Math.sin(angle)*vitesse,...plus});
}
const anneau=(o,n,v)=>{for(let i=0;i<n;i++)tirer(o,i/n*6.283+o.graine,v);o.graine+=.4};
const vers=o=>Math.atan2(heros.y-o.y,heros.x-o.x);
/* avance et dit si le boss a été bloqué */
function avancer(o,dx,dy){
  const x=o.x, y=o.y;
  bouger(o,dx,dy);
  o.x=Math.max(1,Math.min(W-2,o.x));o.y=Math.max(1,Math.min(H-2,o.y));
  o.dx=dx;o.dy=dy;
  return Math.hypot(o.x-x,o.y-y)<Math.hypot(dx,dy)*.6;
}
const rage=()=>Math.min(1.6,1+etage*.08); // plus vif à chaque étage

const MOTIFS={
  // cyclope : approche, clignote, fonce, puis onde de choc
  charge(o,dt){
    o.etat||='approche';o.t-=dt;
    if(o.etat==='approche'){
      const a=vers(o);avancer(o,Math.cos(a)*1.4*dt,Math.sin(a)*1.4*dt);
      if(o.t<=0){o.etat='prepare';o.t=.8/rage();o.prepare=true}
    }else if(o.etat==='prepare'){
      if(o.t<=0){o.etat='fonce';o.t=1;o.prepare=false;o.angle=vers(o)}
    }else if(avancer(o,Math.cos(o.angle)*9*dt,Math.sin(o.angle)*9*dt)||o.t<=0){
      anneau(o,8+etage,4);FX.secousse=.35;SON.impact();
      o.etat='approche';o.t=1.8/rage();
    }
  },
  // crabe : va de côté en crachant une spirale, puis souffle un peu
  spirale(o,dt){
    o.sens||=1;
    if(avancer(o,o.sens*2.2*dt,0))o.sens*=-1;
    o.cycle=(o.cycle||0)+dt;
    if(o.cycle%4<2.5&&(o.tir-=dt)<=0){
      o.tir=.2/rage();o.graine+=.45;
      tirer(o,o.graine,3.5);tirer(o,o.graine+3.14,3.5);
    }
  },
  // encapuchonné : garde ses distances, tire en éventail et appelle des monstres
  invocation(o,dt){
    const a=vers(o), recule=proche(o,heros.x,heros.y,4);
    const cap=recule?a+3.14:a+1.57;
    if(avancer(o,Math.cos(cap)*1.6*dt,Math.sin(cap)*1.6*dt))o.graine+=.1;
    if((o.tir-=dt)<=0){o.tir=1.8/rage();for(const e of [-.3,0,.3])tirer(o,a+e,5)}
    o.appel=(o.appel??3)-dt;
    if(o.appel<=0){
      o.appel=6;
      if(salle.objets.filter(x=>x.type==='e').length<3)for(const d of [-1.5,1.5]){
        const m=creer(Math.max(1,Math.min(W-2,o.x+d)),o.y);
        salle.objets.push(m);FX.eclats(m.x,m.y,'#b98cff',20);
      }
    }
  },
  // marchand magicien : se téléporte, lance des orbes chercheuses et des runes au sol
  magie(o,dt){
    o.saut=(o.saut??2.5)-dt;o.rune=(o.rune??1.5)-dt;
    if(o.saut<=0){
      o.saut=3/rage();
      FX.eclats(o.x,o.y,'#c77dff',25,4);
      for(let i=0;i<30;i++){o.x=2+Math.random()*(W-5);o.y=2+Math.random()*(H-5);if(!proche(o,heros.x,heros.y,3.5))break}
      FX.eclats(o.x,o.y,'#c77dff',25,4);SON.porte();
      for(const e of [-1,1])tirer(o,vers(o)+e,3.2,{suit:2.2,couleur:'#b45cff'});
    }
    if(o.rune<=0){
      o.rune=3.5/rage();
      for(const [x,y] of [[0,0],[1.8,1.2],[-1.8,-1.2]])salle.zones.push({x:heros.x+x,y:heros.y+y,t:1.1});
    }
  }
};

function majProjectiles(dt){
  const h=heros;
  salle.boules=salle.boules.filter(b=>{
    if(b.suit>0){ // orbe chercheuse : tourne petit à petit vers le héros
      b.suit-=dt;
      const a=Math.atan2(h.y-b.y,h.x-b.x), v=Math.hypot(b.dx,b.dy), k=Math.min(1,dt*3);
      b.dx+=(Math.cos(a)*v-b.dx)*k;b.dy+=(Math.sin(a)*v-b.dy)*k;
    }
    b.x+=b.dx*dt;b.y+=b.dy*dt;
    if(proche(b,h.x,h.y,.45)){toucherHeros(b.dx*.1,b.dy*.1);return false}
    return b.x>.5&&b.x<W-1.5&&b.y>.5&&b.y<H-1.5;
  });
  salle.zones=salle.zones.filter(z=>{
    if((z.t-=dt)>0)return true;
    FX.eclats(z.x,z.y,'#c77dff',20,4);SON.impact();
    if(proche(z,h.x,h.y,.9))toucherHeros(0,0);
    return false;
  });
}
function dessinerZones(){
  for(const z of salle.zones){
    const x=z.x*T+T/2, y=z.y*T+T*.75;
    g.strokeStyle='#b45cff';g.lineWidth=4;g.fillStyle=`rgba(180,92,255,${.5*(1-z.t/1.1)})`;
    g.beginPath();g.ellipse(x,y,T*.8,T*.5,0,0,7);g.fill();g.stroke();
  }
}
