import { FilesetResolver, HandLandmarker } from "./vision_bundle.mjs";

(()=>{
const root=document.getElementById('clean27');
const art='images/portrait.jpg';
const title='Что меня ждёт<br><strong>в 2027 году?</strong>';
const options=['Вырастет ли мой доход?','Как сложится моя карьера?','Что изменится в личной жизни?','В чём мне повезёт?'];
const themes=['деньги','карьера','личная жизнь','удача'];
const questions=[
 ['Каких перемен ты больше всего ждёшь в этой сфере?', ['Хочу сделать шаг вперёд','Хочу больше стабильности','Хочу начать что-то новое','Пока хочу понять, куда двигаться']],
 ['Что сделало бы 2027 год удачным для тебя?', ['Появится больше свободы','Сбудется давний план','Откроются новые возможности','В жизни станет больше спокойствия']],
 ['Что тебе поможет сделать следующий шаг?', ['Подходящая возможность','Поддержка близких','Больше уверенности']]
];
function mount(site){
 let choices=[];

 const panel=document.createElement('div');
 panel.setAttribute('aria-live','polite');
 site.append(panel);
 function buttons(list,home=false){
   const indices=list.map((_,index)=>index);
   return indices.map(i=>{
     const arrow=`<b aria-hidden="true">${home?'↗':'›'}</b>`;
     const text=`<span>${list[i]}</span>`;
     return `<button class="cursor-interaction" data-pick="${i}">${text}${arrow}</button>`;
   }).join('');
 }
 function draw(){
   const n=choices.length;
   if(!n){
     panel.innerHTML=`<div class="home">
       <div><div class="mast"><span>4 вопроса · 1 минута</span></div>
       <div class="hero"><h1>${title}</h1><img alt="Линии на ладони" class="picture" src="${art}"></div></div>
       <div><p class="intro">Ответь на вопросы, отсканируй ладонь и получи персональный разбор на 2027 год.</p><p class="ask">Что хочешь узнать в первую очередь?</p>
       <div class="options">${buttons(options,true)}</div><details class="sample"><summary>Как выглядит разбор?</summary><p><strong>Пример · Карьера</strong><br>В трактовке хиромантии разветвление линии судьбы связано с выбором направления. Тема разбора на 2027 год — рост на текущем месте или переход в новую роль.</p></details></div></div>`;
     return;
   }
   const topic=choices[0];
   const total=questions.length+1;
   const header=`<div class="row"><button class="plain cursor-interaction" data-do="back">← Назад</button><span>${n===total?total+' из '+total:'Вопрос '+(n+1)+' из '+total}</span></div>
     <div class="track"><div style="width:${n/total*100}%"></div></div><p class="context">${['Доход','Карьера','Личная жизнь','Удача'][topic]} · 2027</p>`;
   let content;
   if(n<total){
     const [question,list]=questions[n-1];
     content=`<h2>${question}</h2><div class="answers">${buttons(list)}</div>`;
   }else{
     const focus=['money','career','love','luck'][topic];
     content=`<h2>Отсканируй свою ладонь</h2>
       <div class="frame scanframe"><img src="images/palm_real.jpg" alt="Открытая ладонь" width="864" height="1152"><i class="vf tl"></i><i class="vf tr"></i><i class="vf bl"></i><i class="vf br"></i><b class="beam"></b></div>
       <p class="detail">Посмотрим на основные линии ладони и начнём разбор 2027 года с выбранной темы — ${themes[topic]}.</p>
       <button class="finish" type="button" data-do="scan" data-focus="${focus}">Перейти к скану ладони</button>
       <button class="plain cursor-interaction" data-do="restart">Пройти заново</button>`;
   }
   panel.innerHTML=`<div class="inside">${header}${content}</div>`;
   if(n===total && window.lucide)window.lucide.createIcons({attrs:{'stroke-width':1}});
 }
 panel.addEventListener('click',event=>{
   const button=event.target.closest('button');
   if(!button)return;
   if(button.dataset.pick!==undefined)choices.push(Number(button.dataset.pick));
   if(button.dataset.do==='scan'){openScanner(button.dataset.focus);return}
   if(button.dataset.do==='restart'){choices=[]}
   if(button.dataset.do==='back'){
     choices.pop();
   }
   draw();
   if(event.detail===0)panel.querySelector('.answers button, .options button, .finish, .plain:last-child')?.focus({preventScroll:true});
 });
 draw();
 if(globalThis.Tweak){
   const style={radius:parseInt(getComputedStyle(site).getPropertyValue('--r'))};
   const tweak=new Tweak({container:site,onChange:()=>site.style.setProperty('--r',style.radius+'px')});
   tweak.addSlider(style,'radius',{label:'Скругление кнопок',min:0,max:30,unit:'px'});
 }
}
root.querySelectorAll('.ny').forEach(mount);
})();


const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const ORDER=["intro","cam","scan","result"];
let focus;
let cur=0;
const COLORS={heart:"#FF406E",head:"#FFE141",life:"#50E7B4",fate:"#B67BFF"};

function show(i){
  cur=i; const id=ORDER[i];
  $$(".screen").forEach(s=>s.classList.toggle("on",s.dataset.s===id));
  $("#back").classList.toggle("on",i<=1);
  $("#bar").classList.remove("on");
  if(id==="cam") openCam(); else stopCam();
  window.scrollTo(0,0); scannerPanel.scrollTop=0;
}
$("#back").onclick=()=>{ if(cur===0) closeScanner(); else show(0); };
$("#toScan").onclick=()=>show(1);

/* ---------- model (local assets only) ---------- */
let landmarker=null, modelP=null;
function loadModel(){
  if(modelP) return modelP;
  modelP=(async()=>{
    
    const fs=await FilesetResolver.forVisionTasks(new URL("./wasm",import.meta.url).href.replace(/\/$/,""));
    const opts=d=>({baseOptions:{modelAssetPath:new URL("./hand_landmarker.task",import.meta.url).href,delegate:d},runningMode:"IMAGE",numHands:2,minHandDetectionConfidence:0.5,minHandPresenceConfidence:0.5});
    try{ landmarker=await HandLandmarker.createFromOptions(fs,opts("GPU")); }
    catch(e){ landmarker=await HandLandmarker.createFromOptions(fs,opts("CPU")); }
    return landmarker;
  })();
  modelP.catch(()=>{modelP=null});
  return modelP;
}


/* ---------- camera ---------- */
let stream=null, darkTimer=null;
const video=$("#video");
function camFail(msg){
  stopCam(); noCamMode=true; $("#camBox").style.display="none"; $("#nocam").classList.add("on"); $("#shot").style.display="none";
  $("#pick").classList.remove("ghost"); $(".screen[data-s=cam]").classList.add("nocammode"); if(msg) $("#nocamTxt").textContent=msg;
}
async function openCam(){
  resetMsgs();
  if(stream) return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.isSecureContext){ camFail("Камера недоступна в этом браузере. Сфотографируй ладонь и выбери фото из галереи."); return; }
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:1280}}});
    if(ORDER[cur]!=="cam"){ stopCam(); return; }
    video.srcObject=stream; await video.play().catch(()=>{});
    $("#camBox").style.display=""; $("#nocam").classList.remove("on"); $("#shot").style.display="";
    setupTorch(stream);
    darkTimer=setInterval(()=>{ if(video.videoWidth){ const b=brightness(video,video.videoWidth,video.videoHeight); const dk=b<50;
      // no torch (iPhone etc.): short plaque only while dark; torch supported: pulse the button instead
      $("#camDark").classList.toggle("on",dk&&!torchOk);
      $("#torch").classList.toggle("pulse",dk&&torchOk&&!torchOn); } },600);
  }catch(e){ camFail(e&&e.name==="NotAllowedError"?"Доступ к камере запрещён. Загрузи фото левой или правой ладони из галереи.":"Не удалось включить камеру. Загрузи фото левой или правой ладони из галереи."); }
}
/* torch: Android Chrome only, shown only when the track reports torch support */
let torchOk=false, torchOn=false, torchTrack=null;
function hideTorch(){ torchOk=false; torchOn=false; const b=$("#torch"); b.classList.remove("on","lit","pulse"); b.setAttribute("aria-pressed","false"); $("#camBox").classList.remove("has-torch"); }
function checkTorch(){
  try{
    const tr=torchTrack; const caps=tr&&tr.getCapabilities?tr.getCapabilities():null;
    if(caps&&caps.torch===true){ torchOk=true; $("#torch").classList.add("on"); $("#camBox").classList.add("has-torch"); }
  }catch(e){ hideTorch(); }
}
function setupTorch(s){
  hideTorch(); torchTrack=s&&s.getVideoTracks?s.getVideoTracks()[0]:null; if(!torchTrack) return;
  const run=()=>{ checkTorch(); setTimeout(()=>{ if(stream===s) checkTorch(); },500); };
  if(video.readyState>=1) run(); else video.addEventListener("loadedmetadata",run,{once:true});
}
$("#torch").onclick=async()=>{
  if(!torchOk||!torchTrack) return;
  const want=!torchOn;
  try{ await torchTrack.applyConstraints({advanced:[{torch:want}]}); torchOn=want;
    const b=$("#torch"); b.classList.toggle("lit",torchOn); b.classList.remove("pulse"); b.setAttribute("aria-pressed",String(torchOn));
  }catch(e){ hideTorch(); }
};
function stopCam(){ if(torchOn&&torchTrack){ try{torchTrack.applyConstraints({advanced:[{torch:false}]}).catch(()=>{});}catch(e){} } hideTorch(); torchTrack=null; if(darkTimer){clearInterval(darkTimer);darkTimer=null;} if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;} video.srcObject=null; }

const sampleCv=document.createElement("canvas");
function brightness(src,w,h){
  const W=64,H=Math.max(1,Math.round(64*h/w)); sampleCv.width=W; sampleCv.height=H;
  const c=sampleCv.getContext("2d",{willReadFrequently:true}); c.drawImage(src,0,0,W,H);
  const d=c.getImageData(0,0,W,H).data; let s=0; for(let i=0;i<d.length;i+=4) s+=(d[i]+d[i+1]+d[i+2])/3;
  return s/(d.length/4);
}
let noCamMode=false;
function resetMsgs(){ $("#err").classList.remove("on"); $("#darkBox").classList.remove("on"); $("#busy").classList.remove("on"); $("#prev").hidden=true; $("#camBox").classList.remove("photo"); $("#shot").textContent="Сделать снимок";
  if(noCamMode){ $("#camBox").style.display="none"; $("#nocam").classList.add("on"); $(".screen[data-s=cam]").classList.add("nocammode"); } }

$("#shot").onclick=()=>{
  if($("#camBox").classList.contains("photo")){ retake(); return; }
  if(!video.videoWidth) return;
  const c=document.createElement("canvas"); c.width=video.videoWidth; c.height=video.videoHeight;
  c.getContext("2d").drawImage(video,0,0); // raw, non-mirrored frame
  analyze(c,c.width,c.height,true);
};
$("#pick").onclick=()=>$("#file").click();
$("#file").onchange=async e=>{
  const f=e.target.files&&e.target.files[0]; e.target.value=""; if(!f) return; stopCam();
  const url=URL.createObjectURL(f); const img=new Image(); img.src=url;
  try{ await img.decode(); }catch(_){ showErr("Не получилось открыть это фото. Выбери другое."); return; }
  const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
  const c=document.createElement("canvas"); c.width=Math.round(img.naturalWidth*k); c.height=Math.round(img.naturalHeight*k);
  c.getContext("2d").drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url);
  analyze(c,c.width,c.height,false);
};
function retake(){ resetMsgs(); if(!noCamMode&&!stream) openCam(); }
$("#darkRetry").onclick=()=>retake();
let pending=null;
$("#darkGo").onclick=()=>{ if(pending){ const p=pending; pending=null; startScan(p); } };

function showErr(why){
  $("#busy").classList.remove("on"); $("#pick").textContent="Загрузить другое фото"; $("#errWhy").textContent=why; $("#err").classList.add("on");
}

/* palm validation */
const TIPS=[4,8,12,16,20];
function checkHand(res,w,h){
  if(!res||!res.landmarks||!res.landmarks.length) return {ok:false,why:"На фото не нашли руку. Положи ладонь целиком в кадр."};
  let best=null, lastWhy="";
  for(let i=0;i<res.landmarks.length;i++){
    const L=res.landmarks[i], hd=res.handedness[i]&&res.handedness[i][0];
    const P=L.map(p=>({x:p.x*w,y:p.y*h}));
    const m=0.015;
    const inside=[0,...TIPS].every(j=>L[j].x>m&&L[j].x<1-m&&L[j].y>m&&L[j].y<1-m);
    // orientation-invariant palm test: cross(wrist->middleMCP, indexMCP->pinkyMCP) > 0  <=> thumb on the left of the hand axis (thumb.x < pinky.x when fingers point up)
    const ux=P[9].x-P[0].x, uy=P[9].y-P[0].y, vx=P[17].x-P[5].x, vy=P[17].y-P[5].y;
    const cross=(ux*vy-uy*vx)/(Math.hypot(ux,uy)*Math.hypot(vx,vy)+1e-6);
    const palmLen=Math.hypot(ux,uy)/Math.min(w,h);
    const isLeft=hd&&hd.categoryName==="Left";
    if(!inside){ lastWhy="Рука не влезла в кадр: все пальцы и запястье должны быть видны целиком."; continue; }
    if(palmLen<0.12){ lastWhy="Рука слишком далеко. Поднеси ладонь ближе к камере."; continue; }
    // palm facing the camera: left palm -> cross > 0, right palm -> cross < 0; the back of a hand flips the sign for that hand
    const facing = isLeft ? cross>0.25 : cross<-0.25;
    if(!facing){ lastWhy="Похоже, это тыльная сторона руки. Разверни руку ладонью к камере."; continue; }
    const score=(hd?hd.score:0)+palmLen;
    if(!best||score>best.score) best={score,P,L,cross,hand:hd.categoryName};
  }
  return best?{ok:true,...best}:{ok:false,why:lastWhy};
}
window.__checkHand=checkHand;

async function analyze(cv,w,h,fromCam){
  resetMsgs(); pending=null;
  const prev=$("#prev"); prev.src=cv.toDataURL("image/jpeg",.85); prev.hidden=false; // local preview only
  $("#camBox").classList.add("photo"); if(fromCam) $("#shot").textContent="Переснять";
  if(noCamMode){ $("#nocam").classList.remove("on"); $("#camBox").style.display=""; video.style.display="none"; }
  $(".screen[data-s=cam]").classList.remove("nocammode");
  $("#busy").classList.add("on"); $("#busyTxt").textContent=landmarker?"Проверяем фото…":"Загружаем ИИ-модель…";
  let lm; try{ lm=await loadModel(); }catch(e){ showErr("Не удалось загрузить модель. Обнови страницу и попробуй снова."); return; }
  $("#busyTxt").textContent="Проверяем фото…";
  await new Promise(r=>setTimeout(r,30));
  const bright=brightness(cv,w,h);
  let res; try{ res=lm.detect(cv); }catch(e){ showErr("Ошибка анализа. Попробуй другое фото."); return; }
  const chk=checkHand(res,w,h);
  window.__lastCheck={ok:chk.ok,why:chk.why||"",bright:Math.round(bright),hands:res.landmarks.length,hand:chk.hand||null,cross:chk.cross||null};
  $("#busy").classList.remove("on");
  if(!chk.ok){ showErr(chk.why+(bright<50?" Ещё здесь слишком темно.":"")); return; }
  const payload={cv,w,h,P:chk.P};
  if(bright<50){ pending=payload; $("#darkBox").classList.add("on"); return; }
  startScan(payload);
}

/* ---------- lines from 21 landmarks ---------- */
function hashGeo(P){ // deterministic per-hand seed from proportions
  const d=(a,b)=>Math.hypot(P[a].x-P[b].x,P[a].y-P[b].y);
  const base=d(0,9)||1; const r=[d(5,8),d(9,12),d(13,16),d(17,20),d(1,4),d(5,17)].map(v=>v/base);
  let s=0; r.forEach((v,i)=>{ s=(s*31+Math.round(v*1000)*(i+7))%2147483647; }); return {seed:s,r};
}
function rng(seed){ let x=seed||1; return ()=>{ x=(x*16807)%2147483647; return x/2147483647; }; }
function buildLines(P){
  const O=P[0], U={x:P[9].x-O.x,y:P[9].y-O.y}, Lh=Math.hypot(U.x,U.y), u={x:U.x/Lh,y:U.y/Lh};
  let s={x:-u.y,y:u.x}; const toP=(P[17].x-P[5].x)*s.x+(P[17].y-P[5].y)*s.y; if(toP<0) s={x:-s.x,y:-s.y};
  const W=Math.abs(toP)||Lh*.8;
  const loc=p=>({s:((p.x-O.x)*s.x+(p.y-O.y)*s.y)/W, u:((p.x-O.x)*u.x+(p.y-O.y)*u.y)/Lh});
  const g=(ss,uu)=>({x:O.x+ss*W*s.x+uu*Lh*u.x,y:O.y+ss*W*s.y+uu*Lh*u.y});
  const {seed,r}=hashGeo(P); const R=rng(seed); const j=a=>(R()-.5)*2*a;
  const p5=loc(P[5]),p9=loc(P[9]),p13=loc(P[13]),p17=loc(P[17]),p2=loc(P[2]),p1=loc(P[1]);
  const hv=seed%3; // heart ending variant
  const hu=j(.03);
  const heart=[
    g(p17.s+0.10, p17.u-0.12+hu),
    g((p13.s+p17.s)/2, (p13.u+p17.u)/2-0.17+hu),
    g(p13.s*0.4, p13.u-0.19+j(.025)),
    g(p9.s-0.15+j(.03), p9.u-0.17+j(.03))
  ];
  if(hv===0) heart.push(g((p5.s+p9.s)/2-0.02, (p5.u+p9.u)/2-0.05+j(.02)));
  if(hv===1) heart.push(g(p5.s-0.06, p5.u-0.1+j(.02)));
  const slope=j(.06)-(r[4]-0.8)*.1;
  const a0={s:p5.s-0.22+j(.03), u:p5.u*0.7+p2.u*0.3-0.18+j(.02)};
  const head=[
    g(a0.s,a0.u),
    g(p5.s+0.05, a0.u-0.04+j(.015)),
    g(p9.s+0.15, a0.u-0.10+slope),
    g(p13.s+0.15, a0.u-0.16+slope*1.5),
    g(p17.s-0.02+j(.04), a0.u-0.22+slope*2)
  ];
  const bow=j(.05)+(r[5]-0.85)*.15;
  const life=[
    g(a0.s+0.04, a0.u+0.02),
    g(a0.s+0.22+bow, a0.u-0.15),
    g(p1.s+0.32+bow, 0.38+j(.03)),
    g(p1.s+0.30+bow, 0.18),
    g(p1.s+0.22+j(.03), 0.03)
  ];
  const fateTop=heart[2]?(p13.u-0.19-0.03):0.72;
  const fate=[
    g(0.08+j(.06), 0.04),
    g(0.04+j(.05), 0.28+j(.03)),
    g(0.0+j(.05), 0.5+j(.03)),
    g(-0.03+j(.05), fateTop+j(.03))
  ];
  return {heart,head,life,fate,Lh,meta:{hv,slope,bow,seed}};
}
function len(a){ let s=0; for(let i=1;i<a.length;i++) s+=Math.hypot(a[i].x-a[i-1].x,a[i].y-a[i-1].y); return s; }
// cardinal spline (tension 0.5) sampled to a polyline
function spline(pts,t=0.5,n=24){
  const out=[]; const p=[pts[0],...pts,pts[pts.length-1]];
  for(let i=1;i<p.length-2;i++){
    const p0=p[i-1],p1=p[i],p2=p[i+1],p3=p[i+2];
    const c1={x:p1.x+(p2.x-p0.x)*t/3*1.5,y:p1.y+(p2.y-p0.y)*t/3*1.5};
    const c2={x:p2.x-(p3.x-p1.x)*t/3*1.5,y:p2.y-(p3.y-p1.y)*t/3*1.5};
    for(let k=0;k<n;k++){ const a=k/n,b=1-a;
      out.push({x:b*b*b*p1.x+3*b*b*a*c1.x+3*b*a*a*c2.x+a*a*a*p2.x,y:b*b*b*p1.y+3*b*b*a*c1.y+3*b*a*a*c2.y+a*a*a*p2.y}); }
  }
  out.push(pts[pts.length-1]); return out;
}
const BONES=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];

/* ---------- scan animation ---------- */
let scanData=null;
function fitCanvas(cv,w,h,maxH){
  const box=Math.min(document.querySelector(".app").clientWidth-32,448);
  let dw=box, dh=dw*h/w; if(dh>maxH){ dh=maxH; dw=dh*w/h; }
  const dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(dw*dpr); cv.height=Math.round(dh*dpr); cv.style.width=Math.round(dw)+"px"; cv.style.height=Math.round(dh)+"px";
  return cv.width/w;
}
function drawFrame(ctx,d,k,state){
  const {cv,P,lines}=d; ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
  ctx.drawImage(cv,0,0,ctx.canvas.width,ctx.canvas.height);
  ctx.setTransform(k,0,0,k,0,0);
  const lw=Math.max(3/k*1.2,lines.Lh*0.016);
  if(state.dim){ ctx.fillStyle="rgba(20,12,30,"+state.dim+")"; ctx.fillRect(0,0,d.w,d.h); }
  if(state.dots>0){
    ctx.strokeStyle="rgba(255,255,255,.55)"; ctx.lineWidth=lw*.35;
    const nb=Math.floor(BONES.length*Math.min(1,state.dots));
    for(let i=0;i<nb;i++){ const [a,b]=BONES[i]; ctx.beginPath(); ctx.moveTo(P[a].x,P[a].y); ctx.lineTo(P[b].x,P[b].y); ctx.stroke(); }
    const nd=Math.floor(21*Math.min(1,state.dots));
    for(let i=0;i<nd;i++){ ctx.beginPath(); ctx.arc(P[i].x,P[i].y,lw*.8,0,7); ctx.fillStyle="#fff"; ctx.fill(); ctx.lineWidth=lw*.35; ctx.strokeStyle="#ef695e"; ctx.stroke(); }
  }
  for(const key of ["heart","head","life","fate"]){
    const f=state[key]||0; if(f<=0) continue;
    const pts=lines.poly[key]; const n=Math.max(2,Math.floor(pts.length*Math.min(1,f)));
    ctx.save(); ctx.lineCap="round"; ctx.lineJoin="round"; ctx.strokeStyle=COLORS[key]; ctx.shadowColor=COLORS[key]; ctx.shadowBlur=lw*2.2*k; ctx.lineWidth=lw;
    ctx.beginPath(); ctx.moveTo(pts[0].x,pts[0].y); for(let i=1;i<n;i++) ctx.lineTo(pts[i].x,pts[i].y); ctx.stroke(); ctx.restore();
  }
  if(state.bar!=null){
    const y=state.bar*d.h; const gr=ctx.createLinearGradient(0,y-d.h*.08,0,y);
    gr.addColorStop(0,"rgba(239,105,94,0)"); gr.addColorStop(1,"rgba(239,105,94,.45)");
    ctx.fillStyle=gr; ctx.fillRect(0,y-d.h*.08,d.w,d.h*.08); ctx.fillStyle="#ef695e"; ctx.fillRect(0,y-lw*.4,d.w,lw*.8);
  }
}
const STEPS=[
  {t:0,lbl:"Сканируем пальцы"},{t:1500,lbl:"Находим линии"},{t:2600,lbl:"Анализируем линию сердца"},
  {t:3650,lbl:"Анализируем линию ума"},{t:4700,lbl:"Анализируем линию жизни"},{t:5750,lbl:"Анализируем линию судьбы"},{t:6800,lbl:"Составляем прогноз на 2027"}
];
const TOTAL=7400;
function startScan(p){
  stopCam();
  const lines=buildLines(p.P); lines.poly={}; for(const k of ["heart","head","life","fate"]) lines.poly[k]=spline(lines[k],0.5);
  scanData={...p,lines}; window.__lines=lines; window.__P=p.P;
  show(2);
  const cvs=$("#scanCv"), ctx=cvs.getContext("2d");
  const maxH=Math.max(220,window.innerHeight-250);
  const k=fitCanvas(cvs,p.w,p.h,maxH);
  const t0=performance.now();
  const ease=x=>x<0?0:x>1?1:1-Math.pow(1-x,2);
  function frame(now){
    const t=now-t0, st={};
    st.bar=t<2600?((t%1300)/1300):null;
    st.dim=Math.min(.25,t/3000);
    st.dots=ease(t/1500);
    st.heart=ease((t-2600)/950); st.head=ease((t-3650)/950); st.life=ease((t-4700)/950); st.fate=ease((t-5750)/950);
    drawFrame(ctx,scanData,k,st);
    let lbl=STEPS[0].lbl; for(const s of STEPS) if(t>=s.t) lbl=s.lbl; $("#stepLbl").textContent=lbl;
    const pc=Math.min(100,Math.round(t/TOTAL*100)); $("#pbar").style.width=pc+"%"; $("#pct").textContent=pc+"%";
    if(t<TOTAL) requestAnimationFrame(frame); else showResult();
  }
  requestAnimationFrame(frame);
}

/* ---------- result texts ---------- */
const TXT={
 love:{name:"Любовь",line:"heart",v:[
  "Длинная плавная линия сердца говорит об открытости. В 2027 году отношения будут занимать много места: весной стоит меньше сомневаться и чаще говорить о своих чувствах прямо.",
  "Изгиб линии сердца указывает на сильные эмоции. 2027 год подходит, чтобы навести порядок в близких отношениях: летом важный разговор может многое поменять к лучшему.",
  "Короткая и чёткая линия сердца — признак человека, который ценит поступки больше слов. В 2027 году ставка на спокойные, надёжные отношения окупится уже к осени."]},
 money:{name:"Деньги",line:"head",v:[
  "Прямая линия ума говорит о практичном мышлении. В 2027 году лучше всего сработают понятные шаги: учёт расходов, один новый навык и смелость попросить больше за свою работу.",
  "Наклон линии ума указывает на творческий подход. В 2027 году деньги может принести идея, которую ты давно откладываешь, — первую половину года стоит потратить на её проверку.",
  "Длинная линия ума — признак внимательности к деталям. В 2027 году рост дохода связан не с риском, а с тем, что ты доведёшь до конца уже начатое."]},
 luck:{name:"Удача",line:"life",v:[
  "В хиромантии широкую дугу линии жизни связывают с открытостью новому. В 2027 году поводом для удачного поворота может стать новое окружение.",
  "Чёткую дугу линии жизни в хиромантии связывают с постоянством. Возможность в 2027 году может вырасти из дела, которым ты уже занимаешься.",
  "Мягкий изгиб линии жизни в хиромантии связывают с гибкостью. В 2027 году интересный шанс может появиться, когда изменятся привычные планы."]},
 career:{name:"Карьера",line:"fate",v:[
  "В хиромантии ровную линию судьбы связывают с последовательным движением. В 2027 году эту тему можно прочитать как развитие в выбранной профессии.",
  "Изгиб линии судьбы в хиромантии связывают с поворотами. В контексте 2027 года это повод присмотреться к новым ролям и проектам.",
  "В хиромантии форму линии судьбы связывают с самостоятельными решениями. Тема 2027 года — возможность выбрать своё направление."]}
};
function showResult(){
  show(3);
  const d=scanData, cv=$("#resCv"), ctx=cv.getContext("2d");
  const k=fitCanvas(cv,d.w,d.h,Math.min(380,window.innerHeight*.5));
  drawFrame(ctx,d,k,{dots:0,dim:.12,heart:1,head:1,life:1,fate:1,bar:null});
  const m=d.lines.meta; const pick=(x,a,b)=>x<a?0:x<b?1:2;
  const idx={love:m.hv,money:m.slope>0.02?0:m.slope<-0.02?1:2,luck:m.bow>0.02?0:m.bow<-0.02?2:1,career:Math.floor(m.seed/7)%3};
  const order=["love","money","luck","career"]; const f=focus; if(f&&order.includes(f)){ order.splice(order.indexOf(f),1); order.unshift(f); }
  $("#cards").innerHTML=order.map((key,i)=>{ const T=TXT[key]; return `<div class="res${i===0?" main":""}"><h3><i style="background:${COLORS[T.line]}"></i>${T.name} в 2027${i===0?'<span class="tag">твой фокус</span>':""}</h3><p>${T.v[idx[key]]}</p></div>`; }).join("");
  window.__result={idx,meta:m};
}

const landingPanel=document.querySelector('#clean27');
const scannerPanel=document.querySelector('#scanner');
function openScanner(topic){
  focus=topic;
  landingPanel.hidden=true;
  scannerPanel.hidden=false;
  document.documentElement.classList.add("scanner-open");
  show(0);
  loadModel().catch(()=>{});
}
function closeScanner(){
  stopCam();
  scannerPanel.hidden=true;
  landingPanel.hidden=false;
  document.documentElement.classList.remove("scanner-open");
  landingPanel.querySelector('[data-do="scan"]')?.focus();
  window.scrollTo(0,0);
}
