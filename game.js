/* Roguelike : étages générés au hasard, sans fin. # mur, ~ eau, . sol, P porte */
let g=document.getElementById('jeu').getContext('2d'); // let : on peint parfois à part
const T=48, W=15, H=11;
const THEMES=['foret','lac','donjon'], GX=9, GY=7;
const DIRS=[[0,-1,7,0],[0,1,7,H-1],[-1,0,0,5],[1,0,W-1,5]]; // dx, dy, case de la porte
const AMELIOS=[
  {ico:'💪',nom:'Force : +1 dégât',effet:h=>h.force++},
  {ico:'⚡',nom:'Cadence : attaques plus rapides',effet:h=>h.cadence*=.8},
  {ico:'👢',nom:'Bottes : plus rapide',effet:h=>h.allure+=.6},
  {ico:'💖',nom:'Cœur : +1 cœur maximum',effet:h=>{h.max++;h.pv++}}
];
const hz=n=>Math.random()*n|0, parmi=l=>l[hz(l.length)];
let salle, pos, heros, etat, etage, plan, fin=0, touches=new Set();

/* murs, passages et obstacles d'une salle : tracés dès la création de l'étage, pour voir les voisines */
function tracer(r,plan,theme){
  const sol=Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>x===0||y===0||x===W-1||y===H-1?'#':'.'));
  for(const [dx,dy,x,y] of DIRS)if(plan.has((r.x+dx)+','+(r.y+dy)))sol[y][x]='P';
  if(r.type==='boss'){ // la porte vers le niveau suivant, fermée tant que le boss vit
    const libres=DIRS.filter(([dx,dy])=>!plan.has((r.x+dx)+','+(r.y+dy)));
    const [,,sx,sy]=libres.find(([dx,dy])=>plan.has((r.x-dx)+','+(r.y-dy)))||libres[0];
    sol[sy][sx]='P';r.sortie=[sx,sy];
  }
  const libreIci=(x,y)=>sol[y][x]==='.'&&Math.abs(x-7)>1&&(y<4||y>7); // larges allées entre les passages
  if(r.type==='normale'||r.type==='boss'){
    for(let n=r.type==='boss'?0:2+hz(5);n>0;n--){
      const i=2+hz(W-5), j=2+hz(H-5), c=theme==='lac'&&n%2?'~':'#';
      for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]])if(libreIci(i+u,j+v))sol[j+v][i+u]=c;
    }
  }
  r.sol=sol;
}
function genererEtage(n){
  const cible=Math.min(14,6+n+hz(2)), cle=(x,y)=>x+','+y;
  for(;;){
    const s=new Map([['4,3',{x:4,y:3,dist:0,type:'depart'}]]);
    const voisins=(x,y)=>DIRS.filter(([dx,dy])=>s.has(cle(x+dx,y+dy))).length;
    for(let i=0;i<500&&s.size<cible;i++){
      const a=parmi([...s.values()]), [dx,dy]=parmi(DIRS), x=a.x+dx, y=a.y+dy;
      if(x<0||y<0||x>=GX||y>=GY||s.has(cle(x,y))||voisins(x,y)!==1)continue;
      s.set(cle(x,y),{x,y,dist:a.dist+1,type:'normale'});
    }
    const culs=[...s.values()].filter(r=>r.dist&&voisins(r.x,r.y)===1).sort((a,b)=>b.dist-a.dist);
    if(culs.length<3||s.size<cible)continue;
    culs[0].type='boss';
    const [tresor,boutique]=culs.slice(1).sort(()=>Math.random()-.5);
    tresor.type='tresor';tresor.verrou=true;boutique.type='boutique';boutique.verrou=n>1;
    const normales=[...s.values()].filter(r=>r.type==='normale');
    (parmi(normales)||s.get('4,3')).cle=true;
    for(const r of s.values())tracer(r,s,THEMES[(n-1)%3]);
    return s;
  }
}
const ennemiVivant=o=>o.type==='e'||o.type==='B';
const nettoyee=()=>!salle.objets.some(ennemiVivant);
const touchable=o=>!o.fantome&&(ennemiVivant(o)||o.type==='M'); // un fantôme transparent ne se touche pas // les marchands aussi peuvent mourir
const cout=o=>Math.ceil(o.prix*(1+.2*heros.meurtres)); // +20 % par marchand tué
const creer=(x,y,type='e')=>{
  const boss=type==='B', pv=boss?10+etage*4:2+(etage/2|0);
  return {type,x,y,pv,max:pv,dx:0,dy:0,t:boss?1:.8,tir:2,touche:0,graine:Math.random()*7,
    motif:['charge','spirale','invocation'][(etage-1)%3],
    sprite:boss?[109,110,111][(etage-1)%3]:parmi([108,121,122,120])};
};
/* un marchand attaqué (ou méfiant) devient aussi fort qu'un boss */
function facher(m){
  const pv=10+etage*4;
  Object.assign(m,{type:'B',marchand:true,pv,max:pv,dx:0,dy:0,t:.5,tir:1.5,graine:0,sprite:84,motif:'magie'});
  ARSENAL.message='Le marchand se rebiffe !';ARSENAL.duree=2;
}
/* un bouquet de champignons sur une case libre */
function pousser(sol,objets){
  for(let i=0;i<60;i++){
    const x=2+hz(W-4), y=2+hz(H-4);
    if(sol[y][x]==='.'){objets.push({type:'f',x,y});FX.eclats(x,y,'#e4534b',8,2);return}
  }
}
function remplir(r){
  const theme=THEMES[(etage-1)%3], objets=[];
  const sol=r.sol, sortie=r.sortie; // murs et passages tracés avec l'étage
  if(r.type==='normale')for(let n=2+hz(3)+Math.min(2,etage>>1),i=0;n>0&&i<200;i++){
    const x=3+hz(W-6), y=3+hz(H-6);
    if(sol[y][x]==='.'){objets.push(creer(x,y));n--}
  }
  // les champignons poussent dehors, pas dans le donjon
  if(r.type==='normale'&&theme!=='donjon'&&Math.random()<.45)for(let n=1+hz(2);n>0;n--)pousser(sol,objets);
  if(r.type==='boss')objets.push(creer(7,3,'B'));
  if(r.cle)objets.push({type:'k',x:r.type==='tresor'?9:7,y:5});
  if(r.type==='depart'&&etage===1)objets.push({type:'C',x:5,y:5});
  if(r.type==='tresor')objets.push(heros.armes.filter(a=>a!=='bombes').length<2?{type:'C',x:7,y:5}:{type:'a',x:7,y:5,bonus:parmi(AMELIOS)});
  if(r.type==='boutique'){
    const m={type:'M',x:7,y:3,touche:0};objets.push(m);
    // à partir de 3 meurtres : 25 % de chances d'attaque à vue, +25 % par meurtre ensuite
    if(Math.random()<(heros.meurtres-2)*.25)facher(m);
    const bonus=parmi(AMELIOS);
    [{ico:'🧪',prix:3,effet:h=>h.rouges++},{ico:'🗝️',prix:5,effet:h=>h.cles++},{ico:bonus.ico,prix:10,effet:bonus.effet,nom:bonus.nom}]
      .forEach((a,i)=>objets.push({type:'m',x:4+i*3,y:6,...a}));
  }
  return {sol,objets,sortie,theme,donjon:theme==='donjon',type:r.type,net:false};
}
function charger(){
  const r=plan.get(pos.join());
  r.salle||=remplir(r);
  salle=r.salle;salle.boules=[];salle.zones=[];
  FX.parts=[];ARSENAL.vider();
}
function descendre(){
  etage++;plan=genererEtage(etage);pos=[4,3];
  heros.x=7;heros.y=7;heros.grace=1;charger();FX.fondu=1;
  ARSENAL.message='Niveau '+etage;ARSENAL.duree=2;
}
function nouveau(){
  heros={x:3,y:5,dx:0,dy:1,pv:3,max:3,cles:0,coup:0,invincible:0,marche:false,gauche:false,poussiere:0,
    meurtres:0,rouges:0,bleues:0,or:0,vitesse:0,armes:[],arme:0,grace:0,recharge:0,stock:0,pousse:0,force:0,cadence:1,allure:4,bonus:[]};
  etat='jeu';INV.ouvert=false;FX.glisse=null;FX.banniere=0;etage=0;descendre();heros.x=3;heros.y=5;
}
function changer(dx,dy){
  if(!plan.has((pos[0]+dx)+','+(pos[1]+dy))){ // la sortie de la salle du boss
    FX.banniere=DUREE_BANNIERE;return descendre();
  }
  FX.glisser(dx,dy); // photo de l'ancienne salle avant de la quitter
  pos=[pos[0]+dx,pos[1]+dy];
  if(dx)heros.x=dx>0?1:W-2;else heros.y=dy>0?1:H-2; // devant la porte, pas dedans
  heros.grace=1;charger();SON.salle();
}
/* salle située derrière la porte de la case (x,y) */
function derriere(x,y){
  const d=DIRS.find(d=>d[2]===x&&d[3]===y);
  return d&&plan.get((pos[0]+d[0])+','+(pos[1]+d[1]));
}
function libre(x,y,joueur,fantome){
  // boîte un peu plus petite que la case
  return [[.22,.45],[.78,.45],[.22,.9],[.78,.9]].every(([a,b])=>{
    const cx=Math.floor(x+a), cy=Math.floor(y+b), c=salle.sol[cy]?.[cx];
    if(c==='P'){
      const r=derriere(cx,cy);
      if(!joueur||!nettoyee()||!heros.armes.length)return false; // pas de sortie sans arme
      if(r?.verrou){
        if(!heros.cles)return false;
        heros.cles--;r.verrou=false;SON.porte();FX.eclats(cx,cy,'#ffc93c',20);
      }
      return true;
    }
    if(c===undefined)return joueur;
    // les murs d'une porte sont pleins : pas de coin arrondi où se glisser
    const contrePorte=c==='#'&&DIRS.some(([,,px,py])=>salle.sol[py][px]==='P'&&Math.abs(px-cx)+Math.abs(py-cy)===1);
    return c==='.'||fantome||(!contrePorte&&coinLibre(x+a-cx,y+b-cy,cx,cy));
  });
}
/* arbres et eau ont les coins arrondis : (u,v) = position dans la case */
function coinLibre(u,v,cx,cy,r=.35){
  const du=u<r?r-u:u>1-r?u-1+r:0, dv=v<r?r-v:v>1-r?v-1+r:0;
  if(!du||!dv||du*du+dv*dv<=r*r)return false;
  // un coin ne s'arrondit que s'il dépasse : les deux cases voisines sont libres
  return salle.sol[cy]?.[cx+(u<.5?-1:1)]==='.'&&salle.sol[cy+(v<.5?-1:1)]?.[cx]==='.';
}
function bouger(e,dx,dy){
  // coffres solides (sauf pour un fantôme en train de traverser)
  const coffre=(x,y)=>!e.fantome&&salle.objets.some(o=>o.type==='C'&&Math.abs(o.x-x)<.7&&Math.abs(o.y-y)<.55);
  const passe=(x,y)=>libre(x,y,e===heros,e.fantome)&&(!coffre(x,y)||coffre(e.x,e.y));
  const bx=passe(e.x+dx,e.y); if(bx)e.x+=dx;
  const by=passe(e.x,e.y+dy); if(by)e.y+=dy;
  // bloqué par un coin en allant tout droit : on glisse sur le côté pour le contourner
  if(dx&&!dy&&!bx)for(const d of [.1,-.1,.2,-.2,.3,-.3,.4,-.4,.5,-.5]){
    const pas=Math.sign(d)*Math.min(Math.abs(dx),Math.abs(d));
    if(passe(e.x+dx,e.y+d)&&passe(e.x,e.y+pas)){e.y+=pas;break}
  }
  if(dy&&!dx&&!by)for(const d of [.1,-.1,.2,-.2,.3,-.3,.4,-.4,.5,-.5]){
    const pas=Math.sign(d)*Math.min(Math.abs(dy),Math.abs(d));
    if(passe(e.x+d,e.y+dy)&&passe(e.x+pas,e.y)){e.x+=pas;break}
  }
}
const proche=(a,x,y,r)=>Math.hypot(a.x-x,a.y-y)<r;

function blesser(o,degats,dx,dy){
  if(o.fantome)return; // ni épée, ni flèche, ni champignon
  if(o.type==='M'){facher(o);CINEMA.defi()}
  o.pv-=degats+heros.force;o.touche=o.invul=.4*Math.min(1,heros.cadence);
  bouger(o,dx,dy);
  FX.eclats(o.x,o.y,'#fff3b0');FX.secousse=Math.max(FX.secousse,.12);SON.impact();
  if(o.pv>0||!salle.objets.includes(o))return;
  FX.eclats(o.x,o.y,'#b98cff',24,5);salle.objets.splice(salle.objets.indexOf(o),1);SON.mort();
  if(o.marchand)return pillage(o);
  if(Math.random()<.6)salle.objets.push({type:'o',x:o.x,y:o.y});
}
/* marchand tué : un peu d'or, un de ses articles, le reste disparaît par magie */
function pillage(m){
  const articles=salle.objets.filter(o=>o.type==='m');
  salle.objets=salle.objets.filter(o=>o.type!=='m');
  for(const a of articles)FX.eclats(a.x,a.y,'#c77dff',30,4);
  if(articles.length)salle.objets.push({...parmi(articles),prix:0,x:m.x,y:Math.min(H-2,m.y+1)});
  for(let n=3+hz(4);n>0;n--)salle.objets.push({type:'o',x:m.x-2+Math.random()*4,y:Math.min(H-2,m.y+Math.random()*2)});
  heros.meurtres++;
  ARSENAL.message=heros.meurtres<3?'Les marchands augmentent leurs prix !':'Les marchands se méfient de toi…';ARSENAL.duree=3;
}
function toucherHeros(dx,dy){
  const h=heros;
  if(h.invincible>0||h.grace>0||etat!=='jeu')return;
  h.pv--;h.invincible=1.2;bouger(h,dx,dy);
  FX.eclats(h.x,h.y,'#ff4d4d',12);FX.secousse=.3;SON.blesse();
  if(h.pv<=0){etat='perdu';fin=DUREE_MORT;INV.ouvert=false;SON.perdu()}
}
function recompense(){
  salle.net=true;
  if(salle.type==='boss'){
    salle.sol[5][7]='.';
    // la porte de sortie s'ouvre
    const [sx,sy]=salle.sortie;SON.porte();FX.eclats(sx,sy,'#ffc93c',30);
    salle.objets.push({type:'a',x:10,y:6,bonus:parmi(AMELIOS)},{type:'o',x:4,y:6},{type:'o',x:5,y:7});
  }else if(salle.type==='normale'){
    const n=Math.random(), type=n<.15?'k':n<.3?'h':n<.65?'o':null;
    if(type)salle.objets.push({type,x:7,y:5});
    SON.porte();
  }
}
function ramasser(o){
  const h=heros;
  if(o.type==='m'){
    if(salle.objets.some(x=>x.marchand))return false; // pas de vente pendant la bagarre
    if(h.or<cout(o))return false;
    h.or-=cout(o);o.effet(h);if(o.nom)h.bonus.push(o.ico);
  }else if(o.type==='a'){o.bonus.effet(h);h.bonus.push(o.bonus.ico);ARSENAL.message=o.bonus.nom;ARSENAL.duree=2.5}
  else if(o.type==='k')h.cles++;
  else if(o.type==='o')h.or++;
  else if(o.type==='f'){h.stock+=3;if(!h.armes.includes('bombes'))h.armes.push('bombes');ARSENAL.message='+3 champignons';ARSENAL.duree=1.2}
  else o.type==='h'?h.rouges++:h.bleues++;
  o.type==='o'||o.type==='k'?SON.cle():SON.coeur();
  FX.eclats(o.x,o.y,'#ffe066',14);
  return true;
}

function maj(dt){
  const h=heros;
  h.marche=false;
  if(MENU.ouvert||INV.ouvert||FX.glisse)return;
  if(etat!=='jeu'){if((fin-=dt)<=0)nouveau();return}
  if(FX.banniere>0)return; // on laisse l'écran de niveau s'afficher
  // première rencontre avec un boss : il se présente
  const chef=salle.objets.find(o=>o.type==='B'&&!o.marchand&&!o.presente);
  if(chef){chef.presente=true;CINEMA.defi(chef.sprite);return}
  const a=c=>touches.has(c);
  const dx=a('ArrowRight')-a('ArrowLeft'), dy=a('ArrowDown')-a('ArrowUp');
  salle.toiles=salle.toiles?.filter(t=>(t.t-=dt)>0); // chaque toile dure 3 s
  if(dx||dy){
    h.dx=dx;h.dy=dx?0:dy;h.marche=true;
    if(dx)h.gauche=dx<0;
    const englue=salle.toiles?.some(t=>proche(t,h.x,h.y,.7));
    const n=Math.hypot(dx,dy), v=(h.allure+(h.vitesse>0?2:0))*(englue?.45:1);
    bouger(h,dx/n*v*dt,dy/n*v*dt);
    // aide à s'aligner sur les portes
    const k=Math.min(1,dt*10);
    if(!dy&&Math.abs(h.y-5)<.6&&(h.x<1.3||h.x>W-2.3))h.y+=(5-h.y)*k;
    if(!dx&&Math.abs(h.x-7)<.6&&(h.y<1.3||h.y>H-2.3))h.x+=(7-h.x)*k;
    if((h.poussiere-=dt)<=0){h.poussiere=.18;FX.eclats(h.x,h.y,'#d9cba855',2,.8)}
  }
  h.coup-=dt;h.invincible-=dt;h.grace-=dt;h.vitesse-=dt;
  SON.ambiance(dt,salle.donjon);
  if(h.x<-.4)return changer(-1,0);
  if(h.x>W-.6)return changer(1,0);
  if(h.y<-.4)return changer(0,-1);
  if(h.y>H-.6)return changer(0,1);
  ARSENAL.maj(dt);

  majProjectiles(dt);
  for(const o of [...salle.objets]){
    if(!salle.objets.includes(o))continue; // déjà disparu pendant cette image
    const retirer=()=>salle.objets.splice(salle.objets.indexOf(o),1);
    if(o.type==='M'){
      o.touche-=dt;
      if(h.coup>0&&o.touche<=0&&proche(o,h.x+h.dx*.9,h.y+h.dy*.9,.9))blesser(o,2,0,0);
      continue;
    }
    if(o.type==='C'){
      if(!o.ouvert&&proche(o,h.x,h.y,.9)&&h.armes.filter(a=>a!=='bombes').length<2)ARSENAL.ouvrir(o);
      continue;
    }
    if(o.type==='T'){if(proche(o,h.x,h.y,.6))return descendre();continue}
    if(!ennemiVivant(o)){
      if(proche(o,h.x,h.y,.7)&&ramasser(o))retirer();
      continue;
    }
    const boss=o.type==='B', gros=boss&&!o.marchand;
    o.touche-=dt;
    if(boss){if(o.touche<=0)MOTIFS[o.motif](o,dt)}
    else{
      if((o.t-=dt)<=0){
        const vise=proche(o,h.x,h.y,5);
        const vx=vise?h.x-o.x:Math.random()-.5, vy=vise?h.y-o.y:Math.random()-.5, n=Math.hypot(vx,vy)||1;
        o.dx=vx/n;o.dy=vy/n;o.t=.6;
      }
      if(o.sprite===121){ // fantôme : traverse arbres et eau de temps en temps
        o.phase=(o.phase??2+Math.random()*4)-dt;
        if(o.phase<=0){
          if(!o.fantome){o.fantome=true;o.phase=1+Math.random()*2}
          else if(libre(o.x,o.y)){o.fantome=false;o.phase=3+Math.random()*4} // jamais coincé dans un arbre
        }
      }
      if(o.sprite===122&&(o.tisse=(o.tisse??1.5+Math.random()*3)-dt)<=0){ // araignée : une seule toile
        o.tisse=4+Math.random()*2;(salle.toiles||=[]).push({x:o.x,y:o.y,t:3}); // puis elle en repose une
      }
      const v=1.4+etage*.1;
      if(o.touche<=0)bouger(o,o.dx*v*dt,o.dy*v*dt);
      o.x=Math.max(1,Math.min(W-2,o.x));o.y=Math.max(1,Math.min(H-2,o.y));
    }
    if(h.coup>0&&o.touche<=0&&proche(o,h.x+h.dx*.9,h.y+h.dy*.9,gros?1.1:.8)){
      blesser(o,2,h.dx*.8,h.dy*.8); // l'épée tape fort et repousse
      if(o.pv<=0)continue;
    }
    if(o.touche<=0&&proche(o,h.x,h.y,gros?.9:.65))toucherHeros(o.dx*.7,o.dy*.7);
  }
  if(!salle.net&&nettoyee())recompense();
}

function presser(code){
  SON.activer();
  if(code==='Escape'&&!INV.ouvert)return MENU.basculer();
  if(MENU.ouvert)return;
  if(code==='KeyM')return SON.couper();
  if(code==='KeyR')return etat==='jeu'?MENU.confirmer(false):nouveau();
  if(etat==='jeu'&&!FX.glisse){
    if(code==='Escape'&&INV.ouvert){INV.ouvert=false;return}
    if(code==='KeyI'||code==='Tab'){INV.ouvert=!INV.ouvert;return}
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
