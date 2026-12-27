const g=document.getElementById('jeu').getContext('2d'), T=48, W=15, H=11;

/* Monde de 4 x 3 zones : # arbre ou mur, ~ eau, . sol, e ennemi, C coffre, k clé, h potion rouge, v potion bleue, D porte, B gardien */
const MX=4, MY=3;
const BIOMES=[['prairie','foret','lac','foret'],['foret','prairie','foret','lac'],['foret','lac','prairie','donjon']];
function generer(x,y){
  let graine=(x+1)*7919+(y+1)*104729;
  const alea=n=>(graine=(graine*48271)%2147483647)%n;
  const b=BIOMES[y][x], boss=b==='donjon';
  const m=Array.from({length:H},(_,j)=>Array.from({length:W},(_,i)=>i===0||j===0||i===W-1||j===H-1?'#':'.'));
  const couloir=(i,j)=>(j>=4&&j<=6)||(i>=6&&i<=8);
  const poser=(c,i,j)=>{if(m[j][i]==='.'&&!couloir(i,j))m[j][i]=c;else return false;return true};
  const semer=(c,n)=>{for(let essais=0;n>0&&essais<200;essais++)if(poser(c,2+alea(W-4),2+alea(H-4)))n--};
  // passages vers les voisins (la zone du gardien n'a qu'une entrée, au nord)
  const ferme=(i,j)=>i<0||j<0||i>=MX||j>=MY||BIOMES[j][i]==='donjon';
  if(!boss){
    for(const j of [4,5,6]){if(!ferme(x-1,y))m[j][0]='.';if(!ferme(x+1,y))m[j][W-1]='.'}
    for(const i of [6,7,8]){if(!ferme(x,y-1))m[0][i]='.';if(!ferme(x,y+1))m[H-1][i]='.'}
    if(y+1<MY&&BIOMES[y+1][x]==='donjon')m[H-1][7]='D';
  }else m[0][7]='.';
  const blocs={foret:11,prairie:3,lac:6,donjon:4}[b];
  for(let n=0;n<blocs;n++){
    const i=1+alea(W-3), j=1+alea(H-3), c=b==='lac'&&n<4?'~':'#';
    for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]])poser(c,i+u,j+v);
  }
  if(boss){m[5][7]='B';semer('h',2)}
  else{
    if(x||y)semer('e',2+alea(3));else m[5][5]='C'; // coffre de départ, sans ennemi
    if(x===2&&y===1)m[5][7]='C';
    if(x===0&&y===2)semer('k',1);
    if((x+y)%2)semer('h',1);
    if(b==='lac')semer('v',1);
  }
  return m.map(l=>l.join(''));
}

let salle, pos, heros, etat, touches=new Set();
const cache={};
function charger(){
  const id=pos.join(',');
  if(!cache[id]){
    const objets=[], donjon=BIOMES[pos[1]][pos[0]]==='donjon';
    const sol=generer(...pos).map((l,y)=>[...l].map((c,x)=>{
      if('ekhvBC'.includes(c)){
        objets.push({type:c,x,y,pv:c==='B'?8:2,dx:0,dy:0,t:0,touche:0,
          sprite:ENNEMIS[(objets.length+pos[0]+pos[1])%4],graine:Math.random()*7});
        return '.';
      }
      return c;
    }));
    cache[id]={sol,objets,donjon};
  }
  salle=cache[id];
  FX.parts=[];ARSENAL.vider();
}
function nouveau(){
  for(const k in cache)delete cache[k];
  pos=[0,0];heros={x:3,y:5,dx:0,dy:1,pv:3,max:3,cle:false,coup:0,invincible:0,marche:false,gauche:false,poussiere:0,
    rouges:0,bleues:0,or:0,vitesse:0,armes:[],arme:0,grace:0,recharge:0,stock:3,meche:0};
  ARSENAL.duree=0;
  etat='jeu';INV.ouvert=false;FX.glisse=null;FX.fondu=1;charger();
}
function changer(dx,dy){
  FX.glisser(dx,dy); // photo de l'ancienne zone avant de la quitter
  pos[0]+=dx;pos[1]+=dy;
  if(dx)heros.x=dx>0?0:W-1;else heros.y=dy>0?0:H-1;
  heros.grace=1;charger(); // protégé à l'arrivée, sans clignoterSON.salle();
}
function libre(x,y){
  // boîte un peu plus petite que la case
  return [[.15,.3],[.85,.3],[.15,.9],[.85,.9]].every(([a,b])=>{
    const cx=Math.floor(x+a), cy=Math.floor(y+b), c=salle.sol[cy]?.[cx];
    if(c==='D'&&heros.cle){salle.sol[cy][cx]='.';FX.eclats(cx,cy,'#c9a06a',20);SON.porte();return true}
    return c===undefined||c==='.';
  });
}
function bouger(e,dx,dy){
  if(libre(e.x+dx,e.y))e.x+=dx;
  if(libre(e.x,e.y+dy))e.y+=dy;
}
const proche=(a,x,y,r)=>Math.hypot(a.x-x,a.y-y)<r;

const ennemiVivant=o=>o.type==='e'||o.type==='B';
function blesser(o,degats,dx,dy){
  o.pv-=degats;o.touche=.4;bouger(o,dx,dy);
  FX.eclats(o.x,o.y,'#fff3b0');FX.secousse=Math.max(FX.secousse,.12);SON.impact();
  if(o.pv>0)return;
  FX.eclats(o.x,o.y,'#b98cff',24,5);salle.objets.splice(salle.objets.indexOf(o),1);SON.mort();
  salle.objets.push({type:'o',x:o.x,y:o.y});
  if(o.type==='B'){etat='gagne';SON.gagne()}
}
function toucherHeros(dx,dy){
  const h=heros;
  if(h.invincible>0||h.grace>0||etat!=='jeu')return;
  h.pv--;h.invincible=1.2;bouger(h,dx,dy);
  FX.eclats(h.x,h.y,'#ff4d4d',12);FX.secousse=.3;SON.blesse();
  if(h.pv<=0){etat='perdu';SON.perdu()}
}
function maj(dt){
  const h=heros;
  h.marche=false;
  if(etat!=='jeu'||MENU.ouvert||INV.ouvert||FX.glisse)return;
  const a=(...k)=>k.some(c=>touches.has(c));
  const dx=a('ArrowRight','KeyD')-a('ArrowLeft','KeyA'), dy=a('ArrowDown','KeyS')-a('ArrowUp','KeyW');
  if(dx||dy){
    h.dx=dx;h.dy=dx?0:dy;h.marche=true;
    if(dx)h.gauche=dx<0;
    const n=Math.hypot(dx,dy);const v=h.vitesse>0?6:4;
    bouger(h,dx/n*v*dt,dy/n*v*dt);
    h.poussiere-=dt;
    if(h.poussiere<=0){h.poussiere=.18;SON.pas();FX.eclats(h.x,h.y,'#d9cba855',2,.8)}
  }
  h.coup-=dt;h.invincible-=dt;h.grace-=dt;h.vitesse-=dt;
  SON.ambiance(dt,salle.donjon);
  ARSENAL.maj(dt);
  if(h.x<-.4)return changer(-1,0);
  if(h.x>W-.6)return changer(1,0);
  if(h.y<-.4)return changer(0,-1);
  if(h.y>H-.6)return changer(0,1);

  for(const o of [...salle.objets]){
    const retirer=()=>salle.objets.splice(salle.objets.indexOf(o),1);
    if('khvo'.includes(o.type)){
      if(proche(o,h.x,h.y,.7)){
        if(o.type==='k'){h.cle=true;SON.cle()}
        else if(o.type==='o'){h.or++;SON.cle()}
        else{o.type==='h'?h.rouges++:h.bleues++;SON.coeur()}
        FX.eclats(o.x,o.y,'#ffe066',14);
        retirer();
      }
      continue;
    }
    if(o.type==='C'){
      if(!o.ouvert&&proche(o,h.x,h.y,.9)&&h.armes.length<2)ARSENAL.ouvrir(o);
      continue;
    }
    o.t-=dt;o.touche-=dt;
    if(o.t<=0){
      const vise=o.type==='B'||proche(o,h.x,h.y,4);
      const vx=vise?h.x-o.x:Math.random()-.5, vy=vise?h.y-o.y:Math.random()-.5, n=Math.hypot(vx,vy)||1;
      o.dx=vx/n;o.dy=vy/n;o.t=.6;
    }
    const v=o.type==='B'?2:1.5;
    if(o.touche<=0)bouger(o,o.dx*v*dt,o.dy*v*dt);
    // les ennemis restent dans la salle
    o.x=Math.max(1,Math.min(W-2,o.x));o.y=Math.max(1,Math.min(H-2,o.y));
    if(h.coup>0&&o.touche<=0&&proche(o,h.x+h.dx*.9,h.y+h.dy*.9,o.type==='B'?1.1:.8)){
      blesser(o,2,h.dx*.8,h.dy*.8); // l'épée tape fort et repousse
      if(o.pv<=0)continue;
    }
    if(o.touche<=0&&proche(o,h.x,h.y,o.type==='B'?.9:.65))toucherHeros(o.dx*.7,o.dy*.7);
  }
}

function presser(code){
  SON.activer();
  if(code==='Escape'&&!INV.ouvert)return MENU.basculer();
  if(MENU.ouvert)return;
  if(code==='KeyM')return SON.couper();
  if(code==='KeyR')return nouveau();
  if(etat==='jeu'&&!FX.glisse){
    if(code==='Escape'&&INV.ouvert){INV.ouvert=false;return}
    if(code==='KeyI'||code==='Tab'||code==='KeyC'){
      const vue=code==='KeyC'?'carte':'sac';
      INV.ouvert=!(INV.ouvert&&INV.vue===vue);INV.vue=vue;return; // même bouton : on ferme
    }
    if(INV.ouvert)return INV.touche(code);
    if(code==='Space')ARSENAL.attaquer();
    if(code==='KeyE')return ARSENAL.changer();
  }
  touches.add(code);
}
addEventListener('keydown',e=>{
  if(MENU.attente?.type==='touches'){
    e.preventDefault();
    if(e.code==='Escape'){MENU.attente=null;MENU.dessiner()}else MENU.assigner(e.code);
    return;
  }
  const code=MENU.traduire(e.code);
  if(MENU.ouvert)return MENU.toucheMenu(e);
  if(!code)return;
  e.preventDefault();
  if(!e.repeat)presser(code);
});
addEventListener('keyup',e=>touches.delete(MENU.traduire(e.code)));
addEventListener('blur',()=>touches.clear());
document.querySelectorAll('#pad button').forEach(b=>{
  b.onpointerdown=()=>presser(b.dataset.k);
  b.onpointerup=b.onpointerleave=b.onpointercancel=()=>touches.delete(b.dataset.k);
});

let avant=performance.now();
function boucle(t){
  const dt=Math.max(0,Math.min(.05,(t-avant)/1000));avant=t;
  MANETTE.lire();maj(dt);FX.maj(dt);
  dessiner();requestAnimationFrame(boucle);
}
nouveau();MENU.aller('titre');requestAnimationFrame(boucle);
