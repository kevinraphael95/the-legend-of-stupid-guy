/* Cinématique d'intro : deux plans animés avec les tuiles du jeu */
const CINEMA={
  plan:0, debut:0,
  textes:[
    'La Sorcière Irritante et son armée de monstres ont envahi la forêt interminable.',
    'Tu es envoyé pour la tuer. Voilà. C’est tout. Balade-toi et abats tout ce qui bouge.'
  ],
  monter(p,creer,bouton){
    const toile=creer('canvas','cine','',p);toile.width=480;toile.height=270;
    const texte=creer('p','histoire','',p);
    const dernier=this.plan===this.textes.length-1;
    bouton(dernier?'C’est parti':'Suite',()=>{
      if(dernier){nouveau();MENU.aller(null)}
      else{this.plan++;this.debut=performance.now();MENU.dessiner()}
    });
    if(!dernier)bouton('Passer',()=>{nouveau();MENU.aller(null)});
    const c=toile.getContext('2d'), plan=this.plan;
    const image=()=>{
      if(!toile.isConnected)return;
      const t=(performance.now()-this.debut)/1000;
      this.peindre(c,plan,t);
      texte.textContent=this.textes[plan].slice(0,t*40|0); // le texte s'écrit
      requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
  },
  /* le marchand qu'on vient d'attaquer, ou un boss qu'on rencontre (clé : sa tuile) */
  defis:{
    84:{phrase:'Oh, je vois. Tu as choisi la mort.',rayons:'180,92,255'},
    109:{phrase:'Tu vas avoir de gros problèmes. Plus gros que moi.',rayons:'255,150,60'},
    110:{phrase:'J’en pince pour toi. On se serre la pince ?',rayons:'255,70,90'},
    111:{phrase:'J’ai invité des amis. Toi, tu n’en as pas, hein ?',rayons:'80,220,140'}
  },
  defi(qui=84){this.qui=qui;this.debut=performance.now();touches.clear();MENU.aller('marchand');SON.porte()},
  scenDefi(p,creer,bouton){
    const toile=creer('canvas','cine','',p);toile.width=480;toile.height=270;
    const texte=creer('p','histoire replique','',p);
    // court délai : la touche d'attaque encore enfoncée ne doit pas passer la scène
    const garde=bouton('En garde !',()=>MENU.aller(null));
    // le bouton n'apparaît qu'une fois la réplique finie
    this.fini=false;garde.disabled=true;garde.style.visibility='hidden';
    const c=toile.getContext('2d'), {phrase}=this.defis[this.qui];
    const image=()=>{
      if(!toile.isConnected)return;
      const t=(performance.now()-this.debut)/1000;
      this.peindreDefi(c,t);
      texte.textContent=phrase.slice(0,Math.max(0,t-.6)*22|0);
      if(!this.fini&&(t-.6)*22>=phrase.length){
        this.fini=true;garde.disabled=false;garde.style.visibility='';garde.focus();
      }
      requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
  },
  peindreDefi(c,t){
    c.imageSmoothingEnabled=false;
    const bloc=(x,y,l,h,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,l,h)};
    bloc(0,0,480,270,'#160b28');
    for(let i=0;i<26;i++){ // rayons magiques qui tournent
      const a=i/26*6.283+t*.4;
      c.strokeStyle=`rgba(${this.defis[this.qui].rayons},${i%2?.28:.12})`;c.lineWidth=14;
      c.beginPath();c.moveTo(240,135);c.lineTo(240+Math.cos(a)*330,135+Math.sin(a)*330);c.stroke();
    }
    const l=110+Math.min(1,t/1.4)*90, y=245+Math.sin(t*3)*4; // gros plan qui se rapproche
    c.drawImage(tuileSeule(DONJON,this.qui),1,1,16,16,240-l/2,y-l,l,l);
    if(t>1.2&&this.qui===84){const p=l/16;bloc(240-p*2,y-l+p*8,p*2,p,'#ff3b3b');bloc(240+p,y-l+p*8,p*2,p,'#ff3b3b')} // yeux rouges
    for(let i=0;i<16;i++)bloc((i*83)%480,270-((t*60+i*47)%270),5,5,'#c77dff');
    bloc(0,0,480,24,'#000');bloc(0,246,480,24,'#000'); // bandes de cinéma
    if(t>1.2&&t<1.45)bloc(0,0,480,270,'rgba(255,255,255,.55)');
  },
  /* décor animé de l'écran titre : crépuscule, tour de la sorcière, héros sur sa colline */
  titre(toile){
    toile.width=720;toile.height=528; // même résolution que le jeu
    const c=toile.getContext('2d');
    c.setTransform(2,0,0,2,-120,-12); // on cadre le centre du décor
    const image=()=>{
      if(!toile.isConnected)return;
      this.peindreTitre(c,performance.now()/1000);
      requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
  },
  peindreTitre(c,t){
    c.imageSmoothingEnabled=false;
    const bloc=(x,y,l,h,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,l,h)};
    // ciel en gros pixels, dégradé tramé, calculé une seule fois
    // refait s'il a été vidé par le navigateur
    if(!this.ciel||!this.ciel.getContext('2d').getImageData(0,0,1,1).data[3]){
      const coul=[0x140f30,0x24174a,0x3d2160,0x67306a,0xa2476a,0xd96b5c,0xf29a58,0xffc66b];
      const trame=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
      this.ciel=document.createElement('canvas');this.ciel.width=240;this.ciel.height=106;
      const k=this.ciel.getContext('2d',{willReadFrequently:true}); // gardé hors de la carte graphique
      for(let y=0;y<106;y++)for(let x=0;x<240;x++){
        const p=Math.min(7,Math.max(0,(y*2-12)/24))*4; // 4 paliers entre 2 couleurs
        const n=Math.min(28,Math.floor(p+(trame[y%4*4+x%4]+.5)/16))/4;
        const i=Math.min(6,n|0), f=n-i;
        const v=d=>Math.round((coul[i]>>d&255)*(1-f)+(coul[i+1]>>d&255)*f);
        k.fillStyle=`rgb(${v(16)},${v(8)},${v(0)})`;k.fillRect(x,y,1,1);
      }
    }
    c.drawImage(this.ciel,0,0,480,212);
    for(let i=0;i<50;i++)if(Math.sin(t*2+i)>-.6)bloc(i*97%480,i*37%80,2,2,'#fff');
    c.fillStyle='#ffe9a8';c.beginPath();c.arc(240,160,46,0,7);c.fill();
    for(let x=0;x<480;x+=6){ // deux chaînes de montagnes qui défilent lentement
      const a=150+Math.abs(((x+t*2)%160)-80)*.6, b=176+Math.abs(((x+70+t*4)%120)-60)*.5;
      bloc(x,a,6,270-a,'#4a2a62');bloc(x,b,6,270-b,'#2e2350');
    }
    // la tour de la Sorcière Irritante
    bloc(380,104,22,90,'#1a1233');bloc(374,96,34,10,'#1a1233');bloc(382,80,18,16,'#1a1233');bloc(388,68,6,12,'#1a1233');
    bloc(388,114,6,8,Math.sin(t*5)>-.4?'#c77dff':'#6a3a8a');
    const sapin=(x,y,l,f)=>c.drawImage(teinte(decoupe(VILLE,64,0,16,32),f),1,1,16,32,x-l/2,y-l*2,l,l*2);
    // forêt lointaine posée sur un sol plein
    bloc(0,212,480,58,'#17182e');
    for(const [y,lum,v,dec] of [[216,.35,8,0],[238,.27,11,9],[262,.2,14,3]]){
      for(let i=0;i<26;i++)sapin(((i*20+dec-t*v)%520+520)%520-20,y+i%3*4,22,`brightness(${lum})`);
    }
    // la terre tourne sous les pieds du héros, qui marche donc sur place
    const R=250, cy=194+R, tour=t*.2;
    const rond=(r,col)=>{c.fillStyle=col;c.beginPath();c.arc(240,cy,r,0,7);c.fill()};
    rond(R+3,'#2c1f26');rond(R,'#7ab45f');rond(R-9,'#4f8a4a');rond(R-14,'#6b4632');rond(R-34,'#4a3029');rond(R-60,'#35222a');
    const poser=(angle,f)=>{c.save();c.translate(240,cy);c.rotate(angle);f();c.restore()};
    for(let i=0;i<90;i++)poser(i*2.4-tour,()=>{ // cailloux dans la terre
      bloc(0,-R+19+i*13%52,4+i%3*2,3+i%2,i%3?'#8a6043':'#2c1f26');
    });
    for(let i=0;i<56;i++)poser(i*Math.PI/28-tour,()=>{ // herbes, fleurs et champignons
      if(i%5===1){bloc(-1,-R-5,2,6,'#4f8a4a');bloc(-3,-R-8,6,4,'#ffd86b');bloc(-1,-R-7,2,2,'#fff')}
      else{bloc(-4,-R-3,2,4,'#4f8a4a');bloc(-1,-R-5,2,6,'#4f8a4a');bloc(2,-R-3,2,4,'#4f8a4a')}
    });
    const pas=t*8, saut=Math.abs(Math.sin(pas))*4;
    for(let i=0;i<4;i++){ // poussière soulevée derrière lui
      const v=(t*1.6+i/4)%1;
      c.globalAlpha=(1-v)*.6;bloc(228-v*26,191-v*8-i%2*3,3+v*3,3+v*3,'#d9cba8');
    }
    c.globalAlpha=1;
    c.save();c.translate(240,194-saut);c.rotate(Math.sin(pas)*.09);
    c.drawImage(tuileSeule(DONJON,85),1,1,16,16,-18,-36,36,36);
    c.translate(20,-12);c.rotate(Math.sin(pas)*.25);
    c.drawImage(tuileSeule(DONJON,104),1,1,16,16,-12,-16,24,24);
    c.restore();
    for(let i=0;i<18;i++){ // lucioles
      const x=(i*67+Math.sin(t*.7+i)*22)%480, y=250-((t*9+i*31)%100);
      bloc(x,y,2,2,Math.sin(t*3+i)>0?'#fff3a0':'#c9a45c');
    }
  },
  lancer(){this.plan=0;this.debut=performance.now();MENU.aller('intro')},
  peindre(c,plan,t){
    c.imageSmoothingEnabled=false;
    const bloc=(x,y,l,h,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,l,h)};
    const tuile=(n,x,y,l=48,miroir=false)=>{ // (x,y) = pieds
      c.save();c.translate(x,y);if(miroir)c.scale(-1,1);
      c.drawImage(tuileSeule(DONJON,n),1,1,16,16,-l/2,-l,l,l);c.restore();
    };
    const sapin=(x,y,l)=>c.drawImage(decoupe(VILLE,64,0,16,32),1,1,16,32,x-l/2,y-l*2,l,l*2);
    const nuit=plan===0;
    bloc(0,0,480,270,nuit?'#1b1238':'#8fd0e8');
    if(nuit){
      for(let i=0;i<40;i++)bloc(i*97%480,i*53%120,3,3,Math.sin(t*3+i)>0?'#fff':'#6a5a9a');
      c.fillStyle='#f4efc2';c.beginPath();c.arc(380,62,34,0,7);c.fill();
    }else{
      c.fillStyle='#ffe58a';c.beginPath();c.arc(90,55,28,0,7);c.fill();
      for(let i=0;i<3;i++){const x=(i*190+t*12)%580-60;bloc(x,40+i*22,60,12,'#fff');bloc(x+14,30+i*22,30,12,'#fff')}
    }
    for(let i=0;i<14;i++)sapin(i*38-10+(nuit?0:Math.sin(i)*6),190+i%3*5,40);
    bloc(0,188,480,82,nuit?'#1f3a33':'#8bc96b');
    if(nuit){ // la sorcière flotte au-dessus de son armée
      const y=140+Math.sin(t*2)*9, x=240;
      c.fillStyle='rgba(180,90,255,.25)';c.beginPath();c.arc(x,y-38,62+Math.sin(t*4)*4,0,7);c.fill();
      tuile(99,x,y,80);
      bloc(x-44,y-72,88,10,'#2a1640');bloc(x-28,y-88,56,16,'#2a1640');bloc(x-16,y-104,36,16,'#2a1640');bloc(x,y-116,28,12,'#2a1640');
      bloc(x-28,y-80,56,7,'#c77dff');
      [108,121,110,122,120,109].forEach((n,i)=>{
        const mx=i<3?50+i*55:320+(i-3)*55;
        tuile(n,mx+Math.max(0,1-t)*(i<3?-200:200),240-Math.abs(Math.sin(t*4+i))*10,48,i>2);
      });
    }else{ // le héros s'enfonce dans la forêt
      bloc(200,188,80,82,'#d3a067');
      const marche=Math.min(1,t/5), y=262-marche*66, taille=80-marche*40;
      tuile(85,240,y-Math.abs(Math.sin(t*9))*(marche<1?7:0),taille);
      tuile(104,240+taille*.55,y-taille*.1,taille*.7);
      for(const [x,h] of [[40,60],[110,52],[370,52],[440,60]])sapin(x,268,h);
    }
    if(t<.6)bloc(0,0,480,270,`rgba(0,0,0,${1-t/.6})`); // fondu d'ouverture
  }
};
