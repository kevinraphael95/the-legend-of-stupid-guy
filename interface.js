/* Inventaire (avec carte) et manette */
const INV={
  ouvert:false, vue:'sac', choix:0,
  touche(code){
    if(this.vue==='carte')return;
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
    g.fillStyle='#08140eee';g.fillRect(60,60,600,408);
    g.fillStyle='#ffd86b';g.font='bold 28px system-ui';
    g.fillText(this.vue==='carte'?'Carte':'Inventaire',360,96);
    if(this.vue==='carte')this.carte();else this.sac();
    g.fillStyle='#b9c9bd';g.font='17px system-ui';
    g.fillText(this.vue==='carte'?'Point blanc : toi · C / Select : fermer':'◀ ▶ choisir · Espace / A : utiliser · I / △ : fermer',360,440);
  },
  sac(){
    [[115,heros.rouges,'Soin'],[116,heros.bleues,'Vitesse']].forEach(([n,qte,nom],i)=>{
      const x=250+i*124;
      g.strokeStyle=this.choix===i?'#ffd86b':'#35513d';g.lineWidth=4;g.strokeRect(x,160,96,110);
      g.drawImage(DONJON,n%12*16,(n/12|0)*16,16,16,x+16,166,64,64);
      g.fillStyle='#fff';g.font='18px system-ui';g.fillText(nom+' × '+qte,x+48,250);
    });
    g.fillStyle='#fff';g.font='22px system-ui';
    g.fillText('Armes : '+(heros.armes.map(a=>ARMES[a].nom).join(', ')||'aucune'),360,395);
    g.fillText('🪙 '+heros.or,360,320);g.fillText(heros.cle?'🗝️ Clé trouvée':'Clé introuvable',360,360);
  },
  carte(){ // seules les zones visitées sont colorées
    for(let y=0;y<MY;y++)for(let x=0;x<MX;x++){
      g.fillStyle=cache[x+','+y]?{prairie:'#8fc96b',foret:'#3f8a55',lac:'#3b7fc4',donjon:'#7b5b8f'}[BIOMES[y][x]]:'#24352b';
      g.fillRect(122+x*120,130+y*92,116,88);
      if(x===pos[0]&&y===pos[1]){g.fillStyle='#fff';g.beginPath();g.arc(180+x*120,174+y*92,10,0,7);g.fill()}
    }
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
