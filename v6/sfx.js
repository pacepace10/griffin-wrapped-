// Griffin Wrapped sound effects: every sound is synthesised here with Web Audio (no recorded or downloaded audio).
// SFX.make(ctx, out) returns the sound kit; CUES lists [time in seconds, sound, ...args] for each story.
(function(G){
function make(ctx,out){
  const sr=ctx.sampleRate,nb=ctx.createBuffer(1,sr*2,sr),nd=nb.getChannelData(0);
  let seed=12345;const R=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
  for(let i=0;i<nd.length;i++)nd[i]=R()*2-1;
  const G_=(v)=>{const g=ctx.createGain();g.gain.value=v;return g};
  function noise(t,dur,dst){const s=ctx.createBufferSource();s.buffer=nb;s.loop=true;s.connect(dst);s.start(t,R()*1.5);s.stop(t+dur+.05);return s}
  function osc(type,f,t,dur,dst){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.connect(dst);o.start(t);o.stop(t+dur+.05);return o}
  function filt(type,f,q,dst){const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q||.7;b.connect(dst);return b}
  // attack/decay envelope on a fresh gain node feeding dst
  function env(t,a,peak,d,dst,hold){const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);if(hold)g.gain.setValueAtTime(peak,t+a+hold);g.gain.exponentialRampToValueAtTime(.0001,t+a+(hold||0)+d);g.connect(dst);return g}
  function lfo(f,depth,t,dur,param){const o=ctx.createOscillator();o.frequency.value=f;const g=ctx.createGain();g.gain.value=depth;o.connect(g);g.connect(param);o.start(t);o.stop(t+dur+.05)}
  const S={};
  S.kick=(t,b,v=1)=>{const g=env(t,.004,.9*v,.28,b);const o=osc('sine',160,t,.3,g);o.frequency.exponentialRampToValueAtTime(45,t+.14);
    noise(t,.03,filt('highpass',1500,.7,env(t,.002,.3*v,.03,b)))};
  S.thud=(t,b,v=1)=>{const g=env(t,.004,v,.35,b);const o=osc('sine',95,t,.4,g);o.frequency.exponentialRampToValueAtTime(35,t+.22);
    noise(t,.15,filt('lowpass',320,.7,env(t,.003,.5*v,.14,b)))};
  S.bounce=(t,b,v=.6)=>S.kick(t,b,v);
  S.clunk=(t,b,v=.8)=>{S.thud(t,b,v);noise(t,.03,filt('bandpass',2600,1,env(t,.001,.35*v,.04,b)));
    const h=env(t+.02,.05,.07*v,1.2,b,.3);const o=osc('sawtooth',50,t+.02,1.6,filt('lowpass',220,.7,h));o.frequency.setValueAtTime(50,t)};
  S.whoosh=(t,b,dur=.45,v=.45,f0=300,f1=2600)=>{const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+dur*.6);g.gain.linearRampToValueAtTime(0,t+dur);g.connect(b);
    const f=filt('bandpass',f0,1.1,g);f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);noise(t,dur,f)};
  S.down=(t,b,dur=.6,v=.4)=>S.whoosh(t,b,dur,v,2800,250);
  S.swish=(t,b,v=.45)=>{noise(t,.35,filt('bandpass',4200,.6,env(t,.01,v,.32,b)));noise(t+.05,.4,filt('highpass',6000,.7,env(t+.05,.02,v*.4,.35,b)))};
  S.cheer=(t,b,dur=2.6,v=.5)=>{const m=ctx.createGain();m.gain.setValueAtTime(0,t);m.gain.linearRampToValueAtTime(v,t+.22);m.gain.setValueAtTime(v,t+dur*.45);m.gain.exponentialRampToValueAtTime(.0001,t+dur);m.connect(b);
    [[480,1.3,1],[1150,1.6,.8],[2600,2.2,.45]].forEach(([f,q,a])=>{const j=ctx.createGain();j.gain.setValueAtTime(a,t);
      for(let x=t;x<t+dur;x+=.06)j.gain.linearRampToValueAtTime(a*(.7+R()*.6),x);j.connect(m);noise(t,dur,filt('bandpass',f,q,j))});
    for(let i=0;i<Math.round(dur*2);i++){const s=t+.1+R()*dur*.5,w=env(s,.08,v*.05,.5,b,.2);const o=osc('sine',1300+R()*500,s,.9,w);o.frequency.linearRampToValueAtTime(1900+R()*700,s+.35)}};
  S.roar=(t,b,dur=4,v=.65)=>{S.cheer(t,b,dur,v);S.claps(t+.3,b,dur-.4,v*.7)};
  S.groan=(t,b,v=.35)=>{[[720,260],[520,190]].forEach(([a,z])=>{const g=env(t,.12,v,1.1,b,.2);const f=filt('bandpass',a,3,g);f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(z,t+1.3);noise(t,1.5,f)})};
  S.claps=(t,b,dur=2.5,v=.45)=>{const n=Math.round(dur*70);for(let i=0;i<n;i++){const s=t+R()*dur,fade=1-(s-t)/dur;
    noise(s,.03,filt('bandpass',900+R()*1500,1.2,env(s,.001,v*(.35+R()*.65)*Math.max(.15,fade),.03,b)))}};
  S.whistle=(t,b,dur=.3,v=.3)=>{const g=env(t,.012,v,.06,b,dur);const o=osc('sine',2950,t,dur+.1,g);
    lfo(36,150,t,dur+.1,o.frequency);
    noise(t,dur,filt('highpass',3200,.7,env(t,.01,v*.12,.05,b,dur)))};
  S.ftw=(t,b)=>{S.whistle(t,b,.22);S.whistle(t+.4,b,.22);S.whistle(t+.8,b,.95)};
  S.flip=(t,b,v=.5)=>{noise(t,.025,filt('highpass',1800,.7,env(t,.001,v,.03,b)));noise(t+.1,.03,filt('highpass',1400,.7,env(t+.1,.001,v*.7,.035,b)));
    osc('square',700,t+.1,.03,filt('lowpass',1500,.7,env(t+.1,.001,v*.12,.03,b)))};
  S.tick=(t,b,f=1300,v=.16)=>osc('sine',f,t,.04,env(t,.001,v,.035,b));
  S.blip=(t,b,f=880,v=.14)=>osc('triangle',f,t,.12,env(t,.002,v,.1,b));
  S.count=(t,b,dur=1.4,n=30,v=.1)=>{let last=-1;for(let k=1;k<=n;k++){const x=1-Math.pow(1-k/n,1/3),s=t+x*dur;if(s-last<.035&&k<n)continue;last=s;S.tick(s,b,900+k/n*900,v)}};
  const bell=(t,b,f,v,d=1.2)=>{[[1,1],[2.76,.32],[5.4,.12]].forEach(([m,a])=>{if(f*m<15000)osc('sine',f*m,t,d,env(t,.003,v*a,d,b))})};
  S.chime=(t,b,v=.22,notes=[1046.5,1318.5,1568,2093],step=.07)=>notes.forEach((f,i)=>bell(t+i*step,b,f,v));
  S.sparkle=(t,b,v=.13)=>{for(let i=0;i<9;i++)bell(t+i*.035,b,2200+R()*4200,v,.5)};
  const brass=(t,b,f,d,v)=>{const g=env(t,.03,v,.35,b,d);const lp=filt('lowpass',600,1,g);lp.frequency.setValueAtTime(600,t);lp.frequency.linearRampToValueAtTime(2600,t+.08);lp.frequency.linearRampToValueAtTime(1500,t+d);
    [-7,7].forEach(c=>{const o=osc('sawtooth',f,t,d+.4,lp);o.detune.value=c})};
  S.fanfare=(t,b,v=.13,ch=[261.6,329.6,392,523.3])=>{ch.forEach(f=>{brass(t,b,f,.14,v);brass(t+.2,b,f,.14,v);brass(t+.42,b,f*1.0,1.3,v)});S.thud(t,b,.5)};
  S.power=(t,b,v=.15)=>{[98,147,196,294].forEach(f=>brass(t,b,f,1.1,v));S.boom(t,b,.6)};
  S.drumroll=(t,b,dur=3,v=.5)=>{for(let x=0;x<dur;x+=1/26){const s=t+x,a=v*(.12+.88*Math.pow(x/dur,1.6))*(.8+R()*.3);
      noise(s,.05,filt('bandpass',1900,.8,env(s,.001,a,.05,b)));osc('triangle',190,s,.05,env(s,.001,a*.25,.04,b))}};
  S.crash=(t,b,v=.32)=>{noise(t,2.2,filt('highpass',4500,.7,env(t,.002,v,2,b)));noise(t,1.2,filt('bandpass',8000,.8,env(t,.002,v*.6,1.1,b)))};
  S.pop=(t,b,v=.35)=>{const o=osc('sine',650,t,.1,env(t,.002,v,.09,b));o.frequency.exponentialRampToValueAtTime(140,t+.08);noise(t,.03,filt('bandpass',1800,1,env(t,.001,v*.6,.03,b)))};
  S.camera=(t,b,v=.25)=>{noise(t,.012,filt('highpass',3000,.7,env(t,.001,v,.012,b)));noise(t+.06,.015,filt('highpass',2500,.7,env(t+.06,.001,v*.8,.015,b)))};
  S.cameras=(t,b,dur=2,n=8)=>{for(let i=0;i<n;i++)S.camera(t+R()*dur,b,.12+R()*.12)};
  S.crackle=(t,b,dur=1.6,v=.3)=>{for(let i=0;i<70;i++){const s=t+R()*dur;noise(s,.008,filt('highpass',2500,.7,env(s,.001,v*(.3+R()*.7),.01,b)))}};
  S.boom=(t,b,v=.7)=>{const o=osc('sine',70,t,1.1,env(t,.005,v,1,b));o.frequency.exponentialRampToValueAtTime(28,t+.9);noise(t,1.2,filt('lowpass',220,.7,env(t,.005,v*.6,1.1,b)))};
  S.firework=(t,b,v=.5)=>{S.whoosh(t,b,.5,v*.5,600,4000);S.boom(t+.5,b,v*.7);S.crackle(t+.6,b,1.4,v*.6)};
  S.riser=(t,b,dur=1,v=.3)=>{const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.05);g.connect(b);
    const f=filt('bandpass',200,1.5,g);f.frequency.setValueAtTime(200,t);f.frequency.exponentialRampToValueAtTime(5000,t+dur);noise(t,dur,f);
    const og=G_(.3);og.connect(g);const o=osc('sine',180,t,dur,og);o.frequency.exponentialRampToValueAtTime(900,t+dur)};
  S.thunder=(t,b,v=.7,dur=3)=>{const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.06);for(let x=.1;x<dur;x+=.12)g.gain.linearRampToValueAtTime(v*(1-x/dur)*(.4+R()*.6),t+x);g.gain.linearRampToValueAtTime(0,t+dur);g.connect(b);
    noise(t,dur,filt('lowpass',160,.9,g));noise(t,.25,filt('bandpass',900,.8,env(t,.003,v*.4,.25,b)))};
  S.bells=(t,b,dur=8,v=.07)=>{for(let x=0;x<dur;x+=.24){const s=t+x+(R()-.5)*.02;for(let k=0;k<4;k++)osc('sine',5200+R()*3800,s+k*.006,.12,env(s+k*.006,.001,v*(.5+R()*.5),.09,b));
      noise(s,.05,filt('highpass',7000,.7,env(s,.001,v*.5,.05,b)))}};
  S.buzzer=(t,b,v=.16)=>{[110,117].forEach(f=>osc('square',f,t,.55,filt('lowpass',1100,.7,env(t,.01,v,.08,b,.45))))};
  S.beep=(t,b,f=1000,v=.12)=>osc('sine',f,t,.1,env(t,.004,v,.03,b,.06));
  S.paper=(t,b,v=.25,dur=.18)=>{const g=env(t,.01,v,dur,b);for(let x=0;x<dur;x+=.02)g.gain.setValueAtTime(v*(.3+R()*.7)*(1-x/dur),t+x);noise(t,dur,filt('bandpass',3200,.8,g))};
  S.rustle=(t,b,dur=.3,v=.22)=>{for(let x=0;x<dur;x+=.06)S.paper(t+x,b,v,.05)};
  S.stamp=(t,b,v=.9)=>{S.thud(t,b,v);S.paper(t,b,.2,.08)};
  S.trombone=(t,b,v=.12)=>{[[196,.32],[185,.32],[174.6,.32],[164.8,1.1]].forEach(([f,d],i)=>{const s=t+i*.36,g=env(s,.04,v,.25,b,d-.1);const lp=filt('lowpass',1100,1,g);
      const o=osc('sawtooth',f,s,d+.3,lp);if(i===3)lfo(5.5,6,s,d+.3,o.frequency)})};
  S.musicbox=(t,b,v=.12,notes=[1318.5,1568,1760,1568,1318.5,1174.7,1318.5,1046.5],step=.32)=>notes.forEach((f,i)=>{const s=t+i*step;
      osc('triangle',f,s,1.4,env(s,.002,v,1.3,b));osc('sine',f*4,s,.4,env(s,.002,v*.25,.3,b))});
  S.success=(t,b,v=.12)=>{[523.3,659.3,784,1046.5,1318.5].forEach((f,i)=>osc('triangle',f,t+i*.07,.3,env(t+i*.07,.003,v,.25,b)));
    [523.3,659.3,784,1046.5].forEach(f=>osc('triangle',f,t+.4,1.2,env(t+.4,.01,v*.7,1.1,b,.2)))};
  S.staticn=(t,b,dur=.4,v=.08)=>noise(t,dur,filt('highpass',1200,.7,env(t,.01,v,.1,b,dur)));
  S.steps=(t,b,n=8,step=.18,v=.35)=>{for(let i=0;i<n;i++){const s=t+i*step;noise(s,.05,filt('lowpass',500,.8,env(s,.002,v*(.7+R()*.3),.06,b)))}};
  S.slowmo=(t,b,v=.3)=>{const o=osc('sine',420,t,.8,env(t,.02,v,.7,b));o.frequency.exponentialRampToValueAtTime(70,t+.7);S.whoosh(t,b,.6,v*.7,3000,300)};
  return S}

const AW=[[.05,'whoosh',.9,.35,200,1200],[.9,'down',.6,.3],[1.65,'thud',.5],[.95,'drumroll',3.1,.45],[2.7,'pop',.4],[2.9,'paper',.3,.25],[3.3,'whoosh',.6,.25,500,2000],
  [4.1,'crash',.32],[4.1,'fanfare',.12],[4.12,'roar',3.6,.55],[4.2,'crackle',1.5,.25],[4.5,'cameras',2.6,9],[4.45,'chime',.18],[5.4,'pop',.25]];
const CUES={
  s01:[[.35,'clunk'],[.75,'clunk'],[1.15,'clunk'],[1.5,'clunk'],[1.3,'down',.75,.35],[2.05,'thud',1],[2.67,'thud',.55],[2.98,'thud',.3],[3.1,'riser',.4,.25],[3.5,'boom',.6],[3.5,'sparkle'],[3.55,'cheer',3,.35],[4.0,'whistle',.5,.28],[4.15,'whoosh',.5,.3]],
  s02:[[.3,'whoosh',.4,.3],[.5,'count',1.6,44],[2.1,'pop',.35],[1.9,'whoosh',.4,.25],
    ...[...'WWLWLWDDDLLWLWLLWWLLWLLWWWWLWWLLLLLLLLLWLDLW'].map((c,i)=>[2.5+i*.045,'blip',c==='W'?1046.5:c==='D'?784:523.3,.1]),[4.9,'whoosh',.4,.2]],
  s03:[[.35,'whoosh',.4,.3],[.8,'whoosh',.5,.3],[1.15,'whoosh',.5,.3],[1.5,'whoosh',.5,.3],[1.0,'count',1.1,17,.08],[1.35,'count',1.1,4,.08],[1.7,'count',1.1,23,.08],[2.9,'whoosh',.4,.2]],
  s04:[[.5,'whoosh',.4,.3],[.7,'whoosh',.7,.3,200,1500],[3.0,'whoosh',.4,.25],[3.4,'riser',1.1,.25],[4.5,'chime',.2],[4.5,'cheer',1.8,.3],[6.2,'whoosh',.4,.25],[6.6,'down',.4,.35],[6.93,'thud',.5],[7.25,'thud',.3],[7.45,'thud',.18],[6.9,'groan',.3]],
  s05:[[.35,'whoosh',.4,.3],[.6,'whoosh',.5,.25,200,1200],
    [1.4,'kick'],[1.82,'swish'],[1.85,'cheer',1.4,.35],[2.95,'kick'],[3.37,'swish'],[3.4,'cheer',1.4,.4],[4.5,'thud',.7],[4.92,'swish'],[4.55,'roar',3,.5],[6.3,'chime',.2]],
  s06:[[.1,'whoosh',.8,.3,200,1500],[.9,'whoosh',.5,.3],[2.2,'count',1.4,32],[3.6,'sparkle'],[4.4,'pop'],[5.6,'pop'],[6.8,'pop'],[6.85,'chime',.15]],
  s07:[[.3,'whoosh',.4,.3],[1.0,'beep',880,.1],[2.4,'steps',9,.18,.3],[4.0,'thud',.4],[4.25,'slowmo'],[5.6,'kick',.7],[5.66,'whoosh',.7,.35,1500,400],[6.9,'groan',.4],[7.5,'blip',660],[8.55,'stamp'],[8.7,'trombone']],
  s08:[[.35,'whoosh',.4,.3],...[0,1,2,3].map(i=>[.8+i*.55,'whoosh',.45,.3]),...[0,1,2,3].map(i=>[1.2+i*.55,'pop',.35]),...[0,1,2,3].map(i=>[1.22+i*.55,'blip',[523.3,659.3,784,1046.5][i],.16]),
    [3.6,'fanfare',.11],[3.65,'cheer',2.6,.4],[4.3,'sparkle']],
  s09:[[.35,'whoosh',.4,.3],[.6,'whoosh',.5,.25],[1.3,'flip'],[1.4,'groan',.35],[2.8,'flip'],[2.9,'cheer',1.6,.45],[3.1,'flip'],[3.2,'groan',.3],[4.5,'flip'],[4.6,'cheer',1.4,.5],[5.0,'flip'],[5.1,'cheer',1.6,.55],
    [6.1,'flip'],[6.15,'roar',2.9,.7],[6.2,'firework',.5],[6.5,'cameras',2.3,10],[6.3,'crackle',2.2,.2]],
  s10:[[.35,'whoosh',.4,.3],[.9,'down',.9,.3],[1.8,'thud',.6],[2.2,'riser',.8,.15],[3.0,'pop',.3],[3.0,'sparkle'],[3.7,'whoosh',1.2,.2,800,5000],[4.2,'whoosh',.4,.2],[4.9,'pop',.2]],
  s11:[[.2,'thunder',.35,2],[1.0,'thunder',.7,3],[3.4,'thunder',.6,2.6],...[0,1,2,3,4,5].map(i=>[.8+i*.32+.25,'thud',.55]),[3.0,'groan',.25],
    [5.2,'riser',.4,.3],[5.6,'boom',.5],[5.6,'sparkle'],[5.8,'pop',.4],[5.85,'cheer',2.2,.4],[8.0,'success']],
  xmas:[[0,'bells',9,.05],[.35,'whoosh',.4,.3],...[0,1,2].map(i=>[.95+i*.15,'thud',.45]),...[0,1,2].flatMap(i=>{const t=1.4+i*.75;return [[t-.25,'rustle',.25],[t,'pop',.4],[t+.05,'chime',.15,[1568,2093]],[t+.1,'cheer',1.2,.3]]}),
    [3.9,'chime',.2],[4.0,'cheer',2,.35],[5.3,'stamp',.7]],
  var:[[.6,'staticn',.3,.06],[.6,'beep',1200,.08],[.9,'whoosh',.9,.15,600,2400],[1.5,'beep',1000],[2.0,'beep',1000],[2.5,'beep',1000],[3.15,'chime',.18,[784,1046.5]],[3.2,'whoosh',.45,.3],
    [5.0,'buzzer'],[5.0,'staticn',.4,.08],[5.4,'stamp'],[5.5,'groan',.25],[7.6,'pop',.2]],
  s12:[[.4,'whoosh',.5,.3],[.7,'riser',.7,.2],[1.1,'whoosh',.35,.3],[1.2,'whoosh',.35,.3],[1.45,'power'],[1.45,'roar',3,.5],[2.6,'whoosh',.6,.3],[4.4,'pop',.25]],
  baby:[[.3,'whoosh',.6,.15,2000,6000],[.5,'musicbox',.1],[1.1,'whoosh',.8,.2,300,1500],[1.6,'sparkle',.12],[1.6,'chime',.14],[2.9,'stamp',.6],[3.8,'whoosh',.4,.15],[5.6,'whoosh',.6,.12,2000,6000],[5.7,'sparkle',.08]],
  pm:AW,apps:AW,poty:AW,boot:AW,
  s14:[[.2,'ftw'],[.4,'whoosh',.6,.3],[1.2,'whoosh',.5,.25],...[0,1,2,3].map(i=>[1.6+i*.25,'tick',1000+i*150,.12]),[2.4,'claps',3.5,.3],[3.4,'chime',.18],[3.4,'cheer',3,.3],[4.4,'sparkle',.1]]
};
G.SFX={make,CUES};
})(window);
