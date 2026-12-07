/** Design "Halden": white page with a bowl-shaped glow that floods the screen, letter-reveal statement, dark split with a landmark photo. */
import { type Ctx, esc, img, ui, headline, PLANS, dailyTokensText, startFreeText, faqList, doc, footer, flagAccent, mix } from "../shared";

export function halden(ctx: Ctx) {
  const { d } = ctx;
  const f = flagAccent(d);
  const core = mix(f.a, "#ffffff", 0.45), rim = mix(f.b, "#ffffff", 0.78), ink = mix(f.a, "#0b1d3a", 0.78), accent = mix(f.a, "#000000", 0.1);
  const btn = (label: string, href: string, lg = false) => `<a class="btn${lg ? " lg" : ""}" href="${esc(href)}"><span class="lbl">${esc(label)}</span><span class="dot"><svg viewBox="0 0 12 12"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></span></a>`;
  const cells = [...d.highlights.slice(0, 4), ...d.uses.slice(0, 4).map((u) => u.t)].slice(0, 8);
  const css = `:root{--ink:${ink};--ink2:${mix(ink, "#ffffff", 0.15)};--accent:${accent};--dot:${mix(f.b, "#2fe0d0", 0.5)};--panel:${mix(ink, "#000000", 0.1)};--gut:clamp(20px,5.7vw,82px);--ease:cubic-bezier(.22,.7,.2,1);--f:"Inter Tight",${ctx.script}}
*{box-sizing:border-box;margin:0;padding:0}html,body{background:#fff}body{overflow-x:hidden;font-family:var(--f);color:var(--ink);-webkit-font-smoothing:antialiased}a{color:inherit;text-decoration:none}
.atmo{position:fixed;inset:0;z-index:0;pointer-events:none;background:#fff}#bg{position:absolute;inset:0;width:100%;height:100%;display:block}main{position:relative;z-index:1}
.nav{position:fixed;z-index:50;top:20px;left:var(--gut);right:var(--gut);height:60px;border-radius:999px;background:#fff;display:flex;align-items:center;padding:0 10px 0 22px;box-shadow:0 1px 0 rgba(11,29,58,.04),0 10px 30px -18px rgba(11,29,58,.25);opacity:0;transform:translateY(-8px);animation:navin .9s var(--ease) .15s forwards}
@keyframes navin{to{opacity:1;transform:none}}.brand{display:flex;align-items:center;gap:9px;font-size:17px;font-weight:500;letter-spacing:-.02em}.brand svg{width:22px;height:22px}
.links{position:absolute;left:50%;transform:translateX(-50%);display:flex;gap:31px;font-size:14px;font-weight:500;opacity:.92}.links a:hover{opacity:.55}
.right{margin-inline-start:auto;display:flex;align-items:center}.login{font-size:14px;font-weight:500;padding:0 14px}
.navcta{width:42px;height:42px;overflow:hidden;border-radius:999px;margin-inline-start:-42px;transform:scale(0);transition:transform .35s var(--ease),width .65s var(--ease) .22s,margin .35s var(--ease)}.navcta .btn{width:max-content;min-width:142px}.navcta .lbl{opacity:0;transition:opacity .4s .45s}
.nav.on .navcta{width:auto;margin-inline-start:16px;transform:scale(1)}.nav.on .navcta .lbl{opacity:1}
.btn{position:relative;display:inline-flex;align-items:center;height:42px;padding-inline:18px 46px;border-radius:999px;background:var(--ink);color:#fff;font-size:13.5px;font-weight:500;letter-spacing:-.01em;white-space:nowrap}
.dot{position:absolute;inset-inline-end:16px;top:50%;width:10px;height:10px;margin-top:-5px;border-radius:50%;background:var(--dot);box-shadow:0 0 10px var(--dot);display:grid;place-items:center;transition:all .45s var(--ease)}
.dot svg{width:12px;height:12px;fill:none;stroke:var(--ink);stroke-width:1.6;stroke-linecap:round;opacity:0;transform:translateX(-4px);transition:all .3s .05s}[dir=rtl] .dot svg{transform:scaleX(-1) translateX(-4px)}
.btn:hover .dot{width:32px;height:32px;margin-top:-16px;inset-inline-end:5px;box-shadow:none}.btn:hover .dot svg{opacity:1;transform:none}[dir=rtl] .btn:hover .dot svg{transform:scaleX(-1)}
.btn.lg{height:62px;padding-inline:28px 62px;font-size:17px}.btn.lg .dot{width:14px;height:14px;margin-top:-7px;inset-inline-end:24px}.btn.lg:hover .dot{width:48px;height:48px;margin-top:-24px;inset-inline-end:7px}
.hero{position:relative;height:100vh;min-height:640px}.hero>*{position:absolute;inset-inline-start:var(--gut)}
.eyb{top:15vh;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
h1{top:21.5vh;font-weight:400;font-size:clamp(34px,4.65vw,70px);line-height:1.06;letter-spacing:-.035em;max-width:min(1100px,88vw)}h1 em{font-style:normal;color:var(--accent)}
.trust{top:58vh;font-size:clamp(15px,1.28vw,19px);color:var(--ink2);max-width:40ch;letter-spacing:-.015em}.hero .btn.lg{bottom:7.5vh}
.cells{position:absolute;inset-inline-start:auto;inset-inline-end:0;width:50%;top:55vh;bottom:0;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr}
.cell{display:grid;place-items:center;text-align:center;padding:10px;font-size:13px;font-weight:600;letter-spacing:.02em;color:${mix(ink, "#ffffff", 0.25)};border-inline-start:1px solid rgba(11,29,58,.07)}.cell:nth-child(n+5){border-top:1px solid rgba(11,29,58,.06)}
.fu{opacity:0;transform:translateY(14px)}body.ready .fu{animation:fu .9s var(--ease) forwards;animation-delay:var(--d)}@keyframes fu{to{opacity:1;transform:none}}
.sx{display:inline-block;white-space:pre}.lr .sx{opacity:0;filter:blur(8px);transition:opacity .5s,filter .5s,color .6s}.lr .sx.s1{opacity:.6;filter:blur(3px);color:#fff}.lr .sx.s2{opacity:1;filter:none;color:var(--accent)}.lr .sx.s3{opacity:1;filter:none;color:var(--ink)}
.statement{height:260vh;position:relative}.pin{position:sticky;top:0;height:100vh;display:grid;place-items:center;padding:0 var(--gut)}#stmt{font-size:clamp(28px,4vw,60px);line-height:1.12;letter-spacing:-.03em;text-align:center;max-width:22ch}
.split{position:relative;display:grid;grid-template-columns:58.3% 41.7%;min-height:100vh;background:var(--panel);color:#fff}
.split .l{padding:16vh var(--gut) 10vh;position:relative;background-image:linear-gradient(90deg,rgba(255,255,255,.12) 1px,transparent 1px);background-size:25% 100%}
.split h2{font-weight:400;font-size:clamp(30px,3.4vw,54px);line-height:1.08;letter-spacing:-.03em;max-width:16ch}.split h2 .sx{color:${mix(ink, "#ffffff", 0.35)};transition:color .5s}.split h2 .sx.on{color:#fff}
.uses{margin-top:9vh;display:grid;grid-template-columns:1fr 1fr;border-top:1px solid rgba(255,255,255,.12)}.use{padding:26px 22px 26px 0;border-bottom:1px solid rgba(255,255,255,.12)}[dir=rtl] .use{padding:26px 0 26px 22px}
.use b{display:block;font-weight:500;font-size:17px;margin-bottom:8px}.use p{font-size:14px;line-height:1.55;color:rgba(255,255,255,.66)}
.split .r{position:relative;overflow:hidden}.split .r img{position:sticky;top:0;width:100%;height:100vh;object-fit:cover;transform:scale(1.25);transition:transform 1.6s var(--ease)}.split.in .r img{transform:scale(1)}
.cap{position:absolute;bottom:22px;inset-inline-start:22px;background:rgba(0,0,0,.45);backdrop-filter:blur(8px);padding:8px 14px;border-radius:999px;font-size:12px}
.band{position:relative;background:#fff;padding:16vh var(--gut)}.band h2{font-weight:400;font-size:clamp(30px,3.6vw,56px);letter-spacing:-.035em;line-height:1.06;max-width:20ch}
.kick{font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);margin-bottom:18px}
.chap{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin-top:8vh;border-top:1px solid rgba(11,29,58,.1)}.chap>div{padding:28px 24px 0 0;border-inline-end:1px solid rgba(11,29,58,.08)}[dir=rtl] .chap>div{padding:28px 0 0 24px}
.chap small{color:var(--accent);font-weight:600;font-size:12px;letter-spacing:.06em;text-transform:uppercase}.chap b{display:block;font-weight:500;font-size:19px;margin:10px 0}.chap p{font-size:15px;line-height:1.6;color:var(--ink2)}
.plans{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:7vh}.plan{border-radius:28px;padding:30px;background:linear-gradient(180deg,${rim},#fff 70%);box-shadow:0 30px 60px -40px rgba(11,29,58,.35);display:flex;flex-direction:column;gap:14px}
.plan.pop{background:linear-gradient(180deg,${core},#fff 75%)}.plan h3{font-weight:500;font-size:22px;display:flex;justify-content:space-between;align-items:center}.tag{font-size:11px;background:var(--ink);color:#fff;border-radius:999px;padding:4px 10px}
.price{font-size:56px;letter-spacing:-.04em}.price span{font-size:15px;color:var(--ink2)}.plan p{color:var(--ink2);font-size:14px;flex:1}.plan .btn{align-self:flex-start}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin-top:6vh}.steps div{border-top:2px solid var(--ink);padding-top:18px}.steps b{font-size:19px;font-weight:500}.steps p{margin-top:8px;color:var(--ink2);line-height:1.6}
.faq{margin-top:6vh;max-width:900px}.faq details{border-bottom:1px solid rgba(11,29,58,.12);padding:22px 0}.faq summary{cursor:pointer;font-size:19px;font-weight:500;list-style:none;display:flex;justify-content:space-between;gap:20px}.faq summary::after{content:"+";color:var(--accent)}.faq details[open] summary::after{content:"–"}.faq p{margin-top:12px;color:var(--ink2);line-height:1.65;max-width:70ch}
.end{background:var(--panel);color:#fff;text-align:center;padding:18vh var(--gut)}.end h2{margin:0 auto 20px;max-width:18ch}.end p{color:rgba(255,255,255,.7);max-width:56ch;margin:0 auto 34px;line-height:1.6}.end .btn{background:#fff;color:var(--ink)}
.ft{background:var(--panel);color:rgba(255,255,255,.82);padding:40px var(--gut) 30px;border-top:1px solid rgba(255,255,255,.1)}.ft-top{display:flex;flex-wrap:wrap;justify-content:space-between;gap:20px;margin-bottom:28px}.ft-brand{font-weight:600;font-size:20px;color:#fff}.ft-top nav{display:flex;flex-wrap:wrap;gap:20px;font-size:14px}
.ft-links h4{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.5);margin:22px 0 12px;font-weight:600}.ft-links div{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px}.ft-links a:hover{color:#fff}.ft-links a[aria-current]{color:var(--dot)}.ft-c{margin-top:30px;font-size:12px;color:rgba(255,255,255,.45)}
.rv{opacity:0;transform:translateY(24px);transition:opacity 1s var(--ease),transform 1s var(--ease)}.rv.in{opacity:1;transform:none}
@media(max-width:820px){.links{display:none}.login{display:none}.hero{height:auto;min-height:100vh;padding:120px var(--gut) 40px;display:flex;flex-direction:column;gap:26px}.hero>*{position:static}h1{white-space:normal}.cells{position:static;width:100%;grid-template-columns:1fr 1fr;grid-template-rows:auto}.cell{padding:18px 8px;border-top:1px solid rgba(11,29,58,.06)}
.split{grid-template-columns:1fr}.split .r{height:70vh;order:-1}.split .r img{height:70vh}.uses,.chap,.plans,.steps{grid-template-columns:1fr}.chap>div{border:0}}`;
  const body = `<div class="atmo"><canvas id="bg" width="96" height="60"></canvas></div>
<header class="nav" id="nav"><a class="brand" href="#top"><svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="11" fill="${accent}"/><path d="M5 10.2c2.3-1.6 4.7-1.6 7 0s4.7 1.6 7 0M5 14.2c2.3-1.6 4.7-1.6 7 0s4.7 1.6 7 0" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>Ceyo</a>
<nav class="links"><a href="#uses">${esc(ui(d, "features", "Features"))}</a><a href="#story">${esc(ui(d, "chaptersTitle", "Story"))}</a><a href="#pricing">${esc(ui(d, "pricing", "Pricing"))}</a><a href="#faq">${esc(ui(d, "faq", "FAQ"))}</a></nav>
<div class="right"><a class="login" href="${esc(ctx.signup())}">${esc(ui(d, "signin", "Sign in"))}</a><div class="navcta">${btn(startFreeText(d.lang), ctx.signup())}</div></div></header>
<main id="top"><section class="hero" id="hero"><p class="eyb fu" style="--d:.2s">${esc(d.eyebrow)}</p><h1 id="h1">${headline(d)}</h1><p class="trust fu" style="--d:1.15s">${esc(d.sub)}</p>${btn(startFreeText(d.lang), ctx.signup(), true).replace('class="btn lg"', 'class="btn lg fu" style="--d:1.3s"')}
<div class="cells">${cells.map((c, i) => `<div class="cell fu" style="--d:${(1.25 + i * 0.07).toFixed(2)}s">${esc(c)}</div>`).join("")}</div></section>
<section class="statement" id="statement"><div class="pin"><p id="stmt" class="lr">${esc(d.manifesto)}</p></div></section>
<section class="split" id="uses"><div class="l"><p class="kick">${esc(ui(d, "usesTitle", "Use cases"))}</p><h2 id="dh">${esc(d.audience)}</h2><div class="uses">${d.uses.map((u) => `<div class="use rv"><b>${esc(u.t)}</b><p>${esc(u.d)}</p></div>`).join("")}</div></div><div class="r"><img src="${esc(img(d, 0).src)}" alt="${esc(img(d, 0).alt)}" loading="lazy"><span class="cap">${esc(img(d, 0).alt)}</span></div></section>
<section class="band" id="story"><p class="kick">${esc(ui(d, "chaptersTitle", "A day with Ceyo"))}</p><h2 class="rv">${esc(d.city)} · ${esc(d.name)}</h2><div class="chap">${d.chapters.map((c) => `<div class="rv"><small>${esc(c.k)}</small><b>${esc(c.t)}</b><p>${esc(c.d)}</p></div>`).join("")}</div></section>
<section class="band" id="pricing" style="background:linear-gradient(180deg,#fff,${mix(rim, "#ffffff", 0.5)})"><p class="kick">${esc(ui(d, "pricing", "Pricing"))}</p><h2 class="rv">${esc(ui(d, "pricingTitle", "Plans"))}</h2><p class="rv" style="margin-top:16px;color:var(--ink2);max-width:60ch;line-height:1.6">${esc(ui(d, "pricingBody", ""))}</p>
<div class="plans">${PLANS.map((p) => `<article class="plan rv${p.popular ? " pop" : ""}"><h3>${p.name}${p.popular ? `<span class="tag">${esc(ui(d, "popular", "Most popular"))}</span>` : ""}</h3><div class="price">$${p.price}<span>${esc(ui(d, "perMonth", "/month"))}</span></div><p>${esc(dailyTokensText(d.lang, p.daily))}</p>${btn(startFreeText(d.lang), ctx.signup(p.tier))}</article>`).join("")}</div>
<p class="kick" style="margin-top:12vh">${esc(ui(d, "stepsTitle", "How to start"))}</p><div class="steps">${d.steps.map((s, i) => `<div class="rv"><b>${i + 1}. ${esc(s.t)}</b><p>${esc(s.d)}</p></div>`).join("")}</div></section>
<section class="band" id="faq"><p class="kick">${esc(ui(d, "faq", "FAQ"))}</p><h2 class="rv">${esc(ui(d, "faqTitle", "Questions"))}</h2>${faqList(d)}</section>
<section class="end"><h2 class="rv" style="font-weight:400;font-size:clamp(30px,3.6vw,56px);letter-spacing:-.035em;line-height:1.06">${esc(ui(d, "ctaTitle", d.h1))}</h2><p class="rv">${esc(ui(d, "ctaBody", d.sub))}</p>${btn(startFreeText(d.lang), ctx.signup(), true)}</section>
${footer(ctx)}</main>`;
  const js = `(function(){var C=${JSON.stringify({ core, rim })};function rgb(h){var n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]}var A=[255,255,255],R=rgb(C.rim),K=rgb(C.core);
var cv=document.getElementById('bg'),cx=cv.getContext('2d'),W=96,H=60,im=cx.createImageData(W,H);var keys=[[0,.30,.34,.22],[.03,.45,.38,.26],[.08,.65,.38,.22],[.18,.8,.38,.22],[.4,.95,.38,.19],[.66,1.05,.46,.16],[.87,1.05,.66,.13],[1.15,1.1,.9,.1],[1.43,1.3,1.6,.1],[1.8,2.4,3,.1]];
function at(q){if(q<=0)return keys[0].slice(1);for(var i=1;i<keys.length;i++){if(q<keys[i][0]){var a=keys[i-1],b=keys[i],t=(q-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t]}}return keys[keys.length-1].slice(1)}
function ss(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}var cur=[-.3,.3,.1],t0=performance.now(),statEnd=0;
var st=document.getElementById('statement');function stmtTop(){return st.offsetTop}
function draw(t){var q=scrollY/innerHeight,tg=at(q),el=(t-t0)/1000;if(el<1.3){var k=ss((el-.25)/1.05);cur=[-.3+(tg[0]+.3)*k,.3+(tg[1]-.3)*k,.1+(tg[2]-.1)*k]}else{for(var i=0;i<3;i++)cur[i]+=(tg[i]-cur[i])*.12}
var tip=cur[0]+Math.sin(t*.00033+1.3)*.02,half=cur[1]+Math.sin(t*.0005)*.015,soft=cur[2],asp=innerWidth/innerHeight,pts=[];
for(var j=0;j<48;j++){var yy=-.3+(tip+.3)*j/47;pts.push([half*asp*Math.pow(Math.max(0,1-yy/tip),.72),yy])}var p=im.data,o=0;
for(var y=0;y<H;y++){var py=(y+.5)/H;for(var x=0;x<W;x++){var px=Math.abs((x+.5)/W-.5)*asp,md=1e9;for(var s=0;s<47;s++){var a=pts[s],b=pts[s+1],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,u=l?Math.max(0,Math.min(1,((px-a[0])*dx+(py-a[1])*dy)/l)):0,ex=a[0]+u*dx-px,ey=a[1]+u*dy-py,dd=ex*ex+ey*ey;if(dd<md)md=dd}
var sd=Math.sqrt(md);if(py<tip&&px<half*asp*Math.pow(Math.max(0,1-py/tip),.72))sd=-sd;sd-=.25;var g=1-ss((sd+soft)/(2*soft)),c;
if(g<.38){var k2=ss(g/.38);c=[A[0]+(R[0]-A[0])*k2,A[1]+(R[1]-A[1])*k2,A[2]+(R[2]-A[2])*k2]}else{var k3=ss((g-.38)/.62);c=[R[0]+(K[0]-R[0])*k3,R[1]+(K[1]-R[1])*k3,R[2]+(K[2]-R[2])*k3]}
var fade=Math.max(0,Math.min(1,(scrollY-(st.offsetTop+st.offsetHeight-innerHeight))/innerHeight));c=[c[0]+(255-c[0])*fade,c[1]+(255-c[1])*fade,c[2]+(255-c[2])*fade];p[o++]=c[0];p[o++]=c[1];p[o++]=c[2];p[o++]=255}}cx.putImageData(im,0,0);requestAnimationFrame(draw)}requestAnimationFrame(draw);
var h1=document.getElementById('h1'),em=h1.querySelector('em');var hs=[];[].slice.call(h1.childNodes).forEach(function(n){if(n.nodeType===3){var sp=document.createElement('span');sp.textContent=n.textContent;h1.replaceChild(sp,n);hs=hs.concat(ceyoSplit(sp,'char'))}else{hs=hs.concat(ceyoSplit(n,'char'))}});h1.classList.add('lr');
hs.forEach(function(s,i){setTimeout(function(){s.className='sx s1';setTimeout(function(){s.className='sx s2';setTimeout(function(){s.className='sx s3';if(em&&em.contains(s))s.style.color='var(--accent)'},260)},180)},300+i*Math.min(35,900/hs.length))});
setTimeout(function(){document.body.classList.add('ready')},50);
var ss2=ceyoSplit(document.getElementById('stmt'),'char'),dh=ceyoSplit(document.getElementById('dh'),'word'),nav=document.getElementById('nav'),sp=document.querySelector('.split');
function onS(){var r=st.getBoundingClientRect(),pr=Math.max(0,Math.min(1,-r.top/(r.height-innerHeight)));var n=pr*1.25*ss2.length;ss2.forEach(function(s,i){s.className='sx '+(i<n-6?'s3':i<n-3?'s2':i<n?'s1':'')});nav.classList.toggle('on',pr>.4||r.bottom<innerHeight);
var r2=sp.getBoundingClientRect();if(r2.top<innerHeight*.8)sp.classList.add('in');var p2=Math.max(0,Math.min(1,(innerHeight-r2.top)/(innerHeight*.9)));dh.forEach(function(s,i){s.classList.toggle('on',i<p2*dh.length*1.1)})}addEventListener('scroll',onS,{passive:true});onS()})();`;
  return doc(ctx, css, body, js).replace("</head>", `${'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&display=swap">'}</head>`);
}
