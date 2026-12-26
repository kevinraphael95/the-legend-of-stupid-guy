const g=document.getElementById('jeu').getContext('2d'), T=48, W=15, H=11;

/* Salles : # arbre, ~ eau, . sol, e ennemi, k clé, D porte, h cœur, B gardien */
const SALLES={
'0,0':['###############','#.....#.......#','#..##.........#','#..##....~~...#','#........~~...#','#..............','#....#........#','#.........##..#','#..e......##..#','#.............#','#######D#######'],
'1,0':['###############','#.....e.......#','#..~~~....##..#','#..~~~....##..#','#.............#','..........e...#','#....##.......#','#....##....h..#','#..e..........#','#.............#','#######.#######'],
'1,1':['#######.#######','#.............#','#.##.......##.#','#.#....e....#.#','#.............#','#...e..k..e...#','#.............#','#.#....e....#.#','#.##.......##.#','#.............#','###############'],
'0,1':['#######.#######','#.............#','#..~.......~..#','#.............#','#.............#','#......B......#','#.............#','#.............#','#..~.......~..#','#......h......#','###############']};

let salle, pos, heros, etat, touches=new Set();
const cache={};
function charger(){
  const id=pos.join(',');
  if(!cache[id]){
    const objets=[];
    const sol=SALLES[id].map((l,y)=>[...l].map((c,x)=>{
      if('ekhB'.includes(c)){objets.push({type:c,x,y,pv:c==='B'?8:2,dx:0,dy:0,t:0,touche:0});return '.'}
      return c;
    }));
    cache[id]={sol,objets};
  }
  salle=cache[id];
}
function nouveau(){
  for(const k in cache)delete cache[k];
  pos=[0,0];heros={x:3,y:5,dx:0,dy:1,pv:3,max:3,cle:false,coup:0,invincible:0};etat='jeu';charger();
}
function libre(x,y){
  // boîte un peu plus petite que la case
  return [[.15,.3],[.85,.3],[.15,.9],[.85,.9]].every(([a,b])=>{
    const cx=Math.floor(x+a), cy=Math.floor(y+b), c=salle.sol[cy]?.[cx];
    if(c==='D'&&heros.cle){salle.sol[cy][cx]='.';return true}
    return c===undefined||c==='.';
  });
}
function bouger(e,dx,dy){
  if(libre(e.x+dx,e.y))e.x+=dx;
  if(libre(e.x,e.y+dy))e.y+=dy;
}
const proche=(a,x,y,r)=>Math.hypot(a.x-x,a.y-y)<r;

function maj(dt){
  if(etat!=='jeu')return;
  const h=heros, a=(...k)=>k.some(c=>touches.has(c));
  let dx=a('ArrowRight','KeyD')-a('ArrowLeft','KeyA'), dy=a('ArrowDown','KeyS')-a('ArrowUp','KeyW');
  if(dx||dy){
    h.dx=dx;h.dy=dx?0:dy;
    const n=Math.hypot(dx,dy);bouger(h,dx/n*4*dt,dy/n*4*dt);
  }
  h.coup-=dt;h.invincible-=dt;
  // changement de salle
  if(h.x<-.4){pos[0]--;h.x=W-1;charger()}
  else if(h.x>W-.6){pos[0]++;h.x=0;charger()}
  else if(h.y<-.4){pos[1]--;h.y=H-1;charger()}
  else if(h.y>H-.6){pos[1]++;h.y=0;charger()}

  for(const o of [...salle.objets]){
    const retirer=()=>salle.objets.splice(salle.objets.indexOf(o),1);
    if(o.type==='k'||o.type==='h'){
      if(proche(o,h.x,h.y,.7)){
        if(o.type==='k')h.cle=true;else h.pv=Math.min(h.max,h.pv+1);
        retirer();
      }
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
      o.pv--;o.touche=.4;bouger(o,h.dx*.6,h.dy*.6);
      if(o.pv<=0){retirer();if(o.type==='B')etat='gagne';continue}
    }
    if(h.invincible<=0&&o.touche<=0&&proche(o,h.x,h.y,o.type==='B'?.9:.65)){
      h.pv--;h.invincible=1.2;bouger(h,o.dx*.7,o.dy*.7);
      if(h.pv<=0)etat='perdu';
    }
  }
}

/* ---------- Images (Kenney, CC0) : 12 tuiles de 16 px par ligne ---------- */
const VILLE=new Image(), DONJON=new Image();
VILLE.src='assets/tilemap_town_packed.png';
DONJON.src='assets/tilemap_dungeon_packed.png';
function tuile(img,n,x,y,taille=T,angle=0,miroir=false){
  g.save();
  g.translate(x*T+T/2,y*T+T/2);g.rotate(angle);if(miroir)g.scale(-1,1);
  g.drawImage(img,n%12*16,(n/12|0)*16,16,16,-taille/2,-taille/2,taille,taille);
  g.restore();
}
const ENNEMIS=[108,121,122,120]; // gelée, fantôme, araignée, chauve-souris

function dessiner(){
  g.imageSmoothingEnabled=false;
  g.textAlign='center';g.textBaseline='middle';
  const donjon=pos[1]===1; // les salles du bas sont sous terre
  salle.sol.forEach((l,y)=>l.forEach((c,x)=>{
    const varie=(x*7+y*13)%11;
    if(donjon)tuile(DONJON,varie?48:49,x,y);
    else tuile(VILLE,varie===0?2:varie<3?1:0,x,y);
    if(c==='#')donjon?tuile(DONJON,40,x,y):tuile(VILLE,(x+y)%5?28:5,x,y);
    if(c==='~'){
      g.fillStyle='#3b7fc4';g.fillRect(x*T,y*T,T,T);
      g.fillStyle='#9bd3f0';g.fillRect(x*T+8+Math.sin(Date.now()/400+x+y)*4,y*T+20,18,4);
    }
    if(c==='D')tuile(DONJON,45,x,y);
  }));
  salle.objets.forEach((o,i)=>{
    g.globalAlpha=o.touche>0?.4:1;
    if(o.type==='k')tuile(VILLE,117,o.x,o.y);
    else if(o.type==='h')tuile(DONJON,115,o.x,o.y);
    else if(o.type==='B')tuile(DONJON,109,o.x,o.y,T*2);
    else tuile(DONJON,ENNEMIS[(i+pos[0]+pos[1])%4],o.x,o.y);
    g.globalAlpha=1;
  });
  const h=heros;
  if(h.dx)h.gauche=h.dx<0;
  // l'épée pointe vers le haut dans l'image : on la tourne
  const epee=()=>tuile(DONJON,104,h.x+h.dx*.75,h.y+h.dy*.75,T,Math.atan2(h.dy,h.dx)+Math.PI/2);
  if(h.coup>0&&h.dy<0)epee();
  g.globalAlpha=h.invincible>0&&Date.now()%200<100?.3:1;
  tuile(DONJON,85,h.x,h.y,T,0,h.gauche);
  g.globalAlpha=1;
  if(h.coup>0&&h.dy>=0)epee();
  g.fillStyle='#000a';g.fillRect(6,6,190,34);
  g.font='22px system-ui';g.fillStyle='#fff';
  g.fillText('❤️'.repeat(Math.max(0,h.pv))+(h.cle?' 🗝️':''),100,24);
  if(etat!=='jeu'){
    g.fillStyle='#000c';g.fillRect(0,200,W*T,130);
    g.fillStyle='#ffd86b';g.font='bold 34px system-ui';
    g.fillText(etat==='gagne'?'Le bois est sauvé !':'Tu es tombé…',W*T/2,245);
    g.font='20px system-ui';g.fillText('R pour recommencer',W*T/2,295);
  }
}

function presser(code){
  if(code==='KeyR')return nouveau();
  if(code==='Space'&&heros.coup<-.15)heros.coup=.25;
  touches.add(code);
}
addEventListener('keydown',e=>{
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  if(!e.repeat)presser(e.code);
});
addEventListener('keyup',e=>touches.delete(e.code));
addEventListener('blur',()=>touches.clear());
document.querySelectorAll('#pad button').forEach(b=>{
  b.onpointerdown=()=>presser(b.dataset.k);
  b.onpointerup=b.onpointerleave=b.onpointercancel=()=>touches.delete(b.dataset.k);
});

let avant=performance.now();
function boucle(t){
  maj(Math.min(.05,(t-avant)/1000));avant=t;
  dessiner();requestAnimationFrame(boucle);
}
nouveau();requestAnimationFrame(boucle);
