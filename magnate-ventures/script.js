/* =========================================================
   MAGNATE VENTURES — shared behaviour
   ========================================================= */

/* ---- nav state ---- */
const nav = document.querySelector('header.nav');
const onScroll = () => nav && nav.classList.toggle('solid', window.scrollY > 30);
window.addEventListener('scroll', onScroll, { passive:true }); onScroll();

/* ---- mobile drawer ---- */
const burger = document.getElementById('burger');
const drawer = document.getElementById('drawer');
if (burger && drawer){
  burger.addEventListener('click', ()=> drawer.classList.toggle('open'));
  drawer.querySelectorAll('a').forEach(a=> a.addEventListener('click', ()=> drawer.classList.remove('open')));
}

/* ---- scroll reveal ---- */
const io = new IntersectionObserver((es)=>{
  es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
},{ threshold:.12, rootMargin:'0px 0px -8% 0px' });
document.querySelectorAll('.rv').forEach(el=> io.observe(el));

/* ---- duplicate marquee for seamless loop ---- */
document.querySelectorAll('.marquee-row').forEach(r=>{ r.innerHTML += r.innerHTML; });

/* ---- hero particle / market field ---- */
(function(){
  const c = document.getElementById('field');
  if(!c) return;
  const ctx = c.getContext('2d');
  let w,h,dpr,pts,raf;
  const GOLD='rgba(225,29,42,';
  function size(){
    dpr=Math.min(window.devicePixelRatio||1,2);
    w=c.width=c.offsetWidth*dpr; h=c.height=c.offsetHeight*dpr;
  }
  function build(){
    const n=Math.floor((c.offsetWidth*c.offsetHeight)/16000);
    pts=Array.from({length:Math.max(34,Math.min(n,90))},()=>({
      x:Math.random()*w, y:Math.random()*h,
      vx:(Math.random()-.5)*.16*dpr, vy:(Math.random()-.5)*.16*dpr,
      r:(Math.random()*1.6+.5)*dpr
    }));
  }
  function draw(){
    ctx.clearRect(0,0,w,h);
    for(let i=0;i<pts.length;i++){
      const p=pts[i];
      p.x+=p.vx; p.y+=p.vy;
      if(p.x<0||p.x>w)p.vx*=-1;
      if(p.y<0||p.y>h)p.vy*=-1;
      for(let j=i+1;j<pts.length;j++){
        const q=pts[j], dx=p.x-q.x, dy=p.y-q.y, d=Math.hypot(dx,dy);
        if(d<150*dpr){
          ctx.strokeStyle=GOLD+(.12*(1-d/(150*dpr)))+')';
          ctx.lineWidth=.6*dpr;
          ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
        }
      }
      ctx.fillStyle=GOLD+'.55)';
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
    }
    raf=requestAnimationFrame(draw);
  }
  function init(){ cancelAnimationFrame(raf); size(); build(); draw(); }
  window.addEventListener('resize',()=>{clearTimeout(window._rt);window._rt=setTimeout(init,180)});
  init();
})();

/* ---- form (demo handler) ---- */
document.querySelectorAll('form[data-demo]').forEach(f=>{
  f.addEventListener('submit',e=>{
    e.preventDefault();
    const btn=f.querySelector('[type=submit]');
    if(btn){ const t=btn.textContent; btn.textContent='Sent — we\u2019ll be in touch'; btn.disabled=true;
      setTimeout(()=>{btn.textContent=t;btn.disabled=false;f.reset();},3200); }
  });
});

/* =========================================================
   MAGNATE AI — assistant
   Calls /api/chat (Vercel serverless, Claude). Falls back to
   a curated local response if the endpoint is not deployed.
   ========================================================= */
(function(){
  const log   = document.getElementById('chatLog');
  const input = document.getElementById('chatInput');
  const send  = document.getElementById('chatSend');
  if(!log||!input||!send) return;

  const history=[];

  function bubble(role,text){
    const m=document.createElement('div');
    m.className='msg '+(role==='user'?'u':'a');
    if(role==='assistant'){
      m.innerHTML='<span class="lbl">Magnate AI</span><div class="bub"></div>';
      m.querySelector('.bub').textContent=text;
    } else {
      m.innerHTML='<div class="bub"></div>';
      m.querySelector('.bub').textContent=text;
    }
    log.appendChild(m); log.scrollTop=log.scrollHeight;
    return m;
  }
  function typing(){
    const m=document.createElement('div');
    m.className='msg a'; m.dataset.t='1';
    m.innerHTML='<span class="lbl">Magnate AI</span><div class="bub"><div class="typing"><i></i><i></i><i></i></div></div>';
    log.appendChild(m); log.scrollTop=log.scrollHeight; return m;
  }

  const FALLBACK = q=>{
    const s=q.toLowerCase();
    if(s.includes('price')||s.includes('cost')||s.includes('member'))
      return "Two ways in. Core Access is $49.99/mo \u2014 the Command Center dashboard, AI prompt frameworks, weekly market pulse, and community Q&A. Inner Circle is $79.99/mo \u2014 everything in Core plus the personalized Magnate AI assistant, weekly live Zoom breakdowns, private Twitter, IG close friends, early drops, and elite price targets. Most people start at Core and move up once they\u2019re active.";
    if(s.includes('beginner')||s.includes('start')||s.includes('new'))
      return "Start at Core. You don\u2019t need capital or experience \u2014 the Command Center gives you structure, the weekly pulse keeps you sharp, and the community means you\u2019re never guessing alone. The whole point of the ecosystem is to skip the years of bumping your head.";
    if(s.includes('nathan')||s.includes('who'))
      return "Nathan Meriwether \u2014 the magnate behind Magnate Ventures. Former competitive athlete who turned that discipline into a data-driven approach to investing across tech, sports, and nightlife. He also runs Get Better Academy for young entrepreneurs.";
    if(s.includes('sport')||s.includes('tech')||s.includes('nightlife')||s.includes('sector')||s.includes('invest'))
      return "The thesis is three culture-defining sectors: technology (disruptive AI and software), sports (next-generation ventures and athlete economies), and nightlife (lifestyle and experience brands). Each pick is selected for long-term value and where culture is actually moving.";
    if(s.includes('workshop')||s.includes('mentor')||s.includes('world'))
      return "Magnate World is the hands-on side \u2014 booked workshops with direct mentorship, tailored strategies, and actionable breakdowns. Clarity, structure, results. Head to Magnate World to request a session.";
    return "Inside the Magnate Ecosystem we focus on three things: a clear system to operate from, real education every week, and a room of like-minded people building the same way. Ask me about membership, the sectors we target, or how to start \u2014 or tell me where you are and I\u2019ll point you to the right entry.";
  };

  async function ask(q){
    bubble('user',q);
    input.value=''; send.disabled=true;
    const t=typing();
    history.push({role:'user',content:q});
    try{
      const r=await fetch('/api/chat',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({messages:history})
      });
      if(!r.ok) throw new Error('no endpoint');
      const d=await r.json();
      const txt=(d.reply||d.text||'').trim();
      t.remove();
      if(!txt) throw new Error('empty');
      bubble('assistant',txt);
      history.push({role:'assistant',content:txt});
    }catch(_){
      t.remove();
      const fb=FALLBACK(q);
      bubble('assistant',fb);
      history.push({role:'assistant',content:fb});
    }finally{ send.disabled=false; input.focus(); }
  }

  send.addEventListener('click',()=>{ const v=input.value.trim(); if(v) ask(v); });
  input.addEventListener('keydown',e=>{ if(e.key==='Enter'){ const v=input.value.trim(); if(v) ask(v); }});
  document.querySelectorAll('.chips button').forEach(b=>{
    b.addEventListener('click',()=> ask(b.dataset.q||b.textContent));
  });
})();
