/* Menu paramètres : son, manette, contrôles remappables (sauvegardés dans le navigateur) */
const ACTIONS=[ // [id, nom, code envoyé au jeu, touche par défaut, bouton manette par défaut]
  ['haut','Haut','ArrowUp','KeyW',12],['bas','Bas','ArrowDown','KeyS',13],
  ['gauche','Gauche','ArrowLeft','KeyA',14],['droite','Droite','ArrowRight','KeyD',15],
  ['epee','Attaquer / utiliser','Space','Space',0],['chg','Changer d’arme','KeyE','KeyE',5],['inv','Inventaire','KeyI','KeyI',3],
  ['son','Couper le son','KeyM','Semicolon',null],['rec','Recommencer','KeyR','KeyR',null],
  ['menu','Menu','Escape','Escape',9]
];
const defauts=()=>({general:70,bruitages:80,ambiance:60,manette:true,
  touches:Object.fromEntries(ACTIONS.map(a=>[a[0],a[3]])),
  boutons:Object.fromEntries(ACTIONS.map(a=>[a[0],a[4]]))});
let REGLAGES=defauts();
try{
  const s=JSON.parse(localStorage.getItem('reglages'));
  if(s)REGLAGES={...REGLAGES,...s,touches:{...REGLAGES.touches,...s.touches},boutons:{...REGLAGES.boutons,...s.boutons}};
}catch{}
// la carte est dans l'inventaire : on oublie son ancienne touche, et Select ne fait plus rien
delete REGLAGES.touches.carte;delete REGLAGES.boutons.carte;
if(REGLAGES.boutons.rec===8)REGLAGES.boutons.rec=null;

const ONGLETS=[['son','Son'],['manette','Manette'],['controles','Contrôles']];
const MENU={
  ouvert:false, ecran:'titre', onglet:'son', origine:'titre', attente:null, clavier:null,
  sauver(){try{localStorage.setItem('reglages',JSON.stringify(REGLAGES))}catch{}SON.regler()},
  /* touche physique -> code compris par le jeu */
  traduire(code){
    const a=ACTIONS.find(a=>REGLAGES.touches[a[0]]===code);
    if(a)return a[2];
    return code.startsWith('Arrow')||code==='Escape'||code==='Tab'?code:null;
  },
  aller(ecran){
    this.ouvert=!!ecran;this.attente=null;touches.clear();
    document.getElementById('menu').hidden=!ecran;
    if(!ecran){document.activeElement?.blur();return}
    this.ecran=ecran;this.dessiner();
  },
  basculer(){this.ouvert?this.retour():this.aller('pause')},
  retour(){
    if(this.ecran==='options')this.aller(this.origine);
    else if(this.ecran==='intro')this.aller('titre');
    else if(this.ecran==='marchand'){if(CINEMA.fini)this.aller(null)} // pas avant la fin de la réplique
    else if(this.ecran==='confirmer')this.annuler();
    else if(this.ecran==='pause')this.aller(null);
  },
  confirmer(depuisPause){this.depuisPause=depuisPause;this.aller('confirmer')},
  annuler(){this.aller(this.depuisPause?'pause':null)},
  options(onglet){this.origine=this.ecran;this.onglet=onglet;this.aller('options')},
  changerOnglet(sens){
    if(this.ecran!=='options')return;
    const i=ONGLETS.findIndex(o=>o[0]===this.onglet);
    this.onglet=ONGLETS[(i+sens+ONGLETS.length)%ONGLETS.length][0];this.attente=null;this.dessiner();
  },
  nomTouche(c){
    return this.clavier?.get(c)?.toUpperCase()||{Space:'Espace',Escape:'Échap',Semicolon:'M'}[c]||c.replace(/Key|Digit|Arrow/,'');
  },
  nomBouton(b){
    if(b===null)return '—';
    return ['A / ✕','B / ○','X / □','Y / △','LB','RB','LT','RT','Select','Start','L3','R3','Haut','Bas','Gauche','Droite'][b]||'Bouton '+b;
  },
  dessiner(){
    const menu=document.getElementById('menu');
    // on garde le curseur en place seulement si on reste sur le même écran
    const garde=this.vu===this.ecran?[...menu.querySelectorAll('button,input')].indexOf(document.activeElement):-1;
    this.vu=this.ecran;
    const creer=(balise,classe,texte,parent)=>{
      const e=document.createElement(balise);e.className=classe;e.textContent=texte;parent.append(e);return e;
    };
    menu.textContent='';menu.onclick=null;menu.className=this.ecran;
    const p=creer('div','panneau','',menu);
    const bouton=(texte,action,parent=p,classe='choix')=>{
      const b=creer('button',classe,texte,parent);b.onclick=()=>{SON.activer();SON.pas();action()};return b;
    };
    // le décor du titre reste derrière les options ouvertes depuis le titre
    if(this.ecran==='titre'||this.ecran==='options'&&this.origine==='titre'){
      menu.classList.add('sur-titre');
      const toile=creer('canvas','decor','',menu);menu.prepend(toile);CINEMA.titre(toile);
    }
    if(this.ecran==='titre'){
      const logo=creer('h2','logo','',p);
      creer('small','','The Legend of',logo);creer('span','','Stupid Guy',logo);
      const zone=creer('div','entrees','',p);
      if(!this.pret){
        bouton('Appuie sur un bouton',()=>this.demarrer(),zone,'choix debut');
        menu.onclick=()=>this.demarrer();
      }else{
        bouton('Jouer',()=>CINEMA.lancer(),zone);
        bouton('Options',()=>this.options('son'),zone);
        bouton('Commandes',()=>this.options('controles'),zone);
      }
    }else if(this.ecran==='intro'){
      CINEMA.monter(p,creer,bouton);
    }else if(this.ecran==='marchand'){
      CINEMA.scenDefi(p,creer,bouton);
    }else if(this.ecran==='pause'){
      creer('h2','','Pause',p);
      bouton('Reprendre',()=>this.aller(null));
      bouton('Inventaire',()=>{this.aller(null);presser('KeyI')});
      bouton('Options',()=>this.options('son'));
      bouton('Recommencer',()=>this.confirmer(true));
      bouton('Écran titre',()=>this.aller('titre'));
    }else if(this.ecran==='confirmer'){
      creer('h2','','Recommencer ?',p);
      creer('p','','La progression de cette partie sera perdue.',p);
      bouton('Non',()=>this.annuler());
      bouton('Oui, recommencer',()=>{nouveau();this.aller(null)});
    }else{
      const barre=creer('div','onglets','',p);
      for(const [id,nom] of ONGLETS)bouton(nom,()=>{this.onglet=id;this.attente=null;this.dessiner()},barre,id===this.onglet?'actif':'');
      if(this.onglet==='son')this.pageSon(p,creer);
      else if(this.onglet==='manette')this.pageManette(p,creer,bouton);
      else this.pageControles(p,creer,bouton);
      bouton('Retour',()=>this.retour());
    }
    if(this.ecran!=='titre'||this.pret)creer('p','aide','↑ ↓ choisir · Entrée / A valider · Échap / B retour'+(this.ecran==='options'?' · A-E / LB-RB onglets':''),p);
    const liste=[...menu.querySelectorAll('button,input')];
    liste.forEach(e=>e.onmouseenter=()=>e.focus());
    (liste[garde]||liste[0])?.focus();
  },
  pageSon(p,creer){
    for(const [k,nom] of [['general','Volume général'],['bruitages','Bruitages'],['ambiance','Ambiance']]){
      const l=creer('label','ligne',nom,p), c=creer('input','','',l), v=creer('output','',REGLAGES[k]+' %',l);
      Object.assign(c,{type:'range',min:0,max:100,step:5,value:REGLAGES[k]});
      c.oninput=()=>{REGLAGES[k]=+c.value;v.textContent=c.value+' %';SON.activer();this.sauver()};
      if(k==='bruitages')c.onchange=()=>SON.cle(); // aperçu du volume
    }
  },
  pageManette(p,creer,bouton){
    const pad=[...(navigator.getGamepads?.()||[])].find(Boolean);
    bouton('Manette : '+(REGLAGES.manette?'activée':'désactivée'),()=>{REGLAGES.manette=!REGLAGES.manette;this.sauver();this.dessiner()});
    creer('p','',pad?'Détectée : '+pad.id:'Aucune manette détectée (appuie sur un bouton pour la réveiller).',p);
  },
  pageControles(p,creer,bouton){
    const tete=creer('div','ligne','',p);
    for(const t of ['Action','Clavier','Manette'])creer('b','',t,tete);
    for(const [id,nom] of ACTIONS){
      const ligne=creer('div','ligne','',p);creer('span','',nom,ligne);
      for(const type of ['touches','boutons']){
        const att=this.attente?.id===id&&this.attente.type===type;
        const texte=att?'Appuie…':type==='touches'?this.nomTouche(REGLAGES.touches[id]):this.nomBouton(REGLAGES.boutons[id]);
        bouton(texte,()=>{this.attente={id,type};this.dessiner()},ligne,att?'attente':'');
      }
    }
    bouton('Réglages par défaut',()=>{REGLAGES=defauts();this.sauver();this.dessiner()});
  },
  assigner(valeur){
    const {id,type}=this.attente, liste=REGLAGES[type];
    const autre=Object.keys(liste).find(k=>k!==id&&liste[k]===valeur);
    if(autre)liste[autre]=liste[id]; // déjà prise : on échange
    liste[id]=valeur;this.attente=null;this.sauver();this.dessiner();
  },
  /* navigation au clavier et à la manette */
  demarrer(){
    if(this.pret||this.ecran!=='titre')return;
    this.pret=true;SON.activer();SON.cle();this.dessiner();
  },
  naviguer(code){
    if(this.ecran==='titre'&&!this.pret)return this.demarrer();
    if(code==='Escape')return this.retour();
    const liste=[...document.querySelectorAll('#menu button,#menu input')], el=document.activeElement, i=liste.indexOf(el);
    const aller=s=>liste[(i+s+liste.length)%liste.length]?.focus();
    const cote=code==='ArrowRight'?1:code==='ArrowLeft'?-1:0;
    if(code==='ArrowDown')aller(1);
    else if(code==='ArrowUp')aller(-1);
    else if(cote&&el?.type==='range'){el.value=+el.value+cote*10;el.oninput();el.onchange?.()}
    else if(cote)aller(cote);
    else if(code==='Space')el?.click();
  },
  toucheMenu(e){
    if(e.code==='Tab')return;
    e.preventDefault();
    if(e.repeat&&this.ecran==='titre')return;
    if(this.ecran==='titre'&&!this.pret)return this.demarrer();
    if(e.code==='KeyQ'||e.code==='KeyE')return this.changerOnglet(e.code==='KeyQ'?-1:1);
    const code=e.code==='Enter'?'Space':this.traduire(e.code);
    if(code)this.naviguer(code);
  }
};
navigator.keyboard?.getLayoutMap?.().then(m=>MENU.clavier=m).catch(()=>{});
