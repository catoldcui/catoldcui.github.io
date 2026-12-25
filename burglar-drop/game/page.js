// Puts the three scenes of play.js on the page: pictures, fingers, sound and the words underneath.
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,wide=matchMedia('(min-width:640px) and (min-aspect-ratio:11/10)');
const {Sign,First,Piano,paint}=Drop,atlas=DropAtlas,img={};
const load=k=>{if(k in img)return;img[k]=null;const i=new Image;i.onload=()=>{img[k]=i};i.src='img/'+k+'.webp'};
for(const k of['props','walk','hero'])load(k);

// ---------- sound: off until asked for ----------
const sound=$('.sound'),SVG=p=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>';
const ON='M4 9v6h4l5 4V5L8 9zm11.5-1.2v8.4a4.5 4.5 0 0 0 0-8.4zm0-4v2.100a6.500 6.500 0 0 1 0 12.200v2.100a8.500 8.500 0 0 0 0-16.400z',OFF='M4 9v6h4l5 4V5L8 9zm17 .4L19.600 8l-2.600 2.600L14.400 8 13 9.400l2.600 2.600-2.600 2.600 1.400 1.400 2.600-2.600 2.600 2.600 1.400-1.400-2.600-2.600z';
const LOUD={snip:.8,crash:.9,thud:.5,zap:.8,glass:.6,piano:1,fall:.35,grab:.5,flee:.5},clip={};
let ear=null,loud=false;
const face=()=>{sound.innerHTML=SVG(loud?ON:OFF);sound.setAttribute('aria-pressed',loud)};face();
sound.addEventListener('click',()=>{loud=!loud;face();
 if(!ear){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ear=new A;for(const k in LOUD)fetch('sound/'+k+'.mp3').then(r=>r.arrayBuffer()).then(b=>new Promise((y,n)=>ear.decodeAudioData(b,y,n))).then(b=>{clip[k]=b}).catch(()=>{})}
 if(loud)ear.resume()});
const noise=k=>{if(!loud||!clip[k])return;const s=ear.createBufferSource(),g=ear.createGain();s.buffer=clip[k];g.gain.value=LOUD[k];s.connect(g);g.connect(ear.destination);s.start()};

// ---------- the three knives ----------
const used=new Set,knives=$$('.knives img');
const spend=k=>{used.add(k);knives.forEach((e,i)=>e.classList.toggle('used',i>=knives.length-used.size))};

// ---------- one scene on the page ----------
const put=(name,sheets,make,words,redo)=>{
 const box=$('#s-'+name),cv=box.querySelector('canvas'),c=cv.getContext('2d'),text=$('#t-'+name+' p'),again=$('#t-'+name+' .again');
 let scene,frame=0,last=0,seen=false,down=null,pen=null;
 const said=k=>{if(k==='cut')spend(name);const w=words[k];if(w)text.textContent=w;if(k in redo)again.hidden=!redo[k]};
 const build=()=>{scene=make({calm,noise,tell:said});size()};
 const size=()=>{const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,window.devicePixelRatio||1);if(!w)return;cv.width=Math.round(w*d);cv.height=Math.round(h*d);draw()};
 const draw=()=>paint(c,scene,atlas,img,cv.width/scene.view.w);
 const tick=now=>{frame=0;if(!seen||document.hidden)return;if(sheets.concat('props','walk').every(k=>img[k]))scene.advance(last?Math.min(.05,(now-last)/1000):0);last=now;draw();frame=requestAnimationFrame(tick)};
 const wake=()=>{if(seen&&!frame&&!document.hidden){last=0;frame=requestAnimationFrame(tick)}};
 const at=e=>{const r=cv.getBoundingClientRect(),v=scene.view;return[v.x+(e.clientX-r.left)/r.width*v.w,v.y+(e.clientY-r.top)/r.height*v.h]};
 cv.addEventListener('pointerdown',e=>{if(e.button)return;down=e.pointerId;scene.lift();pen=at(e);try{cv.setPointerCapture(e.pointerId)}catch{}});
 cv.addEventListener('pointermove',e=>{if(e.pointerId!==down)return;const p=at(e);scene.swipe(...pen,...p);pen=p});
 for(const k of['pointerup','pointercancel'])cv.addEventListener(k,e=>{if(e.pointerId===down){down=null;scene.lift()}});
 box.querySelector('.cut').addEventListener('click',()=>scene.cutAll());
 again.addEventListener('click',()=>{again.hidden=true;text.textContent=words.start;name==='sign'?scene.rehang():name==='piano'?scene.again():scene.enter()});
 build();words.start=text.textContent;
 new ResizeObserver(size).observe(cv);
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;wake()},{threshold:.15}).observe(box);
 new IntersectionObserver(([e],o)=>{if(e.isIntersecting){sheets.forEach(load);o.disconnect()}},{rootMargin:'900px'}).observe(box);
 document.addEventListener('visibilitychange',wake);
 return{build:()=>{again.hidden=true;text.textContent=words.start;build()}}};

const sign=put('sign',['hero'],o=>{const w=wide.matches;return new Sign(w?{x:-140,y:156,w:1440,h:1706}:{x:-140,y:-444,w:1440,h:2306},{...o,attach:w?740:140,from:200})},
 {cut:'Look out!',hit:'One cut. Done!',hit2:'Two cuts, one sore head.'},{hit:true,hit2:true,hang:false});
wide.addEventListener?.('change',sign.build);
put('first',['zap'],o=>new First({x:-60,y:1218,w:1280,h:640},o),
 {early:'Too early. Here comes another chandelier.',late:'Too late. Get him on his way out!',lost:'He got the vase. He’ll be back for more.',hit:'One cut. Three stars!',hit2:'Got him! Now do it in one cut.'},{hit:true,hit2:true});
put('piano',['piano'],o=>new Piano({x:130,y:860,w:900,h:1000},{...o,attach:960,from:150,lo:400,hi:760}),
 {cut:'Oh no.',hit:'You did the piano.',grin:'So that’s how he got the smile on the icon.'},{grin:true});
})();
