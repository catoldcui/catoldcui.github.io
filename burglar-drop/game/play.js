// The three ropes on the page. Every picture is the game's own; the falling, the timing and the burglar's reactions follow the game's numbers.
// A scene only knows units (the game's own: a floor is 600 high, the ground is y = 1800). paint() turns its list into pixels.
(()=>{
const GRAV=3400,FLOOR=1800,DT=1/120,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,u)=>a+(b-a)*u,rnd=(a,b)=>a+Math.random()*(b-a);
const back=u=>{u=clamp(u,0,1);return 1+2.7*(u-1)**3+1.7*(u-1)**2},easeOut=u=>1-(1-u)**3;
const cross=(a,b,c,d,e,f,g,h)=>{const q=(c-a)*(h-f)-(d-b)*(g-e);if(!q)return-1;const s=((e-a)*(h-f)-(f-b)*(g-e))/q,t=((e-a)*(d-b)-(f-b)*(c-a))/q;return s>=0&&s<=1&&t>=0&&t<=1?t:-1};
const SQUASH=[0,.035,.25,.285,.315,.35,.395,.45,.52];
const pickSquash=t=>{let i=0;for(let n=0;n<SQUASH.length;n++)if(t>=SQUASH[n])i=n;return i};

// ---------- the burglar ----------
class Man{
 constructor(x,dir,v){this.x=x;this.dir=dir;this.v=v;this.ph=0;this.y=0;this.go('walk')}
 go(st){this.st=st;this.t=0}
 step(dt){this.t+=dt;if(this.st==='walk'||this.st==='carry'||this.st==='flee'){const v=this.v*(this.st==='flee'?3.4:this.st==='carry'?1.25:1);this.x+=v*this.dir*dt;this.ph+=v*dt/(this.st==='flee'?210:121)}}
 frame(){const t=this.t,loop=(n,p)=>Math.floor(t/p*n)%n;
  switch(this.st){
   case'walk':return['walk','walk',Math.floor(this.ph*16)%16];
   case'look':return['walk','look',t<.1?0:1];
   case'jump':return['walk','jump',t<.1?0:t<.2?1:t<.32?2:3+Math.floor(t*24)%2];
   case'grab':return['zap','grab',t<.15?0:t<.3?1:2];
   case'carry':return['zap','carry',Math.floor(this.ph*12)%12];
   case'flee':return['zap','flee',Math.floor(this.ph*10)%10];
   case'grin':return['piano','grin',loop(8,TAU/9)];
   case'squash':return[this.burnt?'zap':'hero',this.burnt?'squashb':'squash',pickSquash(t)];
   default:return[this.burnt?'zap':this.teeth?'piano':'hero',this.burnt?'dizzyb':this.teeth?'dizzyp':'dizzy',loop(12,TAU/5.4)]}}
 draw(o,clock){if(this.st==='gone')return;const[s,a,i]=this.frame(),y=FLOOR-this.y-(this.st==='jump'&&this.t<.18?34*Math.sin(this.t/.18*Math.PI):0);
  if(!this.y)o.push(['e',this.x,FLOOR+3,this.st==='squash'&&this.t<.3?99:62,11,'rgba(20,10,30,.34)']);
  o.push(['m',s,a,i,this.x,y,this.dir,1]);
  if(this.burnt&&this.st==='dizzy')for(let n=0;n<3;n++){const u=(clock*.55+n/3)%1,z=.34+u*.5;o.push(['s','fx_smoke',this.x+(n*16-24+Math.sin(clock*2+n*2)*10)*this.dir,y-190-u*92,u*.8,z,z,.85*Math.min(1,u*5)*(1-u)])}
  if(this.st==='dizzy'||this.st==='squash'&&this.t>.3)for(let n=0;n<3;n++){const a=clock*4+n*TAU/3,z=.42+Math.sin(a)*.08;o.push(['s','fx_star',this.x+Math.cos(a)*58,y-222+Math.sin(a)*13,a,z,z,1])}}
}

// ---------- what every scene shares ----------
const HALF={bong:406,crash:257,zap:250,done:377,late:162,early:188}; // half of each big word, so none runs off the picture
class Scene{
 constructor(view,o={}){this.view=view;this.calm=!!o.calm;this.tell=o.tell||(()=>{});this.noise=o.noise||(()=>{});this.clock=0;this.acc=0;this.slow=0;this.shake=0;this.bits=[];this.words=[];this.stubs=[];this.trail=[];this.idle=0;this.cuts=0}
 advance(d){d=Math.min(d,.05);this.clock+=d;this.shake=Math.max(0,this.shake-d*70);this.trail=this.trail.filter(p=>this.clock-p[2]<.2);
  let k=1;if(this.slow>0){this.slow-=d;k=.34}
  this.acc+=d*k;while(this.acc>=DT){this.acc-=DT;this.tick(DT);this.effects(DT)}}
 effects(dt){for(const b of this.bits){b.t+=dt;if(b.rest)continue;b.vy+=(b.g||0)*dt;b.x+=(b.vx||0)*dt;b.y+=(b.vy||0)*dt;b.a+=(b.va||0)*dt;
   if(b.chip&&b.y>b.fy&&b.vy>0){b.y=b.fy;if(b.vy>240){b.vy*=-.36;b.vx*=.55;b.va*=.5}else b.rest=true}}
  this.bits=this.bits.filter(b=>b.t<b.life);for(const w of this.words)w.t+=dt;this.words=this.words.filter(w=>w.t<w.life);
  for(const s of this.stubs){s.av+=(-s.a*GRAV/Math.max(120,s.len)*.6-s.av*1.6)*dt;s.a+=s.av*dt}}
 bit(k,x,y,o){this.bits.push({k,x,y,t:0,life:.5,s:1,a:0,...o})}
 puff(x,y,n,s=1){for(let i=0;i<n;i++)this.bit('fx_puff',x+rnd(-26,26)*s,y+rnd(-12,8)*s,{vx:rnd(-120,120)*s,vy:rnd(-70,-8)*s,life:rnd(.4,.75),s:rnd(.35,.8)*s,kind:'puff'})}
 chips(names,n,x,y,sp){for(let i=0;i<n;i++){const a=rnd(0,TAU);this.bit(names[i%names.length],x+rnd(-30,30),y+rnd(-20,20),{vx:Math.cos(a)*sp*rnd(.35,1.1),vy:Math.sin(a)*sp*rnd(.3,.9)-sp*.6*rnd(.5,1.2),g:1900,va:rnd(-9,9),a:rnd(0,TAU),s:rnd(.8,1.2),chip:true,fy:FLOOR-6+rnd(-10,18),life:5})}}
 word(k,x,y,life=.95){const h=(HALF[k]||260)+20,v=this.view;x=clamp(x,v.x+h,v.x+v.w-h);this.words.push({k,x,y,t:0,life,rot:rnd(-.1,.1)})}
 snip(x,y,dir){this.noise('snip');for(let i=0;i<7;i++){const a=dir+rnd(-.9,.9);this.bit('fx_star',x,y,{vx:Math.cos(a)*rnd(120,420),vy:Math.sin(a)*rnd(120,420)-60,g:900,va:9,s:rnd(.2,.42),life:rnd(.25,.5)})}this.bit('fx_ring',x,y,{life:.22,s:.5,kind:'ring'})}
 bang(x,y,word,s=1,wy=y-150*s){this.bit('fx_burst',x,y,{life:.5,s:1.35*s,a:rnd(0,1),kind:'burst'});this.word(word,x,wy);if(!this.calm)this.shake=26*s;this.puff(x,FLOOR,7,1.1);for(let i=0;i<6;i++){const a=rnd(-2.8,-.3);this.bit('fx_star',x,y,{vx:Math.cos(a)*rnd(200,520),vy:Math.sin(a)*rnd(200,520),g:1100,va:8,s:rnd(.4,.8),life:rnd(.5,.9)})}}
 // A finger or a mouse going from one point to the next.
 swipe(x0,y0,x1,y1){this.trail.push([x1,y1,this.clock]);const l=Math.hypot(x1-x0,y1-y0);if(l<1)return 0;const ex=(x1-x0)/l*20,ey=(y1-y0)/l*20;let n=0;for(const r of this.ropes()){const v=cross(x0-ex,y0-ey,x1+ex*.5,y1+ey*.5,r.ax,r.ay,r.bx,r.by);if(v>=0){n++;const x=lerp(r.ax,r.bx,v),y=lerp(r.ay,r.by,v);this.stubs.push({x:r.ax,y:r.ay,len:Math.min(Math.hypot(x-r.ax,y-r.ay),(r.end-r.ay)*.85),a:Math.atan2(r.bx-r.ax,r.end-r.ay),av:rnd(-1.5,1.5),id:r.id});this.snip(x,Math.min(y,r.end-8),Math.atan2(y1-y0,x1-x0));r.cut()}}if(n)this.cuts+=n;return n}
 lift(){this.trail.push([NaN,0,this.clock])}
 // The same thing without a finger, for a keyboard.
 cutAll(){const r=this.ropes();if(!r.length)return;const y=r.reduce((s,q)=>s+(q.ay+q.by)/2,0)/r.length,x0=Math.min(...r.map(q=>q.ax))-150,x1=Math.max(...r.map(q=>q.ax))+150;this.lift();for(let i=0;i<8;i++)this.swipe(lerp(x0,x1,i/8),y,lerp(x0,x1,(i+1)/8),y);this.lift()}
 rope(o,ax,ay,bx,by,hot=0){const p=[[ax,ay],[bx,by]];if(hot>0)o.push(['l',p,'rgba(255,226,90,'+(.55*hot).toFixed(2)+')',30]);o.push(['l',p,'#25112b',15],['l',p,hot>.5?'#ffd84a':'#dba862',7.4],['l',p,hot>.5?'#fff6c4':'#f9deaa',7.4,[5,8]])}
 hand(o,x0,x1,y){const u=this.calm?.5:clamp((this.clock*.75%1.5)/1,0,1),q=u*u*(3-2*u),x=lerp(x0,x1,q),a=u>=1?0:Math.min(1,u*8);if(a<=0)return;o.push(['l',[[lerp(x0,x,.35),y],[x,y]],'rgba(255,241,168,'+(.8*a).toFixed(2)+')',13]);o.push(['s','finger',x,y,0,2.1,2.1,a])}
 list(){const o=[];for(const s of this.stubs){const x=s.x+Math.sin(s.a)*s.len,y=s.y+Math.cos(s.a)*s.len;o.push(['l',[[s.x,s.y],[x,y]],'#25112b',12.5],['l',[[s.x,s.y],[x,y]],'#cf9a55',5.6])}
  for(const b of this.bits)if(b.chip&&b.rest)o.push(['s',b.k,b.x,b.y,b.a,b.s*.92,b.s*.92,clamp((b.life-b.t)*2,0,1)]);
  this.body(o);
  for(const b of this.bits){if(b.chip){if(!b.rest)o.push(['s',b.k,b.x,b.y,b.a,b.s,b.s,1]);continue}const u=b.t/b.life;let z=b.s,a=clamp((1-u)*2.5,0,1);if(b.kind==='puff'){z*=.5+u*.9;a=1-u*u}else if(b.kind==='ring'){z*=easeOut(u);a=1-u}else if(b.kind==='burst'){z*=back(Math.min(1,u*2.6));a=clamp((1-u)*3,0,1)}o.push(['s',b.k,b.x,b.y,b.a,z,z,a])}
  for(const w of this.words){const u=w.t/w.life,z=u<.16?back(u/.16):1;o.push(['s','w_'+w.k,w.x,w.y-26*u,w.rot,z,z,clamp((1-u)*4,0,1)])}
  this.over?.(o);
  const run=[];for(const p of this.trail)Number.isNaN(p[0])?run.push([]):(run.length||run.push([]),run[run.length-1].push(p));
  for(const p of run)for(let i=1;i<p.length;i++){const f=1-(this.clock-p[i][2])/.2;if(f>0)o.push(['l',[p[i-1],p[i]],'rgba(255,181,46,.55)',44*f],['l',[p[i-1],p[i]],'rgba(255,241,168,.9)',28*f],['l',[p[i-1],p[i]],'#fff',12*f])}
  return o}
 offset(){if(!this.shake)return[0,0];return[Math.sin(this.clock*91)*this.shake*.9,Math.cos(this.clock*77)*this.shake*1.5]}
}

// ---------- something big on two ropes, and him underneath: the sign, and the piano ----------
class Heavy extends Scene{
 constructor(view,o){super(view,o);Object.assign(this,o.item);this.cx=o.cx||580;this.man=new Man(o.from??-40,1,o.v||120);this.lo=o.lo||340;this.hi=o.hi||820;this.hang()}
 hang(){this.x=this.cx;this.rest0=this.attach+this.oy;this.y=this.rest0;this.a=0;this.va=0;this.vx=0;this.vy=0;this.cutL=this.cutR=this.swung=false;this.st='hung';this.t=0;this.stubs=[]}
 pt(s){const c=Math.cos(this.a),n=Math.sin(this.a),x=s*this.two,y=-this.oy;return[this.x+x*c-y*n,this.y+x*n+y*c]}
 ropes(){if(this.st!=='hung'&&this.st!=='swing')return[];const r=[];for(const s of[-1,1])if(!(s<0?this.cutL:this.cutR)){const p=this.pt(s);r.push({id:s,ax:this.cx+s*this.two,ay:this.view.y-20,bx:p[0],by:p[1]+this.reach,end:p[1],cut:()=>this.snap(s)})}return r}
 snap(s){if(s<0)this.cutL=true;else this.cutR=true;this.t=0;if(this.cutL&&this.cutR){const fresh=this.st==='hung'||this.fresh>this.clock;if(this.st==='swing'&&fresh){this.a*=.5;this.va=0;this.swung=false}this.st='fall';this.noise('fall');this.tell('cut')}else{this.swung=true;this.st='swing';this.fresh=this.clock+.12}}
 rehang(){if(this.st==='bounce'){this.asked=true;return}if(this.st!=='down')return;this.asked=false;this.st='rise';this.t=0;this.from=[this.x,this.y,this.a];this.stubs=[];this.tell('hang')}
 tick(dt){const m=this.man;this.t+=dt;m.step(dt);
  if(m.st==='walk'&&this.st!=='fall'){if(m.dir>0&&m.x>this.hi)m.dir=-1;else if(m.dir<0&&m.x<this.lo)m.dir=1}
  if(this.st==='swing'){const s=this.cutL?1:-1,d=Math.hypot(this.two,this.oy),want=-s*Math.atan2(this.two,this.oy),in_=(this.w*this.w+this.h*this.h)/12+d*d;this.va+=(-GRAV*d/in_*Math.sin(this.a-want)-1.3*this.va)*dt;this.a+=this.va*dt;const ax=this.cx+s*this.two,ay=this.attach,c=Math.cos(this.a),n=Math.sin(this.a),x=s*this.two,y=-this.oy;this.x=ax-(x*c-y*n);this.y=ay-(x*n+y*c)}
  else if(this.st==='fall'){this.vy+=GRAV*dt;this.y+=this.vy*dt;this.a+=this.va*dt;this.va-=(this.a*9+this.va*1.5)*dt;this.x+=(clamp(m.x,this.cx-this.sway,this.cx+this.sway)-this.x)*3*dt;
   if((m.st==='walk'||m.st==='look')&&this.t>.12&&m.st!=='look')m.go('look');
   const low=this.y+Math.abs(Math.sin(this.a))*this.w/2+Math.cos(this.a)*this.h/2;
   if(!this.near&&low+this.vy*.09>FLOOR-215){this.near=true;this.slow=.16}
   if(low>FLOOR-205)this.hit()}
  else if(this.st==='bounce'){this.vy+=GRAV*dt;this.y+=this.vy*dt;this.va+=(-60*(this.a-this.lean)-9*this.va)*dt;this.a+=this.va*dt;const at=FLOOR-this.h/2-6;if(this.y>at&&this.vy>0){this.y=at;if(this.vy>300){this.vy*=-.3;this.puff(this.x-this.w*.35,FLOOR,4);this.puff(this.x+this.w*.35,FLOOR,4);this.noise('thud')}else{this.vy=0;this.st='down';this.t=0;if(this.asked)this.rehang()}}}
  else if(this.st==='down'){this.va+=(-60*(this.a-this.lean)-9*this.va)*dt;this.a+=this.va*dt}
  else if(this.st==='rise'){const u=clamp(this.t/.9,0,1),q=u*u*(3-2*u);this.x=lerp(this.from[0],this.cx,q);this.y=lerp(this.from[1],this.rest0,q);this.a=lerp(this.from[2],0,q);if(u>=1){this.near=false;this.hang()}}
  this.after(dt)}
 }
class Sign extends Heavy{
 constructor(view,o){super(view,{...o,item:{k:'sign',w:950,h:352,oy:202,two:357,attach:o.attach,sway:75,lean:-.035,reach:0}})}
 hit(){const m=this.man;this.vy=-560;this.va=(m.x>this.x?-1:1)*1.4;this.st='bounce';m.go('squash');this.bang(m.x,FLOOR-190,'crash',1.15,this.y-this.h/2-50);this.noise('crash');this.tell(this.swung?'hit2':'hit')}
 after(){const m=this.man;if(m.st==='squash'&&m.t>.75)m.go('dizzy');
  if(m.st==='dizzy'){if(this.st==='rise'){m.y=Math.max(0,m.y-DT*900);if(!m.y&&this.t>.6){m.go('walk')}}else m.y=lerp(m.y,310,1-Math.exp(-DT*9))}}
 body(o){const ropes=this.ropes();if(this.st==='rise')for(const s of[-1,1]){const p=this.pt(s);this.rope(o,this.cx+s*this.two,this.view.y-20,p[0],p[1])}
  for(const r of ropes)this.rope(o,r.ax,r.ay,r.bx,r.end,this.cuts?0:.45+.3*Math.sin(this.clock*5));
  this.man.draw(o,this.clock);o.push(['s','sign',...this.pt0(),this.a,1,1,1])}
 pt0(){const n=Math.sin(this.a),c=Math.cos(this.a);return[this.x+this.oy*n,this.y-this.oy*c]}
 over(o){if(this.st==='hung'&&!this.cuts&&this.clock>.9)this.hand(o,this.cx-460,this.cx+460,this.attach-78)}
}
class Piano extends Heavy{
 constructor(view,o){super(view,{...o,item:{k:'piano',w:232,h:196,oy:96,two:94,attach:o.attach,sway:240,lean:0,reach:70}})}
 hit(){const m=this.man;this.st='gone';this.t=0;m.x=lerp(m.x,this.x,.3);m.teeth=true;m.go('squash');this.bang(m.x,FLOOR-170,'bong',1.3);this.chips(['d_wood','d_key','d_keyb','d_key','d_spring','d_wood'],26,m.x,FLOOR-170,560);for(let i=0;i<5;i++)this.bit('d_note',m.x+rnd(-70,70),FLOOR-200,{vx:rnd(-140,140),vy:rnd(-300,-170),va:rnd(-2,2),s:1.2,life:1.5});this.noise('piano');this.tell('hit')}
 after(){const m=this.man;if(this.st!=='gone')return;if(m.st==='squash'&&m.t>.75)m.go('dizzy');if(m.st==='dizzy'&&m.t>1.9){m.go('grin');this.tell('grin')}}
 pt0(){const n=Math.sin(this.a),c=Math.cos(this.a);return[this.x+this.oy*n,this.y-this.oy*c]}
 again(){if(this.st!=='gone')return;this.near=false;this.man=new Man(-120,1,this.man.v);this.bits=this.bits.filter(b=>!b.chip);this.hang();this.st='rise';this.from=[this.cx,this.view.y-260,0]}
 body(o){if(this.st==='rise')for(const s of[-1,1]){const p=this.pt(s);this.rope(o,this.cx+s*this.two,this.view.y-20,p[0],p[1])}
  for(const r of this.ropes())this.rope(o,r.ax,r.ay,r.bx,r.end,this.cuts?0:.4+.3*Math.sin(this.clock*5));
  this.man.draw(o,this.clock);if(this.st!=='gone')o.push(['s','piano',...this.pt0(),this.a,1,1,1])}
 over(o){if(this.st==='hung'&&!this.cuts&&this.clock>1.2)this.hand(o,this.cx-210,this.cx+210,(this.view.y+this.attach)/2)}
}

// ---------- the first level: one chandelier, one burglar, and it matters when ----------
class First extends Scene{
 constructor(view,o){super(view,o);this.lx=520;this.top=1244;this.len=70;this.enter()}
 enter(){this.man=new Man(-70,1,150);this.vase=true;this.lamp('hung');this.lampY=0;this.stubs=[];this.won=this.near=false;this.missed=0}
 lamp(st){this.ls=st;this.lt=0;this.lv=0}
 ropes(){return this.ls==='hung'?[{ax:this.lx,ay:this.top,bx:this.lx,by:this.top+this.len+85,end:this.top+this.len+4,cut:()=>{this.lamp('fall');this.noise('fall');this.tell('cut')}}]:[]}
 // Would it land on him if it started falling now?
 inWay(lead){const m=this.man;if(!['walk','carry','jump','grab','look'].includes(m.st))return false;const v=m.st==='walk'?m.v:m.st==='carry'?m.v*1.25:0,d=(m.x+v*m.dir*lead-this.lx)*m.dir;return d>-142&&d<70}
 tick(dt){const m=this.man;this.lt+=dt;m.step(dt);
  if(this.ls==='fall'){this.lv+=GRAV*dt;this.lampY+=this.lv*dt;const low=this.top+this.len+132+this.lampY;
   if(!this.near&&low>FLOOR-330&&this.inWay(0)){this.near=true;this.slow=.14;if(m.st==='walk')m.go('look')}
   if(low>FLOOR-215&&this.inWay(0))this.hit();else if(low>FLOOR-8)this.miss()}
  else if(this.ls==='broken'&&this.lt>1.3&&!this.won){this.lamp('lower');this.lampY=-240;this.near=false;this.stubs=[]}
  else if(this.ls==='lower'){this.lampY=lerp(-240,0,back(this.lt/.45));if(this.lt>.45){this.lampY=0;this.lamp('hung')}}
  if(m.st==='walk'&&m.x>808){m.go('grab');this.noise('grab')}
  else if(m.st==='grab'&&m.t>.6){m.dir=-1;m.go('carry');this.vase=false}
  else if(m.st==='grab'&&m.t>.32)this.vase=false;
  else if(m.st==='jump'&&m.t>.95)m.go(m.dir>0?'walk':'carry');
  else if(m.st==='look'&&m.t>.6)m.go('walk');
  else if(m.st==='carry'&&m.x<-110){m.go('gone');this.tell('lost')}
  else if(m.st==='gone'&&!this.won&&m.t>1.4)this.enter();
  else if(m.st==='squash'&&m.t>.75)m.go('dizzy');
  else if(m.st==='dizzy'&&m.t>1.7){m.dir=-1;m.go('flee');this.noise('flee')}
  else if(m.st==='flee'&&m.x<-150){m.go('gone')}}
 hit(){const m=this.man;this.lamp('broken');this.won=true;this.vase=true;m.x=lerp(m.x,this.lx,.25);m.burnt=true;m.dir=1;m.go('squash');this.bang(m.x,FLOOR-170,'zap',1.1);this.chips(['d_crystal','d_brass','d_crystal','d_glass'],14,this.lx,FLOOR-200,430);this.bolts=this.clock+.45;this.boltX=m.x;this.noise('zap');this.tell(this.missed?'hit2':'hit')}
 miss(){const m=this.man;this.missed++;this.lamp('broken');this.puff(this.lx,FLOOR,6);this.chips(['d_crystal','d_brass','d_crystal','d_glass'],14,this.lx,FLOOR-60,430);if(!this.calm)this.shake=9;this.noise('glass');
  if(m.st==='gone')return;const early=(m.x-this.lx)*m.dir<=0;this.word(early?'early':'late',this.lx,FLOOR-230,1.2);if(early&&Math.abs(m.x-this.lx)<290&&(m.st==='walk'||m.st==='look'||m.st==='carry'))m.go('jump');this.tell(early?'early':m.dir>0?'late':'lost')}
 body(o){if(this.vase)o.push(['s','loot_vase',900,FLOOR-88,0,1,1,1]);
  this.man.draw(o,this.clock);if(this.man.st==='jump'&&this.man.dir<0)o.push(['s','loot_vase',this.man.x-62,FLOOR-52,0,1,1,1]);
  if(this.ls==='hung'||this.ls==='fall'||this.ls==='lower'){const y=this.top+this.len+this.lampY,hot=this.ls==='hung'&&this.inWay(.29)?1:0;if(this.ls!=='fall')this.rope(o,this.lx,this.top-10,this.lx,y+4,hot);o.push(['s','chandelier',this.lx,y,this.ls==='hung'?Math.sin(this.clock*1.6)*.012:0,1,1,1])}
  if(this.bolts>this.clock)for(let i=0;i<5;i++){const a=i*TAU/5+Math.floor(this.clock*24)*.7,p=[];for(let n=0;n<5;n++){const r=50+n*30,q=a+(n%2?.18:-.18);p.push([this.boltX+Math.cos(q)*r,FLOOR-160+Math.sin(q)*r])}o.push(['l',p,i%2?'#ffffff':'#9be8ff',6])}}
 over(o){if(!this.cuts&&this.ls==='hung'&&this.inWay(.29))this.hand(o,this.lx-170,this.lx+170,this.top+45)}
}

// ---------- units to pixels ----------
const paint=(c,scene,atlas,img,k)=>{const v=scene.view,[sx,sy]=scene.offset();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);const X=k,ox=(sx-v.x)*k,oy=(sy-v.y)*k;c.lineCap='round';c.lineJoin='round';
 for(const q of scene.list()){
  if(q[0]==='l'){c.setTransform(X,0,0,X,ox,oy);c.globalAlpha=1;c.strokeStyle=q[2];c.lineWidth=q[3];c.setLineDash(q[4]||[]);c.lineCap=q[4]?'butt':'round';c.beginPath();q[1].forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();continue}
  if(q[0]==='e'){c.setTransform(X,0,0,X,ox,oy);c.globalAlpha=1;c.fillStyle=q[5];c.beginPath();c.ellipse(q[1],q[2],q[3],q[4],0,0,TAU);c.fill();continue}
  let sheet,it,f,x,y,r=0,zx=1,zy=1,a=1;
  if(q[0]==='m'){sheet=q[1];it=atlas[sheet]?.[q[2]];f=it?.f[q[3]];x=q[4];y=q[5];zx=q[6]}else{sheet='props';it=atlas.props[q[1]];f=it?.f[0];[,,x,y,r,zx,zy,a]=q}
  if(!it||!img[sheet]||a<=0)continue;
  const co=Math.cos(r),si=Math.sin(r);c.setTransform(co*zx*X,si*zx*X,-si*zy*X,co*zy*X,x*X+ox,y*X+oy);c.globalAlpha=Math.min(1,a);c.drawImage(img[sheet],f[0],f[1],it.w,it.h,it.l,it.t,it.w,it.h)}
 c.globalAlpha=1};

globalThis.Drop={Sign,First,Piano,paint};
})();
