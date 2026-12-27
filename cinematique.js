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
