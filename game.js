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

function emoji(t,x,y,taille=38){
  g.font=taille+'px system-ui';g.fillText(t,x*T+T/2,y*T+T/2);
}
function dessiner(){
  g.textAlign='center';g.textBaseline='middle';
  salle.sol.forEach((l,y)=>l.forEach((c,x)=>{
    g.fillStyle=c==='~'?'#3b7fc4':(x+y)%2?'#6fae55':'#76b65b';g.fillRect(x*T,y*T,T,T);
    if(c==='#')emoji('🌲',x,y,44);
    if(c==='~')emoji('〰️',x,y,24);
    if(c==='D')emoji('🚪',x,y,44);
  }));
  const icone={e:'👾',k:'🗝️',h:'❤️',B:'🐉'};
  for(const o of salle.objets){
    g.globalAlpha=o.touche>0?.4:1;emoji(icone[o.type],o.x,o.y,o.type==='B'?70:36);g.globalAlpha=1;
  }
  const h=heros;
  g.globalAlpha=h.invincible>0&&Date.now()%200<100?.3:1;emoji('🧝',h.x,h.y);g.globalAlpha=1;
  if(h.coup>0)emoji('🗡️',h.x+h.dx*.8,h.y+h.dy*.8,30);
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
