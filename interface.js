/* Inventaire : sac à gauche, carte à droite */
const OBJETS=[
  {id:115,cle:'rouges',nom:'Potion de soin',effet:'Rend un cœur'},
  {id:116,cle:'bleues',nom:'Potion de vitesse',effet:'Fait courir plus vite un moment'}
];
function cadre(x,y,l,h,titre){ // panneau à double liseré doré
  g.fillStyle='#14261f';g.fillRect(x,y,l,h);
  g.lineWidth=3;g.strokeStyle='#c9a45c';g.strokeRect(x,y,l,h);
  g.lineWidth=1;g.strokeStyle='#6e5a32';g.strokeRect(x+6,y+6,l-12,h-12);
  g.fillStyle='#e9d9ae';
  for(const [u,v] of [[x,y],[x+l,y],[x,y+h],[x+l,y+h]]){g.save();g.translate(u,v);g.rotate(Math.PI/4);g.fillRect(-4,-4,8,8);g.restore()}
  if(titre){g.fillStyle='#ffd86b';g.font='bold 20px Georgia,serif';g.fillText(titre,x+l/2,y+26)}
}
const INV={
  ouvert:false, choix:0,
  touche(code){
    if(code==='ArrowLeft'||code==='KeyA')this.choix=0;
    if(code==='ArrowRight'||code==='KeyD')this.choix=1;
    if(code==='Space')this.utiliser();
  },
  utiliser(){
    const h=heros;
    if(this.choix===0&&h.rouges&&h.pv<h.max){h.rouges--;h.pv++;SON.coeur()}
    if(this.choix===1&&h.bleues){h.bleues--;h.vitesse=12;SON.coeur();this.ouvert=false}
  },
  dessiner(){
    g.fillStyle='#06100be6';g.fillRect(0,0,720,528);
    g.fillStyle='#ffd86b';g.font='bold 30px Georgia,serif';g.fillText('Inventaire',360,34);
    this.sac();this.armes();this.bourse();this.carte();
    g.fillStyle='#b9c9bd';g.font='16px system-ui';
    g.fillText('◀ ▶ choisir     Espace / A : utiliser     I / Y : fermer',360,506);
  },
  sac(){
    cadre(24,60,328,218,'Objets');
    OBJETS.forEach((o,i)=>{
      const x=86+i*112, qte=heros[o.cle], actif=this.choix===i;
      g.fillStyle=actif?'#3a4a2c':'#0c1914';g.fillRect(x,102,92,92);
      g.lineWidth=actif?4:2;g.strokeStyle=actif?'#ffd86b':'#4a6b53';g.strokeRect(x,102,92,92);
      g.globalAlpha=qte?1:.3;
      g.drawImage(DONJON,o.id%12*16,(o.id/12|0)*16,16,16,x+14,112,64,64);
      g.globalAlpha=1;
      g.fillStyle='#fff';g.font='bold 18px system-ui';g.fillText('× '+qte,x+68,180);
    });
    const o=OBJETS[this.choix];
    g.fillStyle='#e9d9ae';g.font='bold 19px Georgia,serif';g.fillText(o.nom,188,226);
    g.fillStyle='#b9c9bd';g.font='15px system-ui';g.fillText(o.effet,188,252);
  },
  armes(){
    cadre(24,290,328,100,'Armes');
    if(!heros.armes.length){g.fillStyle='#b9c9bd';g.font='16px system-ui';g.fillText('Aucune arme',188,354);return}
    heros.armes.forEach((a,i)=>{
      const l=146, x=heros.armes.length>1?38+i*154:115, actif=a===ARSENAL.actuelle();
      g.fillStyle=actif?'#3a4a2c':'#0c1914';g.fillRect(x,334,l,40);
      g.lineWidth=2;g.strokeStyle=actif?'#ffd86b':'#4a6b53';g.strokeRect(x,334,l,40);
      g.fillStyle='#fff';g.font='15px system-ui';
      g.fillText(ARMES[a].nom+(a==='bombes'?' × '+heros.stock:''),x+l/2,354);
    });
  },
  bourse(){
    cadre(24,402,672,80);
    g.fillStyle='#fff';g.font='20px system-ui';
    icone('piece',58,442,18);g.fillText(heros.or,88,442);icone('cle',138,442,20);g.fillText(heros.cles,168,442);
    g.fillStyle='#e9d9ae';g.font='bold 18px Georgia,serif';g.fillText('Bonus',250,442);
    if(!heros.bonus.length){g.fillStyle='#b9c9bd';g.font='15px system-ui';g.fillText('aucun',320,442)}
    heros.bonus.forEach((b,i)=>icone(b,310+i*Math.min(30,370/heros.bonus.length),442,20));
  },
  carte(){
    cadre(368,60,328,330,'Carte, étage '+etage);
    const toutes=[...plan.values()];
    const vues=toutes.filter(r=>r.salle||toutes.some(v=>v.salle&&Math.abs(v.x-r.x)+Math.abs(v.y-r.y)===1));
    const xs=vues.map(r=>r.x), ys=vues.map(r=>r.y), x0=Math.min(...xs), y0=Math.min(...ys);
    const nx=Math.max(...xs)-x0+1, ny=Math.max(...ys)-y0+1;
    const cw=Math.min(52,290/nx,228/ny*1.4), ch=cw/1.4;
    const ox=532-nx*cw/2, oy=216-ny*ch/2;
    const couleurs={boss:'#e4534b',tresor:'#ffc93c',boutique:'#46c98b'};
    for(const r of vues){
      const x=ox+(r.x-x0)*cw, y=oy+(r.y-y0)*ch, ici=r.x===pos[0]&&r.y===pos[1];
      g.fillStyle=ici?'#fff':r.salle?'#8fa89a':'#35493c';g.fillRect(x+2,y+2,cw-4,ch-4);
      if(couleurs[r.type]){g.fillStyle=couleurs[r.type];g.beginPath();g.arc(x+cw/2,y+ch/2,Math.min(6,ch/4),0,7);g.fill()}
    }
    g.font='13px system-ui';
    [['#fff','Toi'],['#e4534b','Boss'],['#ffc93c','Trésor'],['#46c98b','Boutique']].forEach(([c,nom],i)=>{
      const x=[398,460,528,602][i];
      g.fillStyle=c;g.fillRect(x,362,10,10);g.fillStyle='#b9c9bd';g.textAlign='left';g.fillText(nom,x+15,368);g.textAlign='center';
    });
  }
};

const MANETTE={
  avant:{},
  lire(){
    const p=REGLAGES.manette&&[...(navigator.getGamepads?.()||[])].find(Boolean);
    const b=i=>i!==null&&!!p&&!!p.buttons[i]?.pressed, axe=i=>p?p.axes[i]||0:0;
    if(MENU.attente?.type==='boutons'){ // remappage : on attend un nouvel appui
      const i=p?p.buttons.findIndex((x,n)=>x.pressed&&!this.avant['b'+n]):-1;
      if(i>=0)MENU.assigner(i);
    }
    const etats={};
    for(const [id,,code] of ACTIONS)etats[code]=b(REGLAGES.boutons[id]);
    etats.ArrowLeft||=axe(0)<-.4;etats.ArrowRight||=axe(0)>.4;
    etats.ArrowUp||=axe(1)<-.4;etats.ArrowDown||=axe(1)>.4;
    if(b(1))etats.Escape=true; // B : fermer
    const fermeture=b(1)&&!INV.ouvert&&!MENU.ouvert;
    for(const k in etats){ // on n'agit qu'au changement, pour ne pas gêner le clavier
      if(etats[k]===!!this.avant[k])continue;
      if(!etats[k])touches.delete(k);
      else if(!MENU.attente&&!(k==='Escape'&&fermeture))MENU.ouvert?MENU.naviguer(k):presser(k);
    }
    if(MENU.ouvert&&p)for(const [n,s] of [[4,-1],[5,1]])if(p.buttons[n]?.pressed&&!this.avant['b'+n])MENU.changerOnglet(s);
    this.avant=etats;
    p&&p.buttons.forEach((x,n)=>this.avant['b'+n]=x.pressed);
  }
};
