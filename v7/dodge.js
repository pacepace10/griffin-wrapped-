// Dodge the bottle: the one playable slide. Everything it draws is a pre-rendered picture (d/*.webp), on one canvas.
// It loads a slide or two ahead, runs only while it is on screen, and gives its memory back afterwards.
(function(G){
const W=1080,H=1920,GY=1690,LEN=30,FW=360,FH=403,COLS=10;
const SETS={idle:[0,6],left:[6,6],right:[12,6],hit:[18,7],idles:[25,6],lefts:[31,6],rights:[37,6],win:[43,8]};
const $=(t,c,p,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;p&&p.appendChild(e);return e};
const css=`#game{position:absolute;inset:0;z-index:4;isolation:isolate;display:none;background:#120a24 url(d/plate.jpg?1) center/cover;overflow:hidden}
#game.on{display:block;animation:in .32s cubic-bezier(.2,.8,.2,1)}
#game canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#game .shade{position:absolute;inset:0;background:linear-gradient(#05040bcc,#05040b33 16%,#0000 30%,#0000 88%,#05040b99);pointer-events:none}
#game .shade::after{content:"";position:absolute;inset:0;background:linear-gradient(#0c061ce0,#0c061cd0 42%,#0c061c00 60%);transition:opacity .25s}#game.play .shade::after,#game.wait .shade::after{opacity:0}
#game .hud{position:absolute;left:4%;right:4%;top:calc(9% + env(safe-area-inset-top)*.4);display:flex;justify-content:space-between;align-items:flex-start;font:400 30px/1 'Bebas Neue';opacity:0;transition:opacity .25s;pointer-events:none;text-shadow:0 2px 8px #000}
#game.play .hud{opacity:1}
#game .hud>div{min-width:86px;padding:7px 12px 5px;border-radius:12px;background:#140a2ee0;box-shadow:inset 0 0 0 1.5px #e7bf6b88;text-align:center}
#game .hud small{display:block;font:800 11px/1 'Barlow Condensed';letter-spacing:1.5px;color:#cbb8ff;margin-bottom:3px}
#game .hud .cl{color:#ffe39a}
#game .lv{letter-spacing:3px;color:#ff5a72}#game .lv i{font-style:normal;transition:opacity .2s}#game .lv i.x{opacity:.2;filter:grayscale(1)}
#game .skip{position:absolute;right:4%;bottom:5%;min-height:44px;padding:0 18px;border:0;border-radius:99px;background:#140a2ecc;color:#fff;font:800 15px/1 'Barlow Condensed';letter-spacing:1px;box-shadow:inset 0 0 0 1.5px #ffffff40;display:none}
#game.play .skip{display:block}
#game .card{position:absolute;left:0;right:0;top:12%;display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 7%;pointer-events:none;transition:opacity .22s,transform .22s}
#game .card.off{opacity:0;transform:translateY(-14px);visibility:hidden}
#game .card .k{font:800 16px/1 'Barlow Condensed';letter-spacing:1px;color:#2a1450;background:#e7bf6b;border-radius:99px;padding:7px 14px 6px;margin-bottom:12px}
#game .card h2{font:400 54px/.88 'Bebas Neue';text-shadow:0 4px 0 #2a1450,0 10px 26px #000}
#game .card h2 b{font-weight:400;color:#ffe39a}
#game .card p{font:800 20px/1.15 'Barlow Condensed';margin:10px 0 16px;text-shadow:0 2px 8px #000,0 0 3px #000;max-width:19em}
#game .card .row{display:flex;gap:10px;align-items:center}
#game .card .btn{pointer-events:auto;min-height:52px}#game .card .btn.ghost{background:#140a2ee6}
#game .st{display:flex;gap:8px;margin:12px 0 16px}#game .st div{min-width:76px;background:#140a2ee6;border-radius:12px;padding:9px 8px 6px;font:400 34px/1 'Bebas Neue';box-shadow:inset 0 0 0 1.5px #e7bf6b66}#game .st small{display:block;font:800 12px/1 'Barlow Condensed';letter-spacing:.5px;color:#cbb8ff;margin-bottom:4px}`;
let el,cv,cx,bg,bx,hud,ui={},IMG=null,loading=null,on=false,mode='off',raf=0,last=0,auto=0,cbk=null,RS=.75,slow=0,seen=0;
const P={x:540,v:0,tx:540,dir:'idle',f:0,safe:0,down:0},keys={};
const B=[],D=[],T=[],C=[];for(let i=0;i<10;i++)B.push({on:false});for(let i=0;i<70;i++)D.push({on:false});for(let i=0;i<8;i++)T.push({on:false});for(let i=0;i<90;i++)C.push({on:false});
let t=0,next=0,lives=3,aura=0,run=0,dodged=0,close=0,coins=0,shake=0,flash=0,cf=0,ct=0,beat=0,n=0,nextCoin=6,wt=0,hudS='';
const cool=()=>run>=8;
const snd=(name,...a)=>{try{if(AC&&KIT&&BUS)KIT[name](AC.currentTime+.01,BUS,...a)}catch(e){}};
const grab=async u=>{const r=await fetch(u);if(!r.ok)throw 0;return createImageBitmap(await r.blob())};
function load(){if(IMG||loading)return loading;const p=Promise.all(['man','crowd','bits','plate'].map(k=>grab('d/'+k+(k==='plate'?'.jpg?1':k==='man'?'.webp?2':'.webp?1')))).then(a=>{
    if(loading!==p){a.forEach(b=>b.close());return}
    IMG={man:a[0],crowd:a[1],bits:a[2],plate:a[3]};loading=null;if(on){paintBg(true);ui.go.textContent='Play'}}).catch(()=>{if(loading===p){loading=null;setTimeout(()=>{if(on)load()},1200)}});
  return loading=p}
function drop(){if(on)return;loading=null;if(IMG){Object.values(IMG).forEach(b=>b.close());IMG=null}if(cv){cv.width=cv.height=bg.width=bg.height=1}}
function size(){cv.width=W*RS;cv.height=H*RS;cx.setTransform(RS,0,0,RS,0,0);bg.width=720;bg.height=1280}
function build(stage){$('style','',document.head).textContent=css;el=$('div','',null);el.id='game';stage.insertBefore(el,document.getElementById('start'));
  bg=$('canvas','',el);cv=$('canvas','',el);cx=cv.getContext('2d');bx=bg.getContext('2d',{alpha:false});$('div','shade',el);
  hud=$('div','hud',el,'<div class="cl"><small>Match clock</small><span>0\'</span></div><div class="lv"><small>Lives</small><i>♥</i><i>♥</i><i>♥</i></div><div><small>Aura</small><span>0</span></div>');
  ui.cl=hud.children[0].lastChild;ui.lv=[...hud.children[1].querySelectorAll('i')];ui.au=hud.children[2].lastChild;
  ui.intro=$('div','card',el,'<div class="k">29 April, Southbourne FC</div><h2>A bottle got<br>thrown at <b>Mayes</b></h2><p>Your turn. Drag to waddle out of the way and last 90 minutes.</p><div class="row"></div>');
  ui.go=$('button','btn',ui.intro.lastChild,'Play');ui.no=$('button','btn ghost',ui.intro.lastChild,'Skip');
  ui.end=$('div','card off',el,'<h2></h2><div class="st"><div><small>Dodged</small><span></span></div><div><small>Close calls</small><span></span></div><div><small>Aura</small><span></span></div></div><p></p><div class="row"></div>');
  ui.eh=ui.end.querySelector('h2');ui.ep=ui.end.querySelector('p');ui.es=[...ui.end.querySelectorAll('.st span')];
  ui.again=$('button','btn',ui.end.lastChild,'Go again');ui.next=$('button','btn ghost',ui.end.lastChild,'Next');ui.skip=$('button','skip',el,'Skip');
  const tap=(b,f)=>{b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('click',e=>{e.stopPropagation();f()})};
  tap(ui.go,begin);tap(ui.again,begin);[ui.no,ui.next,ui.skip].forEach(b=>tap(b,()=>cbk.next()));
  const at=e=>{const r=el.getBoundingClientRect();P.tx=Math.max(150,Math.min(930,(e.clientX-r.left)/r.width*W))};
  el.addEventListener('pointerdown',e=>{if((mode==='win'||mode==='lost')&&ui.end.classList.contains('off')){e.stopPropagation();return}if(mode!=='play')return;e.stopPropagation();at(e);try{el.setPointerCapture(e.pointerId)}catch(_){}});
  el.addEventListener('pointermove',e=>{if(mode==='play'&&(e.pointerType==='mouse'||e.buttons||e.pressure>0))at(e)});
  addEventListener('keydown',e=>{keys[e.key]=1});addEventListener('keyup',e=>{keys[e.key]=0})}
function enter(cb){cbk=cb;on=true;mode='intro';auto=0;last=0;size();reset();load();el.className='on';ui.go.textContent=IMG?'Play':'Loading';ui.intro.classList.remove('off');ui.end.classList.add('off');if(IMG)paintBg(true);cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function leave(){if(!on)return;on=false;mode='off';cancelAnimationFrame(raf);el.className=''}
function reset(){t=0;next=.5;lives=3;aura=run=dodged=close=coins=shake=flash=beat=n=wt=0;nextCoin=5;P.x=P.tx=540;P.v=P.f=P.safe=P.down=0;for(const L of [B,D,T,C])for(const o of L)o.on=false;hudS='';ui.lv.forEach(i=>i.classList.remove('x'))}
function begin(){if(!IMG){load();return}reset();mode='play';el.className='on play';ui.intro.classList.add('off');ui.end.classList.add('off');snd('whistle',.35,.2);snd('crowd','bed',.22,31,1,.5)}
function end(won){mode=won?'win':'lost';wt=0;auto=0;P.f=0;el.className='on wait';for(const b of B)b.on=false;let best=0;try{best=+localStorage.getItem('gw-dodge')||0;if(aura>best)localStorage.setItem('gw-dodge',aura)}catch(e){}
  ui.eh.innerHTML=won?'Full time.<br><b>You survived</b>':'Bottled it';ui.es[0].textContent=dodged;ui.es[1].textContent=close;ui.es[2].textContent=aura;
  ui.ep.textContent=aura>best&&best?'New best aura. Last best was '+best+'.':best>aura?'Your best is '+best+'.':won?'Aura farmed.':'';
  if(!won){const k=Math.max(1,Math.floor(t/LEN*90)),s=k%100>10&&k%100<14?'th':['th','st','nd','rd'][k%10]||'th';if(!(best>aura)&&!best)ui.ep.textContent='You lasted until the '+k+s+' minute.'}
  if(won){snd('ftw');snd('cheer',2.6,.45);snd('success',.12);for(const c of C){c.on=true;c.x=Math.random()*W;c.y=-Math.random()*900;c.vx=(Math.random()-.5)*160;c.vy=420+Math.random()*420;c.r=Math.random()*6;c.w=4+Math.random()*7;c.c=['#ffe39a','#a78ff0','#ffffff','#6a3fc0','#e7bf6b'][Math.random()*5|0]}}
  else snd('trombone',.1);
  setTimeout(()=>{if(on&&(mode==='win'||mode==='lost')){ui.end.classList.remove('off');el.className='on'}},won?1100:1000)}
const free=L=>{for(const o of L)if(!o.on)return o;return null};
function say(s,x,y,c){const o=free(T);if(o){o.on=true;o.s=s;o.x=x;o.y=y;o.c=c;o.t=0}}
function splash(x,y,k){for(let i=0;i<k;i++){const o=free(D);if(!o)return;o.on=true;o.x=x;o.y=y;const a=-Math.PI*(.12+.76*Math.random()),s=260+Math.random()*560;o.vx=Math.cos(a)*s;o.vy=Math.sin(a)*s;o.r=4+Math.random()*9;o.t=0}}
function toss(k,xl,T_){const o=free(B);if(!o)return;o.on=true;o.k=k;o.x0=Math.max(120,Math.min(960,xl+(Math.random()-.5)*700));o.y0=330+Math.random()*250;o.x1=xl;o.T=T_;o.t=0;o.h=170+Math.random()*170;o.r=Math.random()*6;o.w=(Math.random()<.5?-1:1)*(3+Math.random()*4);o.f=Math.random()*12;o.done=false;o.spin=11+Math.random()*7}
function spawn(){const q=t/LEN;n++;const R=150,S=780;let x=Math.random()<.5?P.x+(Math.random()-.5)*90:R+Math.random()*S;x=Math.max(R,Math.min(R+S,x));
  if(t>11&&Math.random()<.24){toss(1,x,.95);snd('whoosh',.35,.2,900,3200)}else{toss(0,x,1.42-.45*q);snd('whoosh',.4,.1)}
  if(t>8&&Math.random()<.14+.22*q){const y=x>540?x-300-Math.random()*200:x+300+Math.random()*200;toss(0,Math.max(R,Math.min(R+S,y)),1.5-.4*q)}
  next=t+(1.08-.42*q)*(.85+Math.random()*.3)}
function step(dt){t+=dt;if(t>=LEN){t=LEN;end(true);return}
  if(t>=next&&t<LEN-1)spawn();
  if(t>=nextCoin&&t<LEN-2){toss(2,170+Math.random()*740,1.9);nextCoin=t+4+Math.random()*2.5}
  // light drums that speed up with the match
  beat-=dt;if(beat<=0){const q=n|0;beat+=.25-.05*(t/LEN);wb=(wb+1)%8;if(wb%4===0)snd('kick',.28);else if(wb%4===2)snd('claps',.05,.16);else snd('tick',5200,.02)}
  P.safe=Math.max(0,P.safe-dt);
  if(P.down>0){P.down-=dt;P.v*=.86;if(P.down<=0){P.tx=P.x;P.f=0}}
  else{if(keys.ArrowLeft)P.tx=Math.max(150,P.tx-1250*dt);if(keys.ArrowRight)P.tx=Math.min(930,P.tx+1250*dt);
    let a=(P.tx-P.x)*170-P.v*23;P.v+=Math.max(-15000,Math.min(15000,a))*dt;P.v=Math.max(-1500,Math.min(1500,P.v))}
  P.x+=P.v*dt;
  for(const b of B){if(!b.on)continue;b.t+=dt;const p=b.t/b.T;
    if(!b.done&&p>.85&&P.down<=0){const d=Math.abs(b.x1-P.x);
      if(b.k===2){if(d<150&&p>.9){b.on=false;coins++;aura+=50;say('+50',P.x,GY-520,'#ffe39a');snd('chime',.1,[1318.5,1975.5],.06);continue}}
      else if(d<98&&P.safe<=0){b.done=true;b.on=false;lives--;ui.lv[lives].classList.add('x');run=0;shake=.45;flash=.3;P.down=.95;P.safe=2.1;P.f=0;P.v=(P.x-b.x1)*3;splash(P.x,GY-330,26);say('Splat',P.x,GY-540,'#ff8a9b');snd('thud',.8);snd('swish',.35);snd('groan',.22);if(navigator.vibrate)navigator.vibrate(120);if(lives<=0){end(false);return}continue}}
    if(p>=1){b.on=false;if(b.k===2)continue;splash(b.x1,GY-6,b.k?13:9);snd('pop',.12);if(P.down>0)continue;dodged++;run++;const d=Math.abs(b.x1-P.x);let g=cool()?20:10;
      if(d<205){close++;g+=15;say('Close!',P.x+(P.x<b.x1?-1:1)*150,GY-430,'#ffffff');snd('tick',1760,.1)}aura+=g;if(run===8){say('Aura on',P.x,GY-560,'#ffe39a');snd('sparkle',.08)}}}
}
let wb=0;
function paintBg(all){if(!IMG)return;if(all)bx.drawImage(IMG.plate,0,0,720,1280);bx.drawImage(IMG.crowd,0,cf*(IMG.crowd.height/10),720,IMG.crowd.height/10,0,0,720,IMG.crowd.height/10)}
function man(set,fr,x,y,k=1,sy=1){const s=SETS[set],i=s[0]+fr%s[1],w=540*k,h=w*FH/FW*sy;cx.drawImage(IMG.man,(i%COLS)*FW,(i/COLS|0)*FH,FW,FH,x-w/2,y-h*.925,w,h)}
// bits.webp rows: bottle x12, sports bottle x12, coin x12, then soft shadow, red ring, gold glow
const bit=(r,c,x,y,s)=>cx.drawImage(IMG.bits,c*150,r*150,150,150,x-s/2,y-s/2,s,s);
function ell(c,x,y,w,h,a){cx.globalAlpha=a;cx.drawImage(IMG.bits,c*150,450,150,150,x-w/2,y-h/2,w,h);cx.globalAlpha=1}
function draw(dt){cx.clearRect(0,0,W,H);if(!IMG)return;const sx=shake>0?Math.sin(shake*90)*22*shake/.45:0;if(sx)cx.translate(sx,sx*.5);
  for(const b of B)if(b.on){const p=Math.min(1,b.t/b.T);ell(b.k===2?2:1,b.x1,GY,150+130*p,(150+130*p)*.3,.25+.6*p)}
  const c=cool();if(mode==='play'&&c&&P.down<=0)ell(2,P.x,GY-250,820,860,.55+.15*Math.sin(t*9));
  ell(0,P.x,GY+6,P.down>0?470:400,96,.75);
  let far=0;
  if(mode==='win'){P.f+=dt*13;man('win',P.f|0,P.x,GY,1.06)}
  else if(mode==='lost'){P.f=Math.min(6,P.f+dt*10);man('hit',P.f|0,P.x,GY+18)}
  else if(P.down>0){const q=.95-P.down,f=q<.6?Math.min(6,q*13):Math.max(0,6-(q-.6)*17);man('hit',f|0,P.x,GY+18*Math.min(1,f/4))}
  else{const sp=Math.abs(P.v),d=sp<130?'idle':P.v<0?'left':'right';P.f+=dt*(d==='idle'?8:9+sp/120);if(!(P.safe>0&&mode==='play'&&(P.safe*14|0)%2))man(d+(c&&mode==='play'?'s':''),P.f|0,P.x,GY)}
  for(const b of B)if(b.on){const p=Math.min(1,b.t/b.T),e=p*p*.55+p*.45,x=b.x0+(b.x1-b.x0)*p,y=b.y0+(GY-60-b.y0)*e-b.h*4*p*(1-p),s=(b.k===2?.4:.42)+(b.k===2?.55:.62)*e;
    if(b.k===2)bit(2,(b.t*14|0)%12,x,y,190*s);else{cx.save();cx.translate(x,y);cx.rotate(b.r+b.w*b.t);bit(b.k,(b.f+b.t*b.spin|0)%12,0,0,(b.k?315:300)*s);cx.restore()}}
  cx.fillStyle='#d6ecff';for(const o of D)if(o.on){o.t+=dt;o.vy+=1900*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;if(o.t>.7||o.y>GY+40){o.on=false;continue}cx.globalAlpha=.9-o.t;cx.beginPath();cx.arc(o.x,o.y,o.r*(1-o.t*.6),0,6.3);cx.fill()}cx.globalAlpha=1;
  cx.textAlign='center';cx.font="78px 'Bebas Neue'";cx.lineWidth=12;cx.lineJoin='round';cx.strokeStyle='#1b0d3a';
  for(const o of T)if(o.on){o.t+=dt;if(o.t>.8){o.on=false;continue}const y=o.y-130*(1-Math.pow(1-o.t/.8,3));cx.globalAlpha=Math.min(1,(.8-o.t)*4);cx.strokeText(o.s,o.x,y);cx.fillStyle=o.c;cx.fillText(o.s,o.x,y)}cx.globalAlpha=1;
  if(mode==='win')for(const o of C)if(o.on){o.y+=o.vy*dt;o.x+=o.vx*dt;o.r+=o.w*dt;if(o.y>H){o.y=-30;o.x=Math.random()*W}cx.fillStyle=o.c;const q=Math.abs(Math.cos(o.r));cx.fillRect(o.x,o.y,20,6+22*q)}
  if(sx)cx.translate(-sx,-sx*.5);
  if(flash>0){cx.globalAlpha=flash;cx.fillStyle='#fff';cx.fillRect(0,0,W,H);cx.globalAlpha=1}}
function loop(now){if(!on)return;raf=requestAnimationFrame(loop);const gap=last?now-last:16;last=now;const dt=Math.min(.04,gap/1000);
  if(document.hidden)return;
  if(IMG&&gap<120){seen++;if(gap>24)slow++;if(seen>=90){if(slow>35&&RS>.5){RS=.5;size();paintBg(true)}seen=slow=0}}   // a phone that can't keep up gets a smaller canvas
  shake=Math.max(0,shake-dt);flash=Math.max(0,flash-dt*1.4);
  if(mode==='play'){step(dt);const m=Math.floor(t/LEN*90)+"'",s=m+aura;if(s!==hudS){hudS=s;ui.cl.textContent=m;ui.au.textContent=aura}cbk.bar(t/LEN)}
  else if(mode==='intro'||((mode==='win'||mode==='lost')&&!ui.end.classList.contains('off'))){if(!cbk.held()){auto+=dt;cbk.bar(mode==='intro'?auto/12:1);if(auto>12){cbk.next();return}}}
  ct+=dt;if(ct>(mode==='intro'?.13:.09)){ct=0;cf=(cf+1)%10;paintBg()}
  draw(dt)}
G.DODGE={build,load,drop,enter,leave,get playing(){return mode==='play'},_:{P,B,st:()=>({mode,t,lives,aura,dodged,close,coins,RS,IMG:!!IMG}),hurry(x){t=x}}};
})(window);
