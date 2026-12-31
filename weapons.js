/* Armes : les coffres donnent épée ou arc ; les champignons s'obtiennent en les ramassant */
const ARMES={
  epee:{nom:'Épée',delai:.4},
  arc:{nom:'Arc',delai:.45},
  bombes:{nom:'Champignons',delai:.5} // explosifs, à munitions
};
/* ce qu'une arme ne traverse pas, à ce point de la salle : un coffre, un arbre, de la pierre, un passage fermé */
function obstacle(x,y){
  const cx=Math.floor(x+.5), cy=Math.floor(y+.6);
  const coffre=salle.objets.find(o=>o.type==='C'&&proche(o,x,y,.6));
  if(coffre)return {matiere:'coffre',coffre,cx,cy};
  const c=salle.sol[cy]?.[cx];
  if(c!=='#'&&c!=='P')return null;
  const [ox,oy]=origine(plan.get(pos.join())), wx=ox+cx, wy=oy+cy;
  if(c==='P'){
    if(nettoyee()&&heros.armes.length&&!derriere(cx,cy)?.verrou)return null; // passage ouvert
    return {matiere:enPierre(wx,wy)?'pierre':'arbre',cx,cy,wx,wy};
  }
  const pierre=salle.donjon||porteHautBas(wx-1,wy)||porteHautBas(wx+1,wy)
    ||[1,-1].some(d=>!mod(wx,W-1)&&caseMonde(wx,wy+d)==='P'&&enPierre(wx,wy+d));
  return {matiere:pierre?'pierre':'arbre',cx,cy,wx,wy};
}
/* le choc : éclat, débris de la matière, bruit, et la chose touchée tremble */
function cogner(o,x,y){
  const [couleurs,bruit]={arbre:[['#4a9456','#2f6b42','#b98a5a'],'bois'],pierre:[['#d8dce6','#8d8a99','#ffe9a0'],'metal'],
    coffre:[['#c98a4b','#8a5540','#ffd45e'],'bois']}[o.matiere];
  for(const c of couleurs)FX.eclats(x,y,c,4,3.5);
  ARSENAL.chocs.push({x,y,t:.16});
  FX.secousse=Math.max(FX.secousse,o.matiere==='pierre'?.09:.06);SON[bruit]();
  if(o.coffre)o.coffre.choc=FX.temps+.3;
  else FX.tremble[o.wx+','+o.wy]=FX.temps+.3;
}
const ARSENAL={
  fleches:[], bombes:[], booms:[], chocs:[], plantees:[], message:'', duree:0,
  vider(){this.fleches=[];this.bombes=[];this.booms=[];this.chocs=[];this.plantees=[]},
  actuelle(){return heros.armes[heros.arme]},
  ouvrir(o){
    const libres=Object.keys(ARMES).filter(a=>a!=='bombes'&&!heros.armes.includes(a));
    const a=libres[Math.random()*libres.length|0];
    o.ouvert=true;
    heros.arme=heros.armes.push(a)-1;heros.recharge=.3;
    this.message='Tu as trouvé : '+ARMES[a].nom+' !';this.duree=2.5;
    FX.eclats(o.x,o.y,'#ffe066',20);SON.cle();
  },
  changer(){
    if(heros.armes.length<2)return;
    heros.arme=(heros.arme+1)%heros.armes.length;heros.recharge=.15;SON.pas();
  },
  attaquer(){
    const h=heros, a=this.actuelle();
    if(!a||h.recharge>0)return;
    if(a==='bombes'){
      if(!h.stock)return;
      h.stock--;this.bombes.push({x:h.x,y:h.y,t:1.2});SON.pas();
      if(!h.stock){h.armes.splice(h.arme,1);h.arme=0} // réserve vide : l'arme disparaît
    }else if(a==='arc'){
      this.fleches.push({x:h.x+h.dx*.5,y:h.y+h.dy*.5,dx:h.dx,dy:h.dy});SON.epee();
    }else{
      h.coup=.25;SON.epee();
      const x=h.x+h.dx*.8, y=h.y+h.dy*.8, o=obstacle(x,y);
      if(o){cogner(o,x,y);bouger(h,-h.dx*.12,-h.dy*.12)} // l'épée rebondit
    }
    h.recharge=ARMES[a].delai*h.cadence;
  },
  maj(dt){
    const h=heros;
    h.recharge-=dt;this.duree-=dt;
    if(touches.has('Space'))this.attaquer();
    this.fleches=this.fleches.filter(f=>{
      f.x+=f.dx*11*dt;f.y+=f.dy*11*dt;
      if(salle.sol[Math.floor(f.y+.6)]?.[Math.floor(f.x+.5)]===undefined)return false; // sortie de la salle
      const mur=obstacle(f.x,f.y);
      if(mur){ // elle cogne, reste plantée un instant et vibre
        cogner(mur,f.x,f.y);
        this.plantees.push({x:f.x-f.dx*.3,y:f.y-f.dy*.3,dx:f.dx,dy:f.dy,t:.8});
        return false;
      }
      const o=salle.objets.find(o=>touchable(o)&&proche(o,f.x,f.y,o.type==='B'?.9:.6));
      if(o){blesser(o,1,f.dx*.3,f.dy*.3);return false}
      return true;
    });
    this.bombes=this.bombes.filter(b=>{
      if((b.t-=dt)>0)return true;
      this.booms.push({x:b.x,y:b.y,t:.3});
      FX.eclats(b.x,b.y,'#ff9f43',30,6);FX.secousse=.35;SON.mort();SON.impact();
      for(const o of [...salle.objets])
        if(touchable(o)&&proche(o,b.x,b.y,1.7))blesser(o,3,Math.sign(o.x-b.x)*.8,Math.sign(o.y-b.y)*.8);
      if(proche(h,b.x,b.y,1.2))toucherHeros(0,0); // ne reste pas à côté !
      return false;
    });
    this.booms=this.booms.filter(b=>(b.t-=dt)>0);
    this.chocs=this.chocs.filter(c=>(c.t-=dt)>0);
    this.plantees=this.plantees.filter(f=>(f.t-=dt)>0);
  },
  bombe(x,y,t){ // champignon qui gonfle et clignote avant d'éclater
    const px=x*T+T/2, py=y*T+T*.9, gonfle=1+(1.2-t)*.35;
    ombre(px,py,13);
    sprite(VILLE,29,px,py,{l:T*.8,h:T*.8,sx:gonfle,sy:gonfle,eclat:t%.3<.15&&t<.7});
  },
  fleche(f){
      g.save();g.translate(f.x*T+T/2,f.y*T+T/2);
      const v=f.t?Math.sin(f.t*70)*.3*Math.max(0,f.t-.3):0; // plantée : elle vibre puis s'efface
      g.rotate(Math.atan2(f.dy,f.dx)+v);if(f.t)g.globalAlpha=Math.min(1,f.t/.25);
      g.fillStyle='#3b2416';g.fillRect(-16,-3,30,6);g.fillStyle='#e8c48a';g.fillRect(-15,-1,28,3);
      g.fillStyle='#dfe8f0';g.beginPath();g.moveTo(21,0);g.lineTo(11,-7);g.lineTo(11,7);g.fill();
      g.fillStyle='#e4534b';g.fillRect(-18,-6,7,4);g.fillRect(-18,2,7,4);
      g.restore();
  },
  dessiner(){
    for(const f of this.plantees)this.fleche(f);
    for(const c of this.chocs){ // étoile au point d'impact
      const x=c.x*T+T/2, y=c.y*T+T/2, r=8+(.16-c.t)*110;
      g.strokeStyle='#fffbe0';g.lineWidth=4*c.t/.16+1;g.beginPath();
      for(let i=0;i<4;i++){const a=.785+i*1.571;g.moveTo(x+Math.cos(a)*r*.4,y+Math.sin(a)*r*.4);g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}
      g.stroke();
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
    const a=this.actuelle();
    g.globalAlpha=.88;
    cadre(524,6,190,34);
    g.font='bold 15px Georgia,serif';g.fillStyle=a?'#e9d9ae':'#b9c9bd';
    g.fillText(a?ARMES[a].nom+(a==='bombes'?' × '+heros.stock:'')+(heros.armes.length>1?'  ⇄':''):'Aucune arme',619,23,176);
    if(this.duree>0){
      cadre(190,428,340,32);
      g.fillStyle='#ffd86b';g.font='bold 16px Georgia,serif';g.fillText(this.message,360,444,320);
    }
    g.globalAlpha=1;
  }
};
