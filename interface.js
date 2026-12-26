/* Inventaire (avec carte) et manette */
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
    g.fillStyle='#08140eee';g.fillRect(60,60,600,408);
    g.fillStyle='#ffd86b';g.font='bold 28px system-ui';g.fillText('Inventaire',360,96);
    [[115,heros.rouges,'Soin'],[116,heros.bleues,'Vitesse']].forEach(([n,qte,nom],i)=>{
      const x=110+i*110;
      g.strokeStyle=this.choix===i?'#ffd86b':'#35513d';g.lineWidth=4;g.strokeRect(x,130,96,110);
      g.drawImage(DONJON,n%12*16,(n/12|0)*16,16,16,x+16,136,64,64);
      g.fillStyle='#fff';g.font='18px system-ui';g.fillText(nom+' × '+qte,x+48,220);
    });
    g.fillStyle='#fff';g.font='20px system-ui';
    g.fillText('🪙 '+heros.or,155,285);g.fillText(heros.cle?'🗝️ Clé trouvée':'Clé introuvable',270,285);
    g.fillText('Carte',530,125);
    for(let y=0;y<MY;y++)for(let x=0;x<MX;x++){ // seules les zones visitées sont colorées
      const vu=cache[x+','+y];
      g.fillStyle=vu?{prairie:'#8fc96b',foret:'#3f8a55',lac:'#3b7fc4',donjon:'#7b5b8f'}[BIOMES[y][x]]:'#24352b';
      g.fillRect(430+x*50,145+y*40,46,36);
      if(x===pos[0]&&y===pos[1]){g.fillStyle='#fff';g.fillRect(448+x*50,158+y*40,10,10)}
    }
    g.fillStyle='#b9c9bd';g.font='17px system-ui';
    g.fillText('◀ ▶ choisir · Espace / A : utiliser · I / Y : fermer',360,430);
  }
};

const MANETTE={
  active:true, avant:{},
  lire(){
    const p=this.active&&[...(navigator.getGamepads?.()||[])].find(Boolean);
    const b=i=>!!p&&!!p.buttons[i]?.pressed, axe=i=>p?p.axes[i]||0:0;
    const etats={
      ArrowLeft:b(14)||axe(0)<-.4, ArrowRight:b(15)||axe(0)>.4,
      ArrowUp:b(12)||axe(1)<-.4, ArrowDown:b(13)||axe(1)>.4,
      Space:b(0)||b(2), KeyI:b(3)||b(9), Escape:b(1), KeyR:b(8)
    };
    for(const k in etats){ // on n'agit qu'au changement, pour ne pas gêner le clavier
      if(etats[k]===!!this.avant[k])continue;
      if(etats[k])presser(k);else touches.delete(k);
    }
    this.avant=etats;
  }
};
try{MANETTE.active=localStorage.getItem('manette')!=='non'}catch{}
const boutonManette=document.getElementById('manette');
const afficherManette=()=>boutonManette.textContent='🎮 Manette : '+(MANETTE.active?'activée':'désactivée');
boutonManette.onclick=()=>{
  MANETTE.active=!MANETTE.active;afficherManette();boutonManette.blur();
  try{localStorage.setItem('manette',MANETTE.active?'oui':'non')}catch{}
};
afficherManette();
