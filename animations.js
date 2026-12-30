/* Rendu et animations. Images Kenney (CC0) : 12 tuiles de 16 px par ligne */
const VILLE=new Image(), DONJON=new Image();
VILLE.src='assets/tilemap_town_packed.png';
DONJON.src='assets/tilemap_dungeon_packed.png';
const ENNEMIS=[108,121,122,120]; // gelée, fantôme, araignée, chauve-souris

const DUREE_BANNIERE=3;
const MARGE=32; // bande au-dessus de la carte, où la porte du haut dépasse
const FX={
  banniere:0, temps:0, secousse:0, fondu:0, parts:[], glisse:null,
  glisser(dx,dy){ // on retient l'ancienne zone pour la redessiner, sans photo gardée en mémoire
    this.glisse={dx,dy,salle,pos,p:0,x:heros.x,y:heros.y}; // x,y : d'où part le héros
  },
  eclats(x,y,couleur,n=8,force=3){
    for(let i=0;i<n;i++){
      const a=Math.random()*7, v=Math.random()*force;
      this.parts.push({x,y,z:.3,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.5,vz:1+Math.random()*2,vie:.5,couleur});
    }
  },
  maj(dt){
    this.temps+=dt;
    this.banniere=Math.max(0,this.banniere-dt);
    if(this.glisse&&(this.glisse.p+=dt/.6)>=1)this.glisse=null;
    this.secousse=Math.max(0,this.secousse-dt);this.fondu=Math.max(0,this.fondu-dt*3);
    for(const p of this.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=Math.max(0,p.z+p.vz*dt);p.vz-=9*dt;p.vie-=dt}
    this.parts=this.parts.filter(p=>p.vie>0);
  }
};

const hasard=(x,y)=>{
  let h=Math.imul(x,374761393)+Math.imul(y,668265263);
  h=Math.imul(h^(h>>>13),1274126177);
  return (h^(h>>>16))>>>0;
};

/* Icônes en pixels, avec le même contour sombre que les tuiles Kenney (aucun emoji) */
const DESSINS={
  piece:['..jjj..','.jbbjj.','jbjjojj','jbjjojj','jbjjojj','.jjooj.','..jjj..'],
  coeur:['.rr.rr.','rbrrrrr','rbrrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...'],
  vide:['.gg.gg.','ggggggg','ggggggg','ggggggg','.ggggg.','..ggg..','...g...'],
  eclair:['....jj.','...jj..','..jj...','.jjjjj.','...jj..','..jj...','.jj....'],
  botte:['.mmm...','.mbm...','.mmm...','.mmm...','.mmmmm.','.mmmmmm','.ooo.oo'],
  crane:['.wwwww.','wwwwwww','wooWoow','wooWoow','wwwowww','.wwwww.','.w.w.w.']
};
const COULEURS={j:'#f2b632',b:'#fff3c4',o:'#a5651f',r:'#e4534b',g:'#4b4650',m:'#a9693f',w:'#e8ecf2',W:'#e8ecf2'};
const TUILES={potion:[0,115],potionBleue:[0,116],cle:[1,117],force:[0,106]};
const ICONES={'💪':'force','⚡':'eclair','👢':'botte','💖':'coeur','🧪':'potion','🗝️':'cle'};
function icone(nom,x,y,taille=24){ // (x,y) = centre
  nom=ICONES[nom]||nom;
  if(TUILES[nom]){
    const [ville,n]=TUILES[nom], t=taille*1.3;
    g.drawImage(ville?VILLE:DONJON,n%12*16,(n/12|0)*16,16,16,x-t/2,y-t/2,t,t);
    return;
  }
  const d=DESSINS[nom], p=taille/7, x0=x-taille/2, y0=y-taille/2;
  for(const contour of [true,false])d.forEach((l,j)=>[...l].forEach((c,i)=>{
    if(c==='.')return;
    const b=contour?p*.6:0;
    g.fillStyle=contour?'#3f2631':COULEURS[c];
    g.fillRect(x0+i*p-b,y0+j*p-b,p+b*2+.5,p+b*2+.5);
  }));
}

/* ombre en pixels : à plat, bords en escalier, sur la même grille de 3 px que les tuiles */
function ombre(x,y,l,a=.3){
  const P=3, h=Math.max(1,Math.round(l*.38/P));
  g.fillStyle=`rgba(20,35,35,${a})`;
  for(let j=-h;j<h;j++){
    const demi=Math.round(l*Math.sqrt(1-((j+.5)/h)**2)/P)*P;
    g.fillRect(Math.round(x/P)*P-demi,Math.round(y/P)*P+j*P,demi*2,P);
  }
}
/* Chaque image est copiée seule, avec 1 px vide autour : les voisines de la planche ne débordent plus */
const DECOUPES=new Map();
function decoupe(img,x,y,l,h){
  const cle=img.src+x+','+y+','+h;
  if(DECOUPES.has(cle))return DECOUPES.get(cle);
  const c=document.createElement('canvas');c.width=l+2;c.height=h+2;
  c.getContext('2d',{willReadFrequently:true}).drawImage(img,x,y,l,h,1,1,l,h);
  if(img.complete&&img.naturalWidth)DECOUPES.set(cle,c);
  return c;
}
const tuileSeule=(img,n)=>decoupe(img,n%12*16,(n/12|0)*16,16,16);

/* (x,y) = point au sol, au milieu des pieds */
function sprite(img,n,x,y,{l=T,h=T,sx=1,sy=1,angle=0,miroir=false,alpha=1,eclat=false}={}){
  g.save();
  g.translate(x,y);g.rotate(angle);g.scale(miroir?-sx:sx,sy);
  g.globalAlpha=alpha;
  if(eclat)g.filter='brightness(3)';
  g.drawImage(tuileSeule(img,n),1,1,16,16,-l/2,-h,l,h);
  g.restore();
}

/* Sol : une ambiance par étage, préparée une fois */
const TEINTES={foret:'rgba(10,60,40,.15)',lac:'rgba(30,110,160,.25)'};
function fond(){ // peint à chaque image : une image gardée en mémoire peut être vidée par le navigateur
  const id=salle.theme, donjon=id==='donjon';
  g.fillStyle=donjon?'#3a3440':'#6fae58';g.fillRect(0,-MARGE,W*T,H*T+MARGE); // efface toujours l'image précédente
  for(let y=-1;y<H;y++)for(let x=0;x<W;x++){
    const v=hasard(x,y+H)%11, n=donjon?(v?48:49):(v===0?2:v<3?1:0);
    g.drawImage(donjon?DONJON:VILLE,n%12*16,(n/12|0)*16,16,16,x*T,y*T,T,T);
  }
  if(TEINTES[id]){g.fillStyle=TEINTES[id];g.fillRect(0,-MARGE,W*T,H*T+MARGE)}
}

/* passage : sentier dans la forêt, barré par des ronces (combat) ou un rocher (clé) */
function bloc(x,y,l,h,couleur){g.fillStyle=couleur;g.fillRect(x|0,y|0,l,h)}
/* portes en pierre : toujours dans le donjon, sinon devant le boss, le trésor et le marchand */
const enPierre=(x,y)=>salle.donjon||['boss','tresor','boutique',undefined].includes(derriere(x,y)?.type);
const porteHautBas=(x,y)=>salle.sol[y]?.[x]==='P'&&x>0&&x<W-1&&enPierre(x,y);

/* pierre en volume : dessus clair, partie verticale sombre, tuile de pierre du tileset */
function forme(x,y,w,h,rh,rb){ // coins arrondis en escalier (rh en haut, rb en bas)
  const p=new Path2D();
  for(let j=0;j<h;j+=2){
    let r=0,d=0;if(j<rh){r=rh;d=rh-j-1}else if(j>=h-rb){r=rb;d=j-(h-rb)+1}
    const c=r?Math.round((r-Math.sqrt(Math.max(0,r*r-d*d)))/2)*2:0;
    p.rect(x+c,y+j,w-2*c,2);
  }
  return p;
}
function contour(x,y,w,h,rh,rb){
  g.fillStyle='#3f2631';
  for(const [a,b] of [[-2,0],[2,0],[0,-2],[0,2]])g.fill(forme(x+a,y+b,w,h,rh,rb));
}
function pierre(p,x,y,w,h,sombre){
  const tuile=tuileSeule(DONJON,40);
  g.save();g.clip(p);
  for(let j=y;j<y+h;j+=T)for(let i=x;i<x+w;i+=T)g.drawImage(tuile,1,1,16,16,i,j,T,T);
  bloc(x,y,w,h,sombre?'#10091899':'#ffffff26');
  g.restore();
}

/* porte du haut ou du bas : un seul bâtiment de 3 cases, même taille partout */
function facade(x,y,ferme,verrou){
  const px=x*T+T/2, ep=20, ha=42, hauteur=ep+16+ha, pied=(y+1)*T, haut=pied-hauteur, gauche=(x-1)*T, large=3*T;
  const arche=forme(px-20,pied-ha,40,ha,20,0);
  const cache=[heros,...salle.objets].some(o=>o.y+.9<y+1&&Math.abs(o.x-x)<1.5&&y-o.y<1.6&&y-o.y>.3);
  g.save();g.globalAlpha=transparence(x,y,cache);
  g.save();
  const trou=new Path2D();trou.rect(0,-DEBORD,W*T,H*T+DEBORD);trou.addPath(forme(px-20,pied-ha,40,ha+6,20,0)); // arche et dessous d'un seul tenant
  g.clip(trou,'evenodd');
  contour(gauche,haut,large,hauteur-ep,20,0);contour(gauche,haut+ep,large,hauteur-ep,20,0);
  pierre(forme(gauche,haut,large,hauteur-ep,20,0),gauche,haut,large,hauteur,true); // épaisseur sombre
  pierre(forme(gauche,haut+ep,large,hauteur-ep,20,0),gauche,haut,large,hauteur,false); // façade claire
  g.restore();
  const cadre=forme(px-23,pied-46,46,46,23,0);cadre.addPath(arche); // l'anneau seul, l'intérieur reste vide
  g.fillStyle='#3f2631';g.fill(cadre,'evenodd');
  if(ferme){
    g.save();g.clip(arche);bloc(px-20,pied-ha,40,ha,'#b97a57');
    for(const i of [-9,7])bloc(px+i,pied-ha,2,ha,'#8a5540');
    g.restore();
    if(verrou)cadenas(px,pied-20);
  }
  g.restore();
}
/* blocs au-dessus et en dessous d'une porte de côté */
function blocCote(x,y,dessous,voile){
  const gx=x*T, haut=(y+1)*T-(dessous?46:52); // y = case du bloc
  const h=dessous?44:36, rh=dessous?24:0, rb=dessous?0:24;
  g.save();g.globalAlpha=voile;
  contour(gx,haut+16,T,h,rh,rb);contour(gx,haut,T,h,rh,rb);
  pierre(forme(gx,haut+16,T,h,rh,rb),gx,haut,T,h+16,true);
  pierre(forme(gx,haut,T,h,rh,rb),gx,haut,T,h,false);
  g.restore();
}
function cadenas(px,py){
  bloc(px-9,py-1,18,15,'#3f2631');bloc(px-6,py+2,12,9,'#ffc93c');bloc(px-2,py+4,4,5,'#5a3d10');
  bloc(px-6,py-9,12,3,'#ffc93c');bloc(px-6,py-9,3,10,'#ffc93c');bloc(px+3,py-9,3,10,'#ffc93c');
}

function porte(x,y){
  const r=derriere(x,y), px=x*T+T/2, py=y*T+T/2, pierre=salle.donjon;
  const ix=x===0?1:x===W-1?-1:0, iy=y===0?1:y===H-1?-1:0; // vers l'intérieur
  for(let i=0;i<90;i++){ // sentier en pixels qui s'efface vers la salle
    const h=hasard(i+x*31,i+y*17), long=(h%100)/100*(h%97)/97*T*2.6-T/2, large=(h>>>8)%34-17;
    bloc(px+ix*long+iy*large-4,py+iy*long+ix*large-4,9,9,pierre?['#8d8a99','#76737f'][h%2]:['#d3a067','#bd8a55'][h%2]);
  }
  if(iy===1)for(let i=0;i<90;i++){ // dans la bande : le vrai bas du sentier de la zone du dessus
    const h=hasard(i+x*31,i+(H-1)*17), long=(h%100)/100*(h%97)/97*T*2.6-T/2, large=(h>>>8)%34-17;
    bloc(px-large-4,-T/2-long-4,9,9,pierre?['#8d8a99','#76737f'][h%2]:['#d3a067','#bd8a55'][h%2]);
  }
  // indice de ce qui attend derrière
  const cx=px+ix*T*.75+(iy?T*.75:0), cy=py+iy*T*.75+(ix?T*.75:0);
  if(r?.type==='boss')icone('crane',cx,cy,20);
  if(r?.type==='boutique'){bloc(cx-2,cy,5,14,'#6b4a2f');bloc(cx-12,cy-10,25,14,'#a9743f');icone('piece',cx,cy-3,9)}
  if((!r&&nettoyee())||r?.type==='tresor')for(let i=0;i<5;i++){
    g.globalAlpha=.5+Math.sin(FX.temps*4+i*2)*.5;
    bloc(px+ix*(i*9)+iy*((i%3)*11-11),py+iy*(i*9)+ix*((i%3)*11-11),5,5,'#ffe066');g.globalAlpha=1;
  }
  const ferme=!nettoyee()||!heros.armes.length, verrou=!ferme&&r?.verrou;
  if(!ix&&enPierre(x,y))return ()=>{
    facade(x,y,ferme||!!verrou,r?.verrou);
    if(!ferme&&r?.type==='boss')icone('crane',cx,cy,20);
  };
  if(verrou||(ferme&&enPierre(x,y)))return ()=>{ // porte de côté : en retrait entre les deux blocs
    const haut=y*T-2;
    bloc(x*T+5,haut,T-10,T+2,'#3f2631');bloc(x*T+8,haut,T-16,T+2,'#b97a57');
    for(const b of [18,28])bloc(x*T+b,haut,2,T+2,'#8a5540');
    if(r?.verrou)cadenas(px,haut+16);
  };
  if(!ferme&&r?.type==='boss')return ()=>icone('crane',cx,cy,20);
  if(ferme)return ()=>{ // un roncier en trois touffes, bordé comme les arbres
    const touffes=[[-13,0],[13,0],[0,5]];
    ombre(px,py+18,24);
    for(const [a,b] of touffes){
      const gx=px+a-15, gy=py+b-14;
      contour(gx,gy,30,28,12,8);
      g.fillStyle='#2f6b42';g.fill(forme(gx,gy,30,28,12,8));
      g.fillStyle='#4a9456';g.fill(forme(gx+4,gy+3,20,14,8,6));
      for(const [u,v] of [[7,18],[20,8],[18,20]])bloc(gx+u,gy+v,3,3,'#d9c7a0'); // épines
    }
  };
}

function sol(donjon){
  fond();
  salle.sol.forEach((ligne,y)=>ligne.forEach((c,x)=>{
    const v=hasard(x,y)%11, px=x*T, py=y*T;
    // passage vers une autre zone (et 2 cases devant) : herbe rase, ni fleurs ni brins
    const passage=!donjon&&(c==='.'||c==='P')&&(c==='P'||[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>
      salle.sol[y+dy]?.[x+dx]==='P'||salle.sol[y+2*dy]?.[x+2*dx]==='P'));
    if(passage){
      g.drawImage(VILLE,0,0,16,16,px,py,T,T);
      if(TEINTES[salle.theme]){g.fillStyle=TEINTES[salle.theme];g.fillRect(px,py,T,T)}
    }else if(!donjon&&c==='.'&&v>6){ // brins d'herbe qui ondulent
      g.strokeStyle='#2f7d46';g.lineWidth=2;g.beginPath();
      for(let i=-1;i<2;i++){
        const bx=px+T/2+i*6;
        g.moveTo(bx,py+34);g.lineTo(bx+i*3+Math.sin(FX.temps*2+x+y)*3,py+24);
      }
      g.stroke();
    }
  }));
  if(!salle.sol.some(l=>l.includes('~')))return;
  g.drawImage(eau(),0,0);
  g.fillStyle='#bfe6f7'; // reflets qui bougent
  salle.sol.forEach((l,y)=>l.forEach((c,x)=>{
    if(c!=='~')return;
    for(let i=0;i<2;i++){
      const d=Math.sin(FX.temps*2+x*1.7+y+i*3);
      g.globalAlpha=.3+d*.2;g.fillRect(x*T+10+i*12+d*5,y*T+17+i*16,12,3);
    }
  }));
  g.globalAlpha=1;
}
/* rives arrondies et irrégulières, en pixels de 4 px, préparées une fois par salle */
function eau(){
  if(salle.eau)return salle.eau;
  const c=document.createElement('canvas');c.width=W*T;c.height=H*T;
  const k=c.getContext('2d',{willReadFrequently:true});
  const plein=(x,y)=>salle.sol[y]?.[x]==='~'?1:0;
  const niveau=(px,py)=>{ // > .5 : dans l'eau
    const u=px/T-.5, v=py/T-.5, x=Math.floor(u), y=Math.floor(v), a=u-x, b=v-y;
    const f=(plein(x,y)*(1-a)+plein(x+1,y)*a)*(1-b)+(plein(x,y+1)*(1-a)+plein(x+1,y+1)*a)*b;
    return f&&f+.07*Math.sin(px*.11+py*.05)+.06*Math.sin(py*.14-px*.08);
  };
  for(let py=0;py<H*T;py+=4)for(let px=0;px<W*T;px+=4){
    const f=niveau(px+2,py+2);
    if(f<=.36)continue;
    k.fillStyle=f<=.44?'#b39a62':f<=.5?'#8a6f45'
      :niveau(px+2,py-8)<=.5?'#4a3524' // berge haute, côté nord
      :f<=.62?'#4f97bd':f<=.85?'#2f6ea8':'#285f96';
    k.fillRect(px,py,4,4);
  }
  return salle.eau=c;
}

const FEUILLAGE={foret:'brightness(.78)',lac:'hue-rotate(28deg)'};
const TEINTES_ARBRES=new WeakMap();
function teinte(image,filtre){
  if(!filtre)return image;
  let vus=TEINTES_ARBRES.get(image);
  if(!vus)TEINTES_ARBRES.set(image,vus={});
  if(!vus[filtre]){
    const c=vus[filtre]=document.createElement('canvas');c.width=image.width;c.height=image.height;
    const k=c.getContext('2d',{willReadFrequently:true});k.filter=filtre;k.drawImage(image,0,0);
  }
  return vus[filtre];
}
/* rais de soleil */
function ambiance(){
  const L=W*T, Ht=H*T;
  for(let i=0;i<3;i++){
    const x=90+i*230+Math.sin(FX.temps*.3+i*2)*25;
    g.fillStyle=`rgba(255,236,160,${.055+.025*Math.sin(FX.temps*.7+i)})`;
    g.beginPath();g.moveTo(x,0);g.lineTo(x+60,0);g.lineTo(x-110,Ht);g.lineTo(x-210,Ht);g.fill();
  }
}
/* l'obstacle reste transparent un instant, puis redevient opaque en douceur */
function transparence(x,y,cache){
  if(FX.photo||FX.glisse)return 1;
  const vus=salle.vus||={}, cle=x+','+y;
  if(cache)vus[cle]=FX.temps;
  const depuis=FX.temps-(vus[cle]??-9);
  return .5+.5*Math.max(0,Math.min(1,(depuis-.5)/.3));
}
/* une flèche ne compte que si elle passe derrière : pas si elle va se planter quelque part */
function passeDerriere(f,x,y){
  if(x===0||x===W-1||y===H-1)return false; // jamais les murs du bord
  const cx=Math.floor(f.x+.5), cy=Math.floor(f.y+.6);
  if(cy>=y)return false; // même rangée : elle tape dedans
  for(let k=0;k<=3;k++){
    const c=salle.sol[cy+f.dy*k]?.[cx+f.dx*k];
    if(c===undefined||c==='#'||c==='P')return false;
  }
  return true;
}
function mur(x,y){
  const biome=salle.theme, donjon=salle.donjon;
  const px=x*T+T/2, pied=(y+1)*T;
  // héros, ennemi, objet ou bombe derrière : l'obstacle devient transparent
  const portee=!donjon&&hasard(x,y)%3===0?2.2:1.6;
  const cache=[heros,...salle.objets,...ARSENAL.bombes,...ARSENAL.fleches.filter(f=>passeDerriere(f,x,y)),...salle.boules].some(o=>o.y+.9<y+1&&Math.abs(o.x-x)<.8&&y-o.y<portee);
  const voile=transparence(x,y,cache);
  if(porteHautBas(x-1,y)||porteHautBas(x+1,y))return; // dessiné avec la façade
  const cote=[[0,1],[0,-1]].find(([dx,dy])=>salle.sol[y+dy]?.[x+dx]==='P'&&enPierre(x+dx,y+dy));
  if(donjon&&!cote){ // bloc en relief : façade sombre + dessus surélevé
    const alpha=voile;
    sprite(DONJON,40,px,pied,{alpha});
    g.globalAlpha=alpha;g.fillStyle='#0008';g.fillRect(x*T,pied-22,T,22);g.globalAlpha=1;
    sprite(DONJON,40,px,pied-22,{alpha});
    g.fillStyle='#fff2';g.fillRect(x*T,pied-T-22,T,3);
    return;
  }
  // murs de pierre arrondis au-dessus et en dessous des portes de côté
  if(cote)return blocCote(x,y,cote[1]>0,voile);
  const r=hasard(x,y), bas=salle.sol[y-1]?.[x]==='P'||salle.sol[y-2]?.[x]==='P'; // sous un passage : arbre bas
  ombre(px,pied-6,bas?24:r%3===0?30:24);
  g.save();g.globalAlpha=voile;
  // que des grands sapins, dont un sur trois très grand (échelles x3 et x4 : pixels nets)
  arbre(teinte(decoupe(VILLE,64,0,16,32),FEUILLAGE[biome]),32,px,pied,x+y*.7,!bas&&x>0&&x<W-1&&r%3===0?4:3); // sous un passage : jamais le très grand
  g.restore();
}
/* léger balancement de tout l'arbre, lent, pivot au pied */
function arbre(image,haut,px,pied,phase,P=3){
  g.save();g.translate(px,pied-2);g.rotate(Math.sin(FX.temps*1.3+phase)*.025);
  g.drawImage(image,1,1,16,haut,-8*P,2-haut*P,16*P,haut*P);
  g.restore();
}

function ennemi(o){
  const t=FX.temps*6+o.graine, px=o.x*T+T/2, py=o.y*T+T*.9;
  const opts={eclat:o.touche>o.invul-.15,miroir:o.dx<0};
  let z=0, l=16;
  if(o.type==='B'){ // le marchand garde sa taille, les vrais boss sont deux fois plus grands
    const s=Math.sin(t*.6), l=o.marchand?T:T*2;
    ombre(px,py,l*.36,.4);
    sprite(DONJON,o.sprite,px,py,{...opts,eclat:opts.eclat||(o.prepare&&FX.temps%.2<.1),l,h:l,sx:1-s*.04,sy:1+s*.06});
    g.fillStyle='#000a';g.fillRect(px-41,py-l-14,82,9);
    g.fillStyle='#e4534b';g.fillRect(px-39,py-l-12,78*Math.max(0,o.pv)/o.max,5);
    return;
  }
  if(o.sprite===108){const s=Math.sin(t);z=Math.max(0,s)*14;opts.sx=1-s*.18;opts.sy=1+s*.18}
  else if(o.sprite===121){z=10+Math.sin(t*.5)*6;opts.alpha=o.fantome?.35:.8;opts.angle=o.dx*.15;l=12}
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
  const tient=ARSENAL.actuelle()==='arc', brandir=()=>tient&&ARSENAL.arc(px+Math.cos(vise)*8,py-T*.35+Math.sin(vise)*8,vise);
  if(h.dy<0){arme();brandir()}
  sprite(DONJON,85,px+Math.cos(vise)*elan,py-z+Math.sin(vise)*elan,{
    miroir:h.gauche,
    angle:h.marche?pas*.1:0,
    sx:h.marche?1+Math.abs(pas)*-.05+.03:1-repos*.02,
    sy:h.marche?1+Math.abs(pas)*.08-.04:1+repos*.03,
    alpha:h.invincible>0&&FX.temps%.2<.1?.35:1
  });
  if(h.dy>=0){arme();brandir()}
}

function lumiere(donjon){
  const L=W*T, Ht=H*T, hx=heros.x*T+T/2, hy=heros.y*T+T/2;
  if(donjon){
    const r=170+Math.sin(FX.temps*11)*4+Math.sin(FX.temps*7)*3;
    const d=g.createRadialGradient(hx,hy,30,hx,hy,r*1.8);
    d.addColorStop(0,'rgba(255,170,60,.12)');d.addColorStop(.45,'rgba(10,5,20,.35)');d.addColorStop(1,'rgba(5,0,15,.88)');
    g.fillStyle=d;g.fillRect(0,-MARGE,L,Ht+MARGE);
    return;
  }
  for(let i=0;i<3;i++){ // ombres de nuages
    const x=(FX.temps*14+i*330)%(L+400)-200, y=90+i*170;
    const d=g.createRadialGradient(x,y,20,x,y,170);
    d.addColorStop(0,'rgba(10,30,40,.2)');d.addColorStop(1,'rgba(10,30,40,0)');
    g.fillStyle=d;g.fillRect(0,-MARGE,L,Ht+MARGE);
  }
  ambiance();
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

  for(const t of salle.toiles||[]){ // toiles d'araignée
    const x=t.x*T+T/2, y=t.y*T+T*.75;
    g.globalAlpha=Math.max(0,Math.min(1,t.t/.4)); // fondu rapide à la fin
    g.strokeStyle='#eef2f6cc';g.lineWidth=2;g.beginPath();
    for(let i=0;i<8;i++){g.moveTo(x,y);g.lineTo(x+Math.cos(i*.785)*28,y+Math.sin(i*.785)*19)}
    for(const r of [10,19,27])for(let i=0;i<=8;i++)g[i?'lineTo':'moveTo'](x+Math.cos(i*.785)*r,y+Math.sin(i*.785)*r*.68);
    g.stroke();g.globalAlpha=1;
  }
  dessinerZones();
  arbresDuDessus();

  // tout ce qui est debout est trié du fond vers l'avant
  const debout=[];
  salle.sol.forEach((l,y)=>l.forEach((c,x)=>{
    if(c==='#')debout.push([(y+1)*T,()=>mur(x,y)]);
    if(c==='P'){const p=porte(x,y);if(p)debout.push([(y+1)*T+(x===0||x===W-1?6:-1),p])}
  }));
  for(const o of salle.objets){
    const px=o.x*T+T/2, py=o.y*T+T*.9;
    debout.push([py,()=>{
      if(o.type==='C'){ombre(px,py,20);return sprite(DONJON,o.ouvert?91:89,px,py)}
      if(ennemiVivant(o))return ennemi(o);
      if(o.type==='f'){ombre(px,py,14);return sprite(VILLE,29,px,py)}
      if(o.type==='M'){ombre(px,py,18);return sprite(DONJON,84,px,py,{eclat:o.touche>.25,sy:1+Math.sin(FX.temps*3)*.03})}
      if(o.type==='T'){ // trappe vers l'étage suivant
        g.fillStyle='#6b4a2f';g.fillRect(px-24,py-32,48,42);g.fillStyle='#08050a';g.fillRect(px-19,py-27,38,32);return;
      }
      if(o.type==='m'||o.type==='a'){
        ombre(px,py,14);
        icone(o.ico||o.bonus.ico,px,py-22+Math.sin(FX.temps*3+o.x)*4,28);
        if(o.prix){const prix=cout(o);g.font='bold 18px system-ui';g.fillStyle=heros.or>=prix?'#ffd86b':'#ff8080';g.fillText(prix,px+9,py+18);icone('piece',px-13,py+18,14)}
        return;
      }
      const z=8+Math.sin(FX.temps*3)*5;
      const d=g.createRadialGradient(px,py-z-20,2,px,py-z-20,34);
      d.addColorStop(0,'rgba(255,240,150,.55)');d.addColorStop(1,'rgba(255,240,150,0)');
      g.fillStyle=d;g.fillRect(px-34,py-z-54,68,68);
      ombre(px,py,12);
      const sx=Math.cos(FX.temps*2)*.3+.7;
      if(o.type==='o')return icone('piece',px,py-z-10,18);
      sprite(o.type==='k'?VILLE:DONJON,{k:117,h:115,v:116}[o.type],px,py-z,{sx});
    }]);
  }
  for(const b of ARSENAL.bombes)debout.push([b.y*T+T*.9,()=>ARSENAL.bombe(b.x,b.y,b.t)]);
  for(const f of ARSENAL.fleches)debout.push([f.y*T+T*.9,()=>ARSENAL.fleche(f)]);
  for(const b of salle.boules)debout.push([b.y*T+T*.9,()=>{
    g.fillStyle=b.couleur||'#e4534b';g.beginPath();g.arc(b.x*T+T/2,b.y*T+T/2,9,0,7);g.fill();
    g.fillStyle='#ffd0a0';g.beginPath();g.arc(b.x*T+T/2,b.y*T+T/2,4,0,7);g.fill();
  }]);
  if(avecHero)debout.push([heros.y*T+T*.9,hero]);
  debout.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());

  for(const p of FX.parts){
    g.globalAlpha=Math.min(1,p.vie*3);g.fillStyle=p.couleur;
    g.fillRect(p.x*T+T/2-3,(p.y+.9-p.z)*T-3,6,6);
  }
  g.globalAlpha=1;
  cimesDuDessous();
  ARSENAL.dessiner();
  lumiere(donjon);
  g.restore();

}

/* les cimes de la zone du dessous dépassent en bas de l'écran, tout le temps :
   ainsi rien n'apparaît ni ne disparaît au changement de zone */
function cimesDuDessous(){
  if(!plan.has(pos[0]+','+(pos[1]+1)))return;
  const pierreIci=salle.donjon||['boss','tresor','boutique'].includes(plan.get(pos.join()).type); // porte en pierre chez elle
  if(pierreIci&&!porteHautBas(7,H-1)){
    const cache=!FX.photo&&!FX.glisse&&[heros,...salle.objets].some(o=>o.y>H-2.6&&Math.abs(o.x-7)<1.5);
    g.save();g.globalAlpha=cache?.5:1;g.translate(0,H*T);
    const h=-30; // même haut que la porte : bande sombre puis mur
    contour(6*T,h,3*T,58,20,0);
    pierre(forme(6*T,h,3*T,58,20,0),6*T,h,3*T,78,true);
    pierre(forme(6*T,h+20,3*T,58,20,0),6*T,h,3*T,78,false);
    g.restore();
  }
  if(salle.donjon)return;
  for(let x=0;x<W;x++){
    if(x===7||((pierreIci||porteHautBas(7,H-1))&&(x===6||x===8)))continue; // passage et façades en pierre
    const cache=!FX.photo&&!FX.glisse&&[heros,...salle.objets].some(o=>o.y>H-3.2&&Math.abs(o.x-x)<.8);
    g.save();g.globalAlpha=cache?.5:1;
    arbre(teinte(decoupe(VILLE,64,0,16,32),FEUILLAGE[salle.theme]),32,x*T+T/2,H*T+T,x,x>0&&x<W-1&&hasard(x,0)%3===0?4:3);
    g.restore();
  }
}

/* les pieds des arbres de la zone du dessus, visibles dans la bande du haut */
function arbresDuDessus(){
  if(!plan.has(pos[0]+','+(pos[1]-1)))return;
  const pierreIci=salle.donjon||['boss','tresor','boutique'].includes(plan.get(pos.join()).type); // porte en pierre chez elle
  for(let x=0;x<W;x++){
    if(x===7||(pierreIci&&(x===6||x===8)))continue; // son passage, ou sa façade
    if(salle.donjon){sprite(DONJON,40,x*T+T/2,-22);continue}
    arbre(teinte(decoupe(VILLE,64,0,16,32),FEUILLAGE[salle.theme]),32,x*T+T/2,0,x+(H-1)*.7,x>0&&x<W-1&&hasard(x,H-1)%3===0?4:3);
  }
}

const DEBORD=96;
/* dessine avec une autre zone que la zone actuelle (le temps du glissement) */
function chez(zone,dessin){
  const s=salle, p=pos, {x,y}=heros;
  salle=zone.salle;pos=zone.pos;heros.x=zone.x;heros.y=zone.y;
  dessin();
  salle=s;pos=p;heros.x=x;heros.y=y;
}
function cimes(){ // ce qui dépasse au-dessus du bord : arbres et porte du haut
  g.save();g.beginPath();g.rect(0,-DEBORD,W*T,DEBORD);g.clip();g.imageSmoothingEnabled=false;
  for(const y of [0,1])salle.sol[y].forEach((v,x)=>{if(v==='#')mur(x,y);else if(v==='P'&&y===0&&!FX.sansPorte)porte(x,0)?.()});
  g.restore();
}
function dessiner(){
  const t=FX.glisse, L=W*T, Ht=H*T;
  g.save();g.translate(0,MARGE);
  g.fillStyle='#06100b';g.fillRect(0,-MARGE,L,Ht+MARGE); // rien ne reste de l'image précédente
  if(t){
    const p=t.p*t.p*(3-2*t.p); // départ et arrivée en douceur
    const ancienne={salle:t.salle,pos:t.pos,x:t.x,y:t.y}, nouvelle={salle,pos,x:heros.x,y:heros.y};
    const zones=[[ancienne,-t.dx*L*p,-t.dy*Ht*p],[nouvelle,t.dx*L*(1-p),t.dy*Ht*(1-p)]];
    const placer=(dx,dy,dessin)=>{g.save();g.translate(dx,dy);dessin();g.restore()};
    for(const [zone,dx,dy] of zones)placer(dx,dy,()=>{const m=dy>0?0:MARGE;g.beginPath();g.rect(0,-m,L,Ht+m);g.clip();chez(zone,()=>scene(false))});
    // ce qui dépasse de la zone du bas passe par-dessus celle du haut
    if(t.dy){
      const [zone,dx,dy]=zones[t.dy>0?1:0];
      chez(zones[t.dy>0?0:1][0],()=>FX.sansPorte=porteHautBas(7,H-1)); // la zone du haut a déjà sa porte ici
      placer(dx,dy,()=>chez(zone,cimes));FX.sansPorte=false;
    }
    // le héros marche de son ancienne place à la nouvelle, au rythme du décor
    const {x,y}=heros;
    heros.x=t.x+(x-t.x)*p;heros.y=t.y+(y-t.y)*p;heros.marche=true;
    hero();
    heros.x=x;heros.y=y;
    // la pierre repasse devant le héros : il traverse l'arche au lieu de marcher dessus
    if(t.dy){
      const [haute,basse]=t.dy>0?zones:[zones[1],zones[0]];
      let devant=false;
      const porteDevant=([zone,dx,dy],ligne)=>chez(zone,()=>{
        if(!devant&&porteHautBas(7,ligne)){devant=true;placer(dx,dy,()=>facade(7,ligne,false,false))}
      });
      porteDevant(haute,H-1);porteDevant(basse,0);
    }
  }else scene();
  if(FX.fondu){g.fillStyle=`rgba(0,0,0,${FX.fondu})`;g.fillRect(0,-MARGE,W*T,H*T+MARGE)}
  g.textAlign='center';g.textBaseline='middle';
  // interface compacte, sur la bordure de murs : la zone de jeu reste dégagée
  const fin_coeurs=16+heros.max*20;
  g.globalAlpha=.88;
  cadre(6,6,fin_coeurs+160,34);
  for(let i=0;i<heros.max;i++)icone(i<heros.pv?'coeur':'vide',24+i*20,23,16);
  g.fillStyle='#e9d9ae';g.font='bold 15px Georgia,serif';
  icone('piece',fin_coeurs+18,23,14);g.fillText(heros.or,fin_coeurs+40,23);
  icone('cle',fin_coeurs+68,23,16);g.fillText(heros.cles,fin_coeurs+90,23);
  g.fillText('Niv. '+etage,fin_coeurs+132,23);
  cadre(600,474,114,48);
  planCarte(657,498,100,36,12);
  g.globalAlpha=1;
  ARSENAL.hud();
  if(INV.ouvert)INV.dessiner();
  if(etat!=='jeu')ecranMort();
  if(FX.banniere>0)ecranNiveau();
  g.restore();
}

/* à la Dark Souls : le noir tombe, le texte rouge apparaît et grossit lentement */
const DUREE_MORT=5;
/* entre deux niveaux : « Niveau terminé », puis le suivant, sur fond noir qui se lève */
function ecranNiveau(){
  const t=DUREE_BANNIERE-FX.banniere;
  g.save();
  g.globalAlpha=Math.min(1,FX.banniere/.5);
  g.fillStyle='#08120e';g.fillRect(0,-MARGE,W*T,H*T+MARGE);
  g.fillStyle='#c9a45c';g.fillRect(180,212,360,3);g.fillRect(180,312,360,3);
  g.font='bold 40px Georgia,serif';g.fillStyle='#e9d9ae';
  g.fillText(t<1.6?'Niveau '+(etage-1)+' terminé':'Niveau '+etage,W*T/2,264,600);
  g.restore();
}
function ecranMort(){
  const t=DUREE_MORT-fin, doux=(debut,duree)=>Math.max(0,Math.min(1,(t-debut)/duree));
  g.save();
  g.fillStyle=`rgba(0,0,0,${.75*doux(0,1.5)+.25*doux(4.2,.8)})`;g.fillRect(0,-MARGE,W*T,H*T+MARGE);
  g.globalAlpha=doux(.6,1.6)*(1-doux(4.2,.8));
  // bandeau aux couleurs des menus : vert profond, double liseré doré, losanges
  g.fillStyle='#14261f';g.fillRect(0,194,720,140);
  for(const [y,ep,c] of [[194,3,'#c9a45c'],[201,1,'#6e5a32'],[326,1,'#6e5a32'],[331,3,'#c9a45c']]){g.fillStyle=c;g.fillRect(0,y,720,ep)}
  const losange=(x,y,r)=>{g.fillStyle='#e9d9ae';g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.fill()};
  losange(360,195,9);losange(360,333,9);
  g.save();
  g.translate(360,250);
  const zoom=1+t*.015;g.scale(zoom,zoom);
  g.font='bold 48px Georgia,serif';g.letterSpacing='3px';
  g.fillStyle='#06100b';g.fillText('VOUS ÊTES MORT',0,4,620);
  g.fillStyle='#d8493f';g.fillText('VOUS ÊTES MORT',0,0,620);
  g.restore();
  g.fillStyle='#6e5a32';g.fillRect(220,284,280,1);
  g.fillStyle='#e9d9ae';g.font='bold 19px Georgia,serif';g.fillText('◆  Niveau '+etage+'  ◆',360,306);
  g.restore();
}

/* salles visitées et leurs voisines, comme dans Isaac, centrées dans la zone donnée */
function planCarte(cx,cy,largeur,hauteur,maxi){
  const toutes=[...plan.values()];
  const vues=toutes.filter(r=>r.salle||toutes.some(v=>v.salle&&Math.abs(v.x-r.x)+Math.abs(v.y-r.y)===1));
  const xs=vues.map(r=>r.x), ys=vues.map(r=>r.y), x0=Math.min(...xs), y0=Math.min(...ys);
  const nx=Math.max(...xs)-x0+1, ny=Math.max(...ys)-y0+1;
  const cw=Math.min(maxi,largeur/nx,hauteur/ny*1.4), ch=cw/1.4, bord=cw>24?2:1;
  const ox=cx-nx*cw/2, oy=cy-ny*ch/2;
  const couleurs={boss:'#e4534b',tresor:'#ffc93c',boutique:'#46c98b'};
  for(const r of vues){
    const x=ox+(r.x-x0)*cw, y=oy+(r.y-y0)*ch, ici=r.x===pos[0]&&r.y===pos[1];
    g.fillStyle=ici?'#fff':r.salle?'#8fa89a':'#35493c';g.fillRect(x+bord,y+bord,cw-bord*2,ch-bord*2);
    if(couleurs[r.type]){g.fillStyle=couleurs[r.type];g.beginPath();g.arc(x+cw/2,y+ch/2,Math.min(6,ch/4),0,7);g.fill()}
  }
}
