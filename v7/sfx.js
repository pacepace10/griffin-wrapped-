// Griffin Wrapped sound effects: everything except the crowd and the s12 theme is synthesised here with Web Audio.
// The crowd is real match recordings cut by cut.py; authors and licences are in credits.txt.
// SFX.make(ctx, out) returns the sound kit; CUES lists [time in seconds, sound, ...args] for each story.
(function(G){
// music-xmas.mp3 is Jingle Bells (1857, public domain), own arrangement (xmas.py).
// music-four.mp3 is original (four.py).
// theme-assemble.mp3 is an original piece written for the s12 story (theme.py).
const CROWD={};['goal','win','groan','bed','chant','theme','xmas','four','drum'].forEach(k=>{CROWD[k]=fetch(k==='theme'?'theme-assemble.mp3':k==='drum'?'drumroll.mp3':k==='xmas'?'music-xmas.mp3':k==='four'?'music-four.mp3':'crowd-'+k+'.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)});
// bed-*.mp3: original music written for each slide (score.py). Loaded a slide ahead, not all at once.
// a stadium-sized echo for the effects
function echo(ctx,out){const sr=ctx.sampleRate,n=Math.floor(sr*1.7),b=ctx.createBuffer(2,n,sr);let s=99;const r=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x3fffffff-1};
  for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){const t=i/sr,k=.55-.4*Math.min(1,t/1.2);y+=k*(r()-y);d[i]=y*Math.exp(-t/.34)*Math.min(1,t/.012)}for(const [t,a] of [[.071,.5],[.113,.38],[.187,.3]])d[Math.floor(sr*(t+c*.009))]+=a}
  const cv=ctx.createConvolver();cv.buffer=b;const g=ctx.createGain();g.gain.value=.3;cv.connect(g);g.connect(out);return cv}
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

  // crowd clips; the plain synth versions above stay as a fallback until they have loaded
  const BUF={},syn={cheer:S.cheer,roar:S.roar,groan:S.groan};
  if(ctx.decodeAudioData)Object.entries(CROWD).forEach(([k,pr])=>pr.then(a=>a&&ctx.decodeAudioData(a.slice(0),d=>{BUF[k]=d},()=>{})));
  const asked={};S.need=id=>{if(!id||asked[id]||!BEDS.includes(id))return;asked[id]=1;fetch('bed-'+id+'.mp3?2').then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a,d=>{BUF['bed-'+id]=d},()=>{})).catch(()=>{asked[id]=0})};
  S.music=(t,b,id,v=.5)=>S.crowd(t,b.dry||b,'bed-'+id,v,99,1,.02);
  S.crowd=(t,b,name,v=1,dur,rate=1,fin=.01)=>{const d=BUF[name];if(!d)return false;const s=ctx.createBufferSource();s.buffer=d;s.playbackRate.value=rate;const len=Math.min(dur||99,d.duration/rate),g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+fin);g.gain.setValueAtTime(v,t+Math.max(fin,len-Math.min(.7,len*.4)));g.gain.linearRampToValueAtTime(0,t+len);s.connect(g);g.connect(b);s.start(t);s.stop(t+len+.05);return true};
  S.cheer=(t,b,dur=2.6,v=.5)=>S.crowd(t,b,'goal',v*1.3,dur,.94+R()*.12)||syn.cheer(t,b,dur,v);
  S.roar=(t,b,dur=4,v=.65)=>S.crowd(t,b,'win',v*1.3,dur)||syn.roar(t,b,dur,v);
  S.groan=(t,b,v=.35)=>S.crowd(t,b,'groan',v*1.6)||syn.groan(t,b,v);
  // entrances: each story brings things on screen with its own sound
  S.chalk=(t,b,v=.3)=>[0,.09,.2,.27,.4].forEach((o,i)=>{const d=.06+R()*.07,f=filt('bandpass',2600+R()*1800,3,env(t+o,.012,v*(.6+R()*.4),.04,b,d));noise(t+o,d+.08,f);if(!i)S.tick(t+o,b,2100,.08)});
  S.led=(t,b,v=.07,f=330)=>[1,1.5,2].forEach((m,i)=>osc('square',f*m,t+i*.055,.09,filt('lowpass',2600,.7,env(t+i*.055,.002,v,.05,b,.03))));
  S.seat=(t,b,v=.5)=>{noise(t,.04,filt('bandpass',700,2.5,env(t,.001,v,.05,b)));osc('triangle',240,t,.09,env(t,.001,v*.5,.08,b));noise(t+.07,.03,filt('bandpass',1300,2,env(t+.07,.001,v*.4,.03,b)))};
  S.ratchet=(t,b,dur=1,n=10,up=1,v=.25)=>{for(let i=0;i<n;i++){const f=up>0?700+i*90:1600-i*90;noise(t+i/n*dur,.02,filt('bandpass',f*1.6,3,env(t+i/n*dur,.001,v,.025,b)));osc('triangle',f,t+i/n*dur,.05,env(t+i/n*dur,.001,v*.4,.04,b))}};
  S.keepy=(t,b,v=.45)=>[0,.22,.38].forEach((o,i)=>S.kick(t+o,b,v*(1-i*.25)));
  S.timp=(t,b,v=.6,f=82)=>{const o=osc('sine',f*1.15,t,1.2,env(t,.004,v,1.1,b));o.frequency.exponentialRampToValueAtTime(f,t+.08);osc('sine',f*1.5,t,.6,env(t,.004,v*.35,.5,b));noise(t,.05,filt('lowpass',900,.7,env(t,.001,v*.4,.05,b)))};
  S.zip=(t,b,v=.22,dur=.35)=>{for(let x=0,i=0;x<dur;i++){noise(t+x,.008,filt('bandpass',1500+3500*x/dur,4,env(t+x,.001,v,.009,b)));x+=.017-.008*x/dur}};
  S.cloth=(t,b,v=.35)=>{noise(t,.14,filt('lowpass',1100,.8,env(t,.02,v,.12,b)));noise(t+.13,.2,filt('bandpass',1700,.8,env(t+.13,.015,v*.6,.15,b)))};
  S.pluck=(t,b,f=392,v=.16)=>{osc('triangle',f,t,.5,env(t,.003,v,.4,b));osc('sine',f*2,t,.25,env(t,.002,v*.4,.2,b))};
  S.curtain=(t,b,v=.25)=>{for(let i=0;i<14;i++)osc('sine',2600+R()*2200,t+i*.055+R()*.02,.05,env(t+i*.055,.001,v*.22,.045,b));noise(t,.85,filt('lowpass',800,.7,env(t,.25,v,.5,b)))};
  S.vhs=(t,b,v=.14)=>{noise(t,.12,filt('bandpass',2000,1,env(t,.002,v,.1,b)));const o=osc('sawtooth',90,t,.3,filt('lowpass',1500,.8,env(t,.01,v*.6,.1,b,.15)));o.frequency.linearRampToValueAtTime(420,t+.22)};
  S.horn=(t,b,d=.35,v=.1)=>[440,554,659].forEach(f=>osc('sawtooth',f,t,d+.1,filt('lowpass',3000,.7,env(t,.012,v,.06,b,d))));
  return S}

const BEDS=['s01','s02','s03','s04','s05','s06','s07','s10','s11','gta','var','baby','pm','apps','poty','boot','s14'];
const AW=(id,big)=>[[.05,'curtain'],[1.65,'thud',.4],[.9,'crowd','drum',.95,5.5],[2.7,'pop',.35],[2.9,'paper',.3,.25],[3.3,'zip',.1,.4],[0,'music',id,.62],
  ...(big?[[4.12,'roar',3.3,.45]]:[]),[4.2,'crackle',1.5,.16],[4.5,'cameras',2.6,8],[4.5,'sparkle',.06]];
const CUES={
  s01:[[0,'music','s01',.62],[0,'crowd','bed',.2,8,1,.8],[.35,'clunk'],[.75,'clunk'],[1.15,'clunk'],[1.5,'clunk'],[2.05,'thud',1],[2.67,'thud',.55],[2.98,'thud',.3],[3.12,'whoosh',.4,.35],[3.5,'boom',.6],[3.5,'sparkle',.08],[4.0,'whistle',.5,.2]],
  s02:[[0,'music','s02',.55],[.3,'chalk',.2],[.8,'chalk',.15],[1.3,'chalk',.12],[3.84,'seat',.22],[3.99,'seat',.22],[4.14,'seat',.18],[4.29,'seat',.18],[4.5,'chalk',.2],[5.5,'zip',.08,.9],[.5,'count',1.6,44,.06],[2.1,'thud',.6],[2.12,'sparkle',.06],...[...'WWLWLWDDDLLWLWLLWWLLWLLWWWWLWWLLLLLLLLLWLDLW'].map((c,i)=>[2.5+i*.045,'tick',c==='W'?1760:c==='D'?1318.5:880,.07])],
  s03:[[0,'music','s03',.58],[.75,'whoosh',.4,.3],[1.1,'whoosh',.4,.3],[1.45,'whoosh',.4,.3],[1.0,'count',1.1,17,.05],[1.7,'count',1.1,23,.05]],
  s04:[[0,'music','s04',.6],[.5,'seat'],[.7,'ratchet',.7,8,1,.14],[2.78,'thud',.18],[2.85,'thud',.22],[2.92,'thud',.26],[3.0,'thud',.3],[3.05,'zip',.12,.4],[3.45,'seat',.4],[3.5,'ratchet',1.1,14,1,.12],[6.2,'seat',.4],[6.6,'ratchet',.35,8,-1,.14],[6.93,'thud',.6],[7.25,'thud',.35],[7.45,'thud',.2]],
  s05:[[0,'music','s05',.52],[.35,'keepy'],[1.55,'kick'],[1.82,'swish',.55],[1.84,'thud',.4],[3.1,'kick'],[3.37,'swish',.55],[3.39,'thud',.4],[4.65,'kick'],[4.92,'swish',.55],[4.95,'roar',3.6,.6],[5.1,'cameras',3,9]],
  s06:[[0,'music','s06',.6],[.15,'whoosh',.6,.35],[.1,'cameras',1.8,10],[2.2,'count',1.4,32,.05],[3.55,'sparkle',.09],[4.4,'camera'],[5.6,'camera'],[6.8,'camera']],
  s07:[[0,'music','s07',.6],[.3,'vhs'],[1.0,'beep',880,.08],[2.4,'steps',9,.18,.3],[4.0,'thud',.4],[4.25,'slowmo'],[5.6,'kick',.8],[8.55,'stamp'],[8.7,'trombone']],
  s08:[[0,'crowd','four',.85,8.5],[1.2,'kick',.3],[1.75,'kick',.3],[2.3,'kick',.3],[2.85,'kick',.35]],
  s09:[[0,'crowd','bed',.8,9,1,.3],[.1,'crowd','chant',.6,2],[1.3,'flip'],[1.35,'groan',.5],[2.8,'flip'],[2.84,'cheer',1.3,.6],[3.1,'flip'],[3.25,'groan',.5],[4.5,'flip'],[4.53,'cheer',2,.65],[5.0,'flip'],[5.03,'cheer',2.4,.7],[5.1,'thud',.5],
    [6.1,'flip'],[6.15,'boom',.3],[6.12,'crowd','win',1.05,2.95],[6.2,'crowd','goal',.35,2.7,.9],[6.5,'cameras',2.3,8]],
  s10:[[0,'music','s10',.62],[.35,'cloth',.25],[.95,'whoosh',.85,.35],[1.8,'boom',.5],[1.82,'thud',.4],[2.6,'whoosh',.9,.2],[4.2,'cloth',.2],[5.75,'sparkle',.08]],
  s11:[[0,'music','s11',.62],[0,'staticn',5.9,.018],[1.0,'thunder',.7,3],[3.4,'thunder',.6,2],...[0,1,2,3,4,5].map(i=>[.8+i*.32+.2,'thud',.6])],
  gta:[[0,'music','gta',.62],[.2,'boom',.4],[.5,'pop',.3],[2.7,'stamp',.6],[2.72,'crackle',1,.14]],
  xmas:[[0,'crowd','xmas',.8,9.4],...[0,1,2].flatMap(i=>{const t=1.4+i*.75;return [[t-.25,'rustle',.25,.18],[t,'sparkle',.07]]}),[5.3,'stamp',.35]],
  var:[[0,'music','var',.58],[.05,'whoosh',.7,.25],[.6,'staticn',.3,.05],[.6,'beep',1200,.06],[.9,'ratchet',.9,12,1,.08],[3.2,'paper',.3],[5.0,'buzzer',.1],[5.0,'staticn',.4,.07],[5.4,'stamp'],[5.98,'staticn',.3,.08],[6.35,'timp',.35]],
  s12:[[0,'crowd','theme',.85,9]],
  baby:[[0,'music','baby',.6],[1.6,'sparkle',.08],[2.9,'stamp',.5],[5.7,'sparkle',.05]],
  pm:AW('pm'),apps:AW('apps'),poty:AW('poty'),boot:AW('boot',true),
  s14:[[0,'music','s14',.6],[.2,'ftw'],[.45,'whoosh',.6,.3],[1.1,'camera',.3],[1.1,'thud',.5],...[0,1,2,3].map(i=>[1.6+i*.25,'seat',.22]),[3.4,'cheer',2.6,.3],[3.5,'crackle',1.6,.14]]
};
G.SFX={make,CUES,echo};
})(window);
