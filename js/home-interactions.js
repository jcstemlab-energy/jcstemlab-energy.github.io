(() => {
 const reel=document.querySelector('.reel'), track=reel.querySelector('.track'), note=document.querySelector('.note');
 const captions=[
 ['City University of Hong Kong','香港城市大学','香港城市大學'],
 ['Run Run Shaw Creative Media Centre','邵逸夫创意媒体中心','邵逸夫創意媒體中心'],
 ['Yeung Kin Man Academic Building','杨建文学术楼','楊建文學術樓']];
 const photos=[...track.children],wash=reel.querySelector('.wash');
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const soft=photos.map(el=>{const img=el.firstElementChild.cloneNode();wash.append(img);return img});
 const stops=Array.from(reel.querySelectorAll('.stop'));
 stops.forEach((button,i)=>button.onclick=()=>{if(i!==current) change(i-current)});
 let current=0,start=null,fx=[];
 function change(delta=0){
   const lang=['en','zh-Hans','zh-Hant'].indexOf(document.documentElement.lang);
   const old=current;
   current=(current+delta+photos.length)%photos.length;
   const dir=Math.sign(delta),ease='cubic-bezier(.28,.72,.24,1)';
   fx.forEach(f=>f.cancel());fx=[];
   photos.forEach((el,i)=>{
     stops[i].setAttribute('aria-current',String(i===current));
     stops[i].setAttribute('aria-label',(i+1)+' / '+photos.length+' · '+(captions[i][lang]||captions[i][0]));
     el.setAttribute('aria-hidden',i!==current);soft[i].style.opacity=i===current?1:0;
     el.classList.toggle('outgoing',i===old&&i!==current&& !still.matches);
     el.style.zIndex=i===current?2:0;
   });
   if(dir&&!still.matches){
     const from=photos[old],to=photos[current];
     from.style.zIndex=1;
     fx.push(from.animate([{transform:'translateX(0)'},{transform:'translateX('+(-dir*100)+'%)'}],{duration:800,easing:ease}));
     fx.push(to.animate([{transform:'translateX('+(dir*100)+'%)'},{transform:'translateX(0)'}],{duration:800,easing:ease}));
     fx.push(to.firstElementChild.animate([{transform:'scale(1.065)'},{transform:'scale(1)'}],{duration:1110,easing:'ease-out'}));
   }
   reel.querySelector('.view-name').textContent=captions[current][lang]||captions[current][0];
   reel.querySelector('.prev').setAttribute('aria-label',['Previous photo','上一张','上一張'][lang]||'Previous photo');
   reel.querySelector('.next').setAttribute('aria-label',['Next photo','下一张','下一張'][lang]||'Next photo');
   reel.setAttribute('aria-label',['CityUHK campus photographs','城大校园照片','城大校園照片'][lang]||'CityUHK');
 }
 change();
 let lastLang=document.documentElement.lang;
 new MutationObserver(()=>{
   if(lastLang!==document.documentElement.lang){
     lastLang=document.documentElement.lang;change();
   }
 }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 reel.querySelector('.prev').onclick=()=>change(-1);
 reel.querySelector('.next').onclick=()=>change(1);
 reel.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();change(e.key==='ArrowLeft'?-1:1);if(e.target.matches('.stop'))stops[current].focus({preventScroll:true})}};
 reel.onpointerdown=e=>{
   if(e.target.closest('button')||!e.isPrimary||e.button!==0)return;
   start=e.clientX;reel.setPointerCapture(e.pointerId);reel.classList.add('dragging');
 };
 reel.onpointermove=e=>{if(start!==null&&e.isPrimary){
   const dx=e.clientX-start;
   photos[current].firstElementChild.style.transform='scale(1.055) translateX('+Math.max(-2.5,Math.min(2.5,dx/22))+'%)';
 }};
 function finish(e){
   if(start===null||!e.isPrimary)return;
   const dx=e.clientX-start;start=null;reel.classList.remove('dragging');
   photos[current].firstElementChild.style.transform='';
   change(e.type==='pointerup'&&Math.abs(dx)>35? (dx<0?1:-1):0);
 }
 reel.onpointerup=reel.onpointercancel=reel.onlostpointercapture=finish;
 const control=note.querySelector('.expand'),essay=note.querySelector('#more-copy');
 let unfold;
 control.onclick=()=>{
   const open=essay.hidden;
   const h=note.getBoundingClientRect().height;
   unfold?.cancel();
   note.classList.toggle('reading',open);
   essay.hidden=!open;
   control.children[0].hidden=open;control.children[1].hidden=!open;
   control.setAttribute('aria-expanded',String(open));
   const end=note.offsetHeight;
   if(!still.matches){
     const duration=open?690:430, easing='cubic-bezier(.22,.65,.25,1)';
     unfold=note.animate([{height:h+'px'},{height:end+'px'}],{duration,easing});
     if(open) {
       essay.animate([{opacity:0,transform:'translateY(-10px)'},{opacity:1,transform:'none'}],{duration:440,delay:120,easing,fill:'backwards'});
       note.animate([{clipPath:'inset(-4px -4px -4px '+(innerWidth>740?'42%':'0')+')'},{clipPath:'inset(-4px -4px -4px 0)'}],{duration:360,easing});
     }
   }
   if(!open||note.getBoundingClientRect().top+end>innerHeight*.92) note.scrollIntoView({block:'start',behavior:still.matches?'instant':'smooth'});
 };
 note.addEventListener('click',e=>{
   if(!note.classList.contains('reading')&&!e.target.closest('a,button')&&!getSelection().toString())control.click();
 });
 const hero=document.querySelector('.hero'), plot=hero.querySelector('.plot');
 plot.onpointermove=e=>{
   if(e.pointerType!=='mouse')return;
   const r=plot.getBoundingClientRect();hero.demoTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
 };
 plot.onpointerleave=()=>{delete hero.demoTime};
})();


document.querySelectorAll('.sg').forEach(sg=>{
const toggle=sg.querySelector('button'), card=sg.querySelector('a');
let pointer=false,focus=false,locked=null;
const render=()=>{
 const visible=locked??(pointer||focus);
 sg.classList.toggle('shown',visible);
 toggle.setAttribute('aria-pressed',String(visible));
};
card.onpointerenter=e=>{if(e.pointerType==='mouse'){pointer=true;render()}};
sg.onpointerleave=e=>{if(e.pointerType==='mouse'){pointer=false;locked=null;render()}};
card.onfocus=()=>{focus=card.matches(':focus-visible');render()};
card.onblur=()=>{focus=false;render()};
toggle.onclick=()=>{locked=!sg.classList.contains('shown');render()};
sg.onkeydown=e=>{if(e.key==='Escape'){locked=false;render()}};

render();
});

(()=>{
 const atlas=document.querySelector('main');
 new ResizeObserver(()=>atlas.style.setProperty('--atlas-height',document.getElementById('research').getBoundingClientRect().bottom-atlas.getBoundingClientRect().top+'px')).observe(atlas);
 const marker=document.querySelector('.topmark');
 const mark=()=>marker.classList.toggle('visible',window.scrollY>550);
 window.addEventListener('scroll',mark,{passive:true});mark();
})();

document.querySelector('.wind-index').addEventListener('roster-ready', () => {
const el=document.getElementById('team'),wind=el.querySelector('.wind-index'),sections=[...wind.querySelectorAll('.wind-row')];
const svg=wind.querySelector('.silk'),g=svg.querySelector('g'),trace=svg.querySelector('.trail'),line=svg.querySelector('.current');
for(let i=-11;i<=11;i++)if(i!==0){
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');
 path.setAttribute('stroke','#17285f');path.setAttribute('opacity',.23-Math.abs(i)*.012);path.setAttribute('stroke-width','.75');
 path.dataset.n=i;g.append(path);
}
trace.setAttribute('pathLength','1');
let hovered=-1,frame,positions=[];
function highlight(){
 const active=hovered===-1?sections.findIndex(s=>s.open):hovered;
 trace.style.opacity=active<0?0:1;
 if(active>=0)trace.style.strokeDashoffset=String(.068-(positions[active]??(active+.5)/sections.length));
}
function render(){

 const r=wind.getBoundingClientRect();
 if(!r.width)return;
 const pts=sections.map(row=>{
  const p=row.querySelector('.pin').getBoundingClientRect();
  return [p.left+p.width/2-r.left,p.top+p.height/2-r.top];
 });
 const h=r.height;
 positions=pts.map(p=>p[1]/h);
 pts.unshift([pts[0][0]+(pts[0][0]-(pts[1] ?? pts[0])[0])*.65,-3]);
 pts.push([pts.at(-1)[0]+2,h+3]);
 const path=n=>{
 const p=pts.map(([x,y],i)=>{
   const w=r.width<355?.6:1;
   return [x+n*w*(1.82+Math.sin(y/h*7.5+.2)*1.52)+.12*n*n*w*Math.sin(y/h*8.2),y]
 });
 let d='M'+p[0].join(' ');
 for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i],above=p[Math.max(i-2,0)],below=p[Math.min(i+1,p.length-1)],dy=(b[1]-a[1])/3;
   d+=' C'+[a[0]+dy*(b[0]-above[0])/(b[1]-above[1]),a[1]+dy,b[0]-dy*(below[0]-a[0])/(below[1]-a[1]),b[1]-dy,...b].join(' ');
 }
 return d;
 };
 line.setAttribute('d',path(0));trace.setAttribute('d',path(0));
 for(const p of g.children)p.setAttribute('d',path(+p.dataset.n));
 highlight();
}
function redraw(){cancelAnimationFrame(frame);frame=requestAnimationFrame(render)}
new ResizeObserver(redraw).observe(wind);

new MutationObserver(redraw).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
document.fonts.ready.then(redraw);

// The backdrop shares the portrait's source; only the upper-left skyline is visible.
const portrait = el.querySelector('.director-portrait .print img');
if (portrait) {
 const plate = portrait.cloneNode(false);
 plate.alt='';
 el.querySelector('.imprint').append(plate);
}
sections.forEach((row,i)=>{
 const label = row.querySelector('summary');
 label.onpointerenter=e=>{ if(e.pointerType==='mouse'){hovered=i;highlight()} };
 label.onpointerleave=()=>{hovered=-1;highlight()};
 label.onfocus=()=>{hovered=i;highlight()};
 label.onblur=()=>{hovered=-1;highlight()};
 row.addEventListener('toggle',()=>{
   if(row.open) {
     sections.forEach(s=>{if(row!==s)s.open=false});
     if(row.getBoundingClientRect().top<90)row.scrollIntoView({block:'start'});
   }
   hovered=-1;
   redraw();
 });
});
function locate(){
 const member=document.getElementById(location.hash.slice(1));
 const row=member?.closest('.wind-row');
 if(row){
   row.open=true;
   member.scrollIntoView({block:'center',behavior:'instant'});
 }
}
addEventListener('hashchange',locate);
locate();
redraw();

}, {once:true});
