/* Rendu et animations. Images Kenney (CC0) : 12 tuiles de 16 px par ligne */
const VILLE=new Image(), DONJON=new Image();
VILLE.src='assets/tilemap_town_packed.png';
DONJON.src='assets/tilemap_dungeon_packed.png';
const ENNEMIS=[108,121,122,120]; // gelée, fantôme, araignée, chauve-souris

const FX={
  temps:0, secousse:0, fondu:0, parts:[], glisse:null,
  glisser(dx,dy){
    scene(false);
    const image=document.createElement('canvas');image.width=W*T;image.height=H*T;
    image.getContext('2d').drawImage(g.canvas,0,0);
    this.glisse={dx,dy,image,p:0};
  },
  eclats(x,y,couleur,n=8,force=3){
    for(let i=0;i<n;i++){
      const a=Math.random()*7, v=Math.random()*force;
      this.parts.push({x,y,z:.3,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.5,vz:1+Math.random()*2,vie:.5,couleur});
    }
  },
  maj(dt){
    this.temps+=dt;
    if(this.glisse&&(this.glisse.p+=dt/.6)>=1)this.glisse=null;
    this.secousse=Math.max(0,this.secousse-dt);this.fondu=Math.max(0,this.fondu-dt*3);
    for(const p of this.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=Math.max(0,p.z+p.vz*dt);p.vz-=9*dt;p.vie-=dt}
    this.parts=this.parts.filter(p=>p.vie>0);
  }
};

const hasard=(x,y)=>((x*374761+y*668265)^(x*y*1274))>>>0;

function ombre(x,y,l,a=.3){
  g.fillStyle=`rgba(0,0,0,${a})`;
  g.beginPath();g.ellipse(x,y,l,l*.38,0,0,7);g.fill();
}
/* (x,y) = point au sol, au milieu des pieds */
function sprite(img,n,x,y,{l=T,h=T,sx=1,sy=1,angle=0,miroir=false,alpha=1,eclat=false}={}){
  g.save();
  g.translate(x,y);g.rotate(angle);g.scale(miroir?-sx:sx,sy);
  g.globalAlpha=alpha;
  if(eclat)g.filter='brightness(3)';
  g.drawImage(img,n%12*16,(n/12|0)*16,16,16,-l/2,-h,l,h);
  g.restore();
}

/* Sol : fondu en trame de pixels (Bayer), seulement aux passages */
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const TEINTES={prairie:null,foret:'rgba(10,60,40,.3)',lac:'rgba(30,110,160,.25)',donjon:null};
const FONDS={};
function fond(){
  const id=pos.join();
  if(FONDS[id])return FONDS[id];
  const c=document.createElement('canvas');c.width=W*T;c.height=H*T;
  const k=c.getContext('2d');k.imageSmoothingEnabled=false;
  const ici=BIOMES[pos[1]][pos[0]], P=3, portee=T*1.5;
  const plan=generer(...pos);
  // début et fin (en px) de l'ouverture de chaque bord, ou null si le bord est fermé
  const ouverture=cases=>{const i=cases.map((c,i)=>c==='#'?-1:i).filter(i=>i>=0);return i.length?[i[0]*T,(i.at(-1)+1)*T]:null};
  const O=ouverture(plan.map(l=>l[0])), E=ouverture(plan.map(l=>l[W-1])), N=ouverture([...plan[0]]), S=ouverture([...plan[H-1]]);
  for(let y=0;y<H*T;y+=P)for(let x=0;x<W*T;x+=P){
    let biome=ici, poids=0;
    for(const [dx,dy,d,o,le] of [[-1,0,x,O,y],[1,0,W*T-P-x,E,y],[0,-1,y,N,x],[0,1,H*T-P-y,S,x]]){
      if(!o)continue;
      const ecart=Math.max(0,o[0]-le,le+P-o[1]); // distance à côté du passage
      const voisin=BIOMES[pos[1]+dy]?.[pos[0]+dx], w=.5*(1-d/portee)*(1-ecart/(T/2)); // 50/50 pile au bord
      if(voisin&&voisin!==ici&&w>poids){poids=w;biome=voisin}
    }
    if((BAYER[(y/P%4)*4+x/P%4]+.5)/16>=poids)biome=ici;
    const tx=x/T|0, ty=y/T|0, v=hasard(tx,ty)%11, donjon=biome==='donjon';
    const n=donjon?(v?48:49):(v===0?2:v<3?1:0);
    k.drawImage(donjon?DONJON:VILLE,n%12*16+(x%T)/3,(n/12|0)*16+(y%T)/3,1,1,x,y,P,P);
    if(TEINTES[biome]){k.fillStyle=TEINTES[biome];k.fillRect(x,y,P,P)}
  }
  if(VILLE.complete&&DONJON.complete)FONDS[id]=c; // on ne garde que si les images sont chargées
  return c;
}

function sol(donjon){
  g.drawImage(fond(),0,0);
  salle.sol.forEach((ligne,y)=>ligne.forEach((c,x)=>{
    const v=hasard(x,y)%11, px=x*T, py=y*T;
    if(c==='~'){
      g.fillStyle='#2f6ea8';g.fillRect(px,py,T,T);
      if(salle.sol[y-1]?.[x]!=='~'){g.fillStyle='#4a3524';g.fillRect(px,py,T,9);g.fillStyle='#0005';g.fillRect(px,py+9,T,7)}
      g.fillStyle='#bfe6f7';
      for(let i=0;i<2;i++){
        const d=Math.sin(FX.temps*2+x*1.7+y+i*3);
        g.globalAlpha=.35+d*.25;g.fillRect(px+8+i*14+d*5,py+18+i*17,15,3);
      }
      g.globalAlpha=1;
    }else if(biomeCase(x,y)!=='donjon'&&c==='.'&&v>6){ // brins d'herbe qui ondulent
      g.strokeStyle='#2f7d46';g.lineWidth=2;g.beginPath();
      for(let i=-1;i<2;i++){
        const bx=px+T/2+i*6;
        g.moveTo(bx,py+34);g.lineTo(bx+i*3+Math.sin(FX.temps*2+x+y)*3,py+24);
      }
      g.stroke();
    }
  }));
}

/* Décor : au bord des passages, une case sur deux prend le style de la zone voisine */
const FEUILLAGE={prairie:'none',foret:'brightness(.78)',lac:'hue-rotate(28deg)'};
function biomeCase(x,y){
  const ici=BIOMES[pos[1]][pos[0]];
  if(hasard(x+3,y+5)%97%2)return ici;
  const dx=x===0?-1:x===W-1?1:0, dy=y===0?-1:y===H-1?1:0;
  const libre=(i,j)=>salle.sol[j]?.[i]!==undefined&&salle.sol[j][i]!=='#';
  const passage=dx?[-1,0,1].some(k=>libre(x,y+k)):[-1,0,1].some(k=>libre(x+k,y));
  return passage&&BIOMES[pos[1]+dy]?.[pos[0]+dx]||ici;
}

function mur(x,y){
  const biome=biomeCase(x,y), donjon=biome==='donjon';
  const px=x*T+T/2, pied=(y+1)*T;
  if(donjon){ // bloc en relief : façade sombre + dessus surélevé
    sprite(DONJON,40,px,pied);
    g.fillStyle='#0008';g.fillRect(x*T,pied-22,T,22);
    sprite(DONJON,40,px,pied-22);
    g.fillStyle='#fff2';g.fillRect(x*T,pied-T-22,T,3);
    return;
  }
  const r=hasard(x,y), cache=heros.y+.9<y+1&&Math.abs(heros.x-x)<.8&&y-heros.y<1.6;
  const alpha=cache?.5:1, vent=Math.sin(FX.temps*1.3+x+y*.7)*.025;
  ombre(px+5,pied-7,23);
  g.save();g.filter=FEUILLAGE[biome];
  if(r%5===0)sprite(VILLE,28,px,pied,{l:T*1.2,h:T*1.2,angle:vent,alpha});
  else{ // grand sapin sur deux tuiles
    const t=1+(r%3)*.08;
    g.save();g.translate(px,pied-2);g.rotate(vent);g.scale(t,t);g.globalAlpha=alpha;
    g.drawImage(VILLE,64,0,16,32,-T/2,-T*1.8,T,T*1.8);
    g.restore();
  }
  g.restore();
}

function ennemi(o){
  const t=FX.temps*6+o.graine, px=o.x*T+T/2, py=o.y*T+T*.9;
  const opts={eclat:o.touche>.25,miroir:o.dx<0};
  let z=0, l=16;
  if(o.type==='B'){
    const s=Math.sin(t*.6);
    ombre(px,py,34,.4);
    sprite(DONJON,109,px,py,{...opts,l:T*2,h:T*2,sx:1-s*.04,sy:1+s*.06});
    g.fillStyle='#000a';g.fillRect(px-41,py-T*2-14,82,9);
    g.fillStyle='#e4534b';g.fillRect(px-39,py-T*2-12,78*o.pv/8,5);
    return;
  }
  if(o.sprite===108){const s=Math.sin(t);z=Math.max(0,s)*14;opts.sx=1-s*.18;opts.sy=1+s*.18}
  else if(o.sprite===121){z=10+Math.sin(t*.5)*6;opts.alpha=.8;opts.angle=o.dx*.15;l=12}
  else if(o.sprite===122){z=Math.abs(Math.sin(t*2))*3;opts.angle=Math.sin(t*2)*.12}
  else{z=16+Math.sin(t)*5;opts.sx=1+Math.sin(t*3)*.25;l=11}
  ombre(px,py,l,.3-z*.006);
  sprite(DONJON,o.sprite,px,py-z,opts);
}

function hero(){
  const h=heros, px=h.x*T+T/2, py=h.y*T+T*.9;
  const pas=Math.sin(FX.temps*14), repos=Math.sin(FX.temps*3);
  const z=h.marche?Math.abs(pas)*6:0;
  const frappe=h.coup>0?1-h.coup/.25:-1; // 0 → 1 pendant le coup
  const vise=Math.atan2(h.dy,h.dx);
  const elan=frappe<0?0:Math.sin(frappe*Math.PI)*7;
  const arme=()=>{
    if(frappe<0)return;
    const a=vise-1.3+frappe*2.6, cx=px, cy=py-T*.4;
    g.lineCap='round';g.strokeStyle=`rgba(255,255,235,${.7*(1-frappe)})`;g.lineWidth=12;
    g.beginPath();g.arc(cx,cy,T*.85,vise-1.3,a);g.stroke();
    sprite(DONJON,104,cx+Math.cos(a)*T*.35,cy+Math.sin(a)*T*.35,{angle:a+Math.PI/2});
  };
  ombre(px,py,15-z*.4);
  if(h.dy<0)arme();
  sprite(DONJON,85,px+Math.cos(vise)*elan,py-z+Math.sin(vise)*elan,{
    miroir:h.gauche,
    angle:h.marche?pas*.1:0,
    sx:h.marche?1+Math.abs(pas)*-.05+.03:1-repos*.02,
    sy:h.marche?1+Math.abs(pas)*.08-.04:1+repos*.03,
    alpha:h.invincible>0&&FX.temps%.2<.1?.35:1
  });
  if(h.dy>=0)arme();
}

function lumiere(donjon){
  const L=W*T, Ht=H*T, hx=heros.x*T+T/2, hy=heros.y*T+T/2;
  if(donjon){
    const r=170+Math.sin(FX.temps*11)*4+Math.sin(FX.temps*7)*3;
    const d=g.createRadialGradient(hx,hy,30,hx,hy,r*1.8);
    d.addColorStop(0,'rgba(255,170,60,.12)');d.addColorStop(.45,'rgba(10,5,20,.35)');d.addColorStop(1,'rgba(5,0,15,.88)');
    g.fillStyle=d;g.fillRect(0,0,L,Ht);
    return;
  }
  for(let i=0;i<3;i++){ // ombres de nuages
    const x=(FX.temps*14+i*330)%(L+400)-200, y=90+i*170;
    const d=g.createRadialGradient(x,y,20,x,y,170);
    d.addColorStop(0,'rgba(10,30,40,.2)');d.addColorStop(1,'rgba(10,30,40,0)');
    g.fillStyle=d;g.fillRect(0,0,L,Ht);
  }
  g.fillStyle='rgba(255,220,130,.07)';g.fillRect(0,0,L,Ht);
  g.fillStyle='#ffd45e'; // feuilles au vent
  for(let i=0;i<14;i++){
    g.fillRect((i*137+FX.temps*(18+i%5*6))%L,(i*89+FX.temps*12+Math.sin(FX.temps*2+i)*18)%Ht,5,3);
  }
}

function scene(avecHero=true){
  const donjon=salle.donjon;
  g.imageSmoothingEnabled=false;
  g.textAlign='center';g.textBaseline='middle';
  g.save();
  const s=FX.secousse*30;
  g.translate((Math.random()-.5)*s,(Math.random()-.5)*s);
  sol(donjon);

  // tout ce qui est debout est trié du fond vers l'avant
  const debout=[];
  salle.sol.forEach((l,y)=>l.forEach((c,x)=>{
    if(c==='#')debout.push([(y+1)*T,()=>mur(x,y)]);
    if(c==='D')debout.push([(y+1)*T,()=>sprite(DONJON,45,x*T+T/2,(y+1)*T,{h:T+16})]);
  }));
  for(const o of salle.objets){
    const px=o.x*T+T/2, py=o.y*T+T*.9;
    debout.push([py,()=>{
      if(!'khvo'.includes(o.type))return ennemi(o);
      const z=8+Math.sin(FX.temps*3)*5;
      const d=g.createRadialGradient(px,py-z-20,2,px,py-z-20,34);
      d.addColorStop(0,'rgba(255,240,150,.55)');d.addColorStop(1,'rgba(255,240,150,0)');
      g.fillStyle=d;g.fillRect(px-34,py-z-54,68,68);
      ombre(px,py,12);
      const sx=Math.cos(FX.temps*2)*.3+.7;
      if(o.type==='o'){g.fillStyle='#ffc93c';g.beginPath();g.ellipse(px,py-z-10,9*sx,9,0,0,7);g.fill();return}
      sprite(o.type==='k'?VILLE:DONJON,{k:117,h:115,v:116}[o.type],px,py-z,{sx});
    }]);
  }
  if(avecHero)debout.push([heros.y*T+T*.9,hero]);
  debout.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());

  for(const p of FX.parts){
    g.globalAlpha=Math.min(1,p.vie*3);g.fillStyle=p.couleur;
    g.fillRect(p.x*T+T/2-3,(p.y+.9-p.z)*T-3,6,6);
  }
  g.globalAlpha=1;
  lumiere(donjon);
  g.restore();

}

function dessiner(){
  const t=FX.glisse, L=W*T, Ht=H*T;
  if(t){
    const p=t.p*t.p*(3-2*t.p); // départ et arrivée en douceur
    g.drawImage(t.image,-t.dx*L*p,-t.dy*Ht*p);
    g.save();g.translate(t.dx*L*(1-p),t.dy*Ht*(1-p));
    g.beginPath();g.rect(0,0,L,Ht);g.clip();scene();g.restore();
  }else scene();
  if(FX.fondu){g.fillStyle=`rgba(0,0,0,${FX.fondu})`;g.fillRect(0,0,W*T,H*T)}
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#000a';g.fillRect(6,6,190,34);
  g.font='22px system-ui';g.fillStyle='#fff';
  g.fillText('❤️'.repeat(Math.max(0,heros.pv))+(heros.cle?' 🗝️':''),100,24);
  if(INV.ouvert)INV.dessiner();
  if(etat!=='jeu'){
    g.fillStyle='#000c';g.fillRect(0,200,W*T,130);
    g.fillStyle='#ffd86b';g.font='bold 34px system-ui';
    g.fillText(etat==='gagne'?'Le bois est sauvé !':'Tu es tombé…',W*T/2,245);
    g.font='20px system-ui';g.fillText('R pour recommencer',W*T/2,295);
  }
}
