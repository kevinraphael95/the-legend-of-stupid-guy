/* Menu paramètres : son, manette, contrôles remappables (sauvegardés dans le navigateur) */
const ACTIONS=[ // [id, nom, code envoyé au jeu, touche par défaut, bouton manette par défaut]
  ['haut','Haut','ArrowUp','KeyW',12],['bas','Bas','ArrowDown','KeyS',13],
  ['gauche','Gauche','ArrowLeft','KeyA',14],['droite','Droite','ArrowRight','KeyD',15],
  ['epee','Épée / utiliser','Space','Space',0],['inv','Inventaire','KeyI','KeyI',3],
  ['son','Couper le son','KeyM','Semicolon',null],['rec','Recommencer','KeyR','KeyR',8],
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

const MENU={
  ouvert:false, attente:null, clavier:null,
  sauver(){try{localStorage.setItem('reglages',JSON.stringify(REGLAGES))}catch{}SON.regler()},
  /* touche physique -> code compris par le jeu */
  traduire(code){
    const a=ACTIONS.find(a=>REGLAGES.touches[a[0]]===code);
    if(a)return a[2];
    return code.startsWith('Arrow')||code==='Escape'||code==='Tab'?code:null;
  },
  basculer(){
    this.ouvert=!this.ouvert;this.attente=null;touches.clear();
    document.getElementById('menu').hidden=!this.ouvert;
    if(this.ouvert){this.dessiner();document.querySelector('#menu input').focus()}
    else document.activeElement?.blur();
  },
  nomTouche(c){
    return this.clavier?.get(c)?.toUpperCase()||{Space:'Espace',Escape:'Échap',Semicolon:'M'}[c]||c.replace(/Key|Digit|Arrow/,'');
  },
  nomBouton(b){
    if(b===null)return '—';
    return ['A','B','X','Y','LB','RB','LT','RT','Select','Start','L3','R3','Haut','Bas','Gauche','Droite'][b]||'Bouton '+b;
  },
  dessiner(){
    for(const k of ['general','bruitages','ambiance']){
      document.getElementById(k).value=REGLAGES[k];
      document.getElementById(k+'-v').textContent=REGLAGES[k]+' %';
    }
    document.getElementById('opt-manette').checked=REGLAGES.manette;
    const zone=document.getElementById('controles');zone.textContent='';
    for(const [id,nom] of ACTIONS){
      const ligne=document.createElement('div');ligne.className='ligne';
      const s=document.createElement('span');s.textContent=nom;ligne.append(s);
      for(const type of ['touches','boutons']){
        const b=document.createElement('button'), att=this.attente?.id===id&&this.attente.type===type;
        b.textContent=att?'Appuie…':type==='touches'?this.nomTouche(REGLAGES.touches[id]):this.nomBouton(REGLAGES.boutons[id]);
        if(att)b.className='attente';
        b.onclick=()=>{this.attente={id,type};this.dessiner()};
        ligne.append(b);
      }
      zone.append(ligne);
    }
  },
  assigner(valeur){
    const {id,type}=this.attente, liste=REGLAGES[type];
    const autre=Object.keys(liste).find(k=>k!==id&&liste[k]===valeur);
    if(autre)liste[autre]=liste[id]; // déjà prise : on échange
    liste[id]=valeur;this.attente=null;this.sauver();this.dessiner();
  },
  /* navigation du menu à la manette */
  naviguer(code){
    if(code==='Escape')return this.basculer();
    const liste=[...document.querySelectorAll('#menu input,#menu button')], el=document.activeElement, i=liste.indexOf(el);
    if(code==='ArrowDown')liste[(i+1)%liste.length].focus();
    else if(code==='ArrowUp')liste[(i-1+liste.length)%liste.length].focus();
    else if(el?.type==='range'&&(code==='ArrowLeft'||code==='ArrowRight')){
      el.value=+el.value+(code==='ArrowRight'?10:-10);el.dispatchEvent(new Event('input'));
    }else if(code==='ArrowRight')liste[(i+1)%liste.length].focus();
    else if(code==='ArrowLeft')liste[(i-1+liste.length)%liste.length].focus();
    else if(code==='Space')el?.click();
  }
};

for(const k of ['general','bruitages','ambiance'])document.getElementById(k).oninput=e=>{
  REGLAGES[k]=+e.target.value;SON.activer();MENU.sauver();
  document.getElementById(k+'-v').textContent=REGLAGES[k]+' %';
};
document.getElementById('bruitages').onchange=()=>SON.cle(); // aperçu du volume
document.getElementById('opt-manette').onchange=e=>{REGLAGES.manette=e.target.checked;MENU.sauver()};
document.getElementById('reinit').onclick=()=>{REGLAGES=defauts();MENU.sauver();MENU.dessiner()};
document.getElementById('fermer').onclick=()=>MENU.basculer();
document.getElementById('ouvrir').onclick=()=>MENU.basculer();
document.getElementById('relancer').onclick=()=>{MENU.basculer();nouveau()};
navigator.keyboard?.getLayoutMap?.().then(m=>MENU.clavier=m).catch(()=>{});
