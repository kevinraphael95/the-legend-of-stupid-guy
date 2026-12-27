/* Armes : aucune au départ, les coffres en donnent au hasard (2 maximum) */
const ARMES={
  epee:{nom:'Épée',delai:.4},
  arc:{nom:'Arc',delai:.45},
  bombes:{nom:'Bombes',delai:.5}
};
const ARSENAL={
  fleches:[], bombes:[], booms:[], message:'', duree:0,
  vider(){this.fleches=[];this.bombes=[];this.booms=[]},
  actuelle(){return heros.armes[heros.arme]},
  ouvrir(o){
    const libres=Object.keys(ARMES).filter(a=>!heros.armes.includes(a));
    const a=libres[Math.random()*libres.length|0];
    o.ouvert=true;
    heros.arme=heros.armes.push(a)-1;heros.recharge=.3;
    this.message='Tu as trouvé : '+ARMES[a].nom+' !';this.duree=2.5;
    FX.eclats(o.x,o.y,'#ffe066',20);SON.cle();
  },
  changer(){
    if(heros.armes.length<2)return;
    heros.arme=1-heros.arme;heros.recharge=.15;SON.pas();
  },
  attaquer(){
    const h=heros, a=this.actuelle();
    if(!a||h.recharge>0)return;
    if(a==='bombes'){
      if(!h.stock)return;
      h.stock--;this.bombes.push({x:h.x,y:h.y,t:1.2});SON.pas();
    }else if(a==='arc'){
      this.fleches.push({x:h.x+h.dx*.5,y:h.y+h.dy*.5,dx:h.dx,dy:h.dy});SON.epee();
    }else{h.coup=.25;SON.epee()}
    h.recharge=ARMES[a].delai*h.cadence;
  },
  maj(dt){
    const h=heros;
    h.recharge-=dt;this.duree-=dt;
    if(touches.has('Space'))this.attaquer();
    if(h.stock<3&&(h.meche+=dt)>=4){h.stock++;h.meche=0}
    this.fleches=this.fleches.filter(f=>{
      f.x+=f.dx*11*dt;f.y+=f.dy*11*dt;
      const c=salle.sol[Math.floor(f.y+.6)]?.[Math.floor(f.x+.5)];
      if(c===undefined||c==='#'||c==='P')return false;
      const o=salle.objets.find(o=>ennemiVivant(o)&&proche(o,f.x,f.y,o.type==='B'?.9:.6));
      if(o){blesser(o,1,f.dx*.3,f.dy*.3);return false}
      return true;
    });
    this.bombes=this.bombes.filter(b=>{
      if((b.t-=dt)>0)return true;
      this.booms.push({x:b.x,y:b.y,t:.3});
      FX.eclats(b.x,b.y,'#ff9f43',30,6);FX.secousse=.35;SON.mort();SON.impact();
      for(const o of [...salle.objets])
        if(ennemiVivant(o)&&proche(o,b.x,b.y,1.7))blesser(o,3,Math.sign(o.x-b.x)*.8,Math.sign(o.y-b.y)*.8);
      if(proche(h,b.x,b.y,1.2))toucherHeros(0,0); // ne reste pas à côté !
      return false;
    });
    this.booms=this.booms.filter(b=>(b.t-=dt)>0);
  },
  bombe(x,y,t){
    const px=x*T+T/2, py=y*T+T*.75;
    ombre(px,py+8,13);
    g.fillStyle=t%.3<.15&&t<.7?'#e4534b':'#23232e';
    g.beginPath();g.arc(px,py-4,12,0,7);g.fill();
    g.strokeStyle='#c9a06a';g.lineWidth=3;g.beginPath();g.moveTo(px,py-15);g.quadraticCurveTo(px+4,py-24,px+10,py-22);g.stroke();
    g.fillStyle='#ffe066';g.fillRect(px+8,py-26,5,5);
  },
  dessiner(){
    for(const b of this.bombes)this.bombe(b.x,b.y,b.t);
    for(const f of this.fleches){
      g.save();g.translate(f.x*T+T/2,f.y*T+T/2);g.rotate(Math.atan2(f.dy,f.dx));
      g.fillStyle='#3b2416';g.fillRect(-16,-3,30,6);g.fillStyle='#e8c48a';g.fillRect(-15,-1,28,3);
      g.fillStyle='#dfe8f0';g.beginPath();g.moveTo(21,0);g.lineTo(11,-7);g.lineTo(11,7);g.fill();
      g.fillStyle='#e4534b';g.fillRect(-18,-6,7,4);g.fillRect(-18,2,7,4);
      g.restore();
    }
    for(const b of this.booms){
      g.fillStyle=`rgba(255,190,70,${b.t*2.5})`;g.beginPath();
      g.arc(b.x*T+T/2,b.y*T+T/2,T*1.7*(1-b.t),0,7);g.fill();
    }
  },
  /* arc tenu par le héros */
  arc(px,py,angle){
    g.save();g.translate(px,py);g.rotate(angle);
    g.strokeStyle='#8a5a2b';g.lineWidth=5;g.beginPath();g.arc(8,0,15,-1.25,1.25);g.stroke();
    g.strokeStyle='#eee';g.lineWidth=1.5;g.beginPath();g.moveTo(13,-14);g.lineTo(13,14);g.stroke();
    g.restore();
  },
  hud(){
    g.fillStyle='#000a';g.fillRect(W*T-216,6,210,34);
    g.font='18px system-ui';g.fillStyle='#fff';
    const a=this.actuelle();
    g.fillText(a?ARMES[a].nom+(a==='bombes'?' × '+heros.stock:'')+(heros.armes.length>1?'  ⇄':''):'Aucune arme',W*T-111,24);
    if(this.duree>0){
      g.fillStyle='#000c';g.fillRect(180,56,360,38);
      g.fillStyle='#ffd86b';g.font='bold 22px system-ui';g.fillText(this.message,360,76);
    }
  }
};
