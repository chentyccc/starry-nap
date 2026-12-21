const $=id=>document.getElementById(id), C=$('model'), N=$('net'), S=$('stage'),ctx=N.getContext('2d'),L=$('line'),lc=L.getContext('2d')
const ic={reset:"M4 11a8 8 0 1 1 2 7M4 4v7h7",save:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",mesh:"M12 2 2 8v9l10 5 10-5V8L12 2v20M2 8l20 9M2 17 22 8",hand:"M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7q0 7-7 7-4 0-6-3l-4-6q-1-3 2-2l3 3",moon:"M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z",full:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",home:"M6 5v14M18 5 8 12l10 7Z",repeat:"M4 10V8q0-3 3-3h13l-3-3m3 3-3 3M20 14v2q0 3-3 3H4l3 3m-3-3 3-3",pause:"M7 5h3v14H7zM14 5h3v14h-3z",play:"M7 4v16l13-8z"}
function icon(n){return '<svg viewBox="0 0 24 24"><path d="'+ic[n]+'" '+(n=='play'||n=='pause'?'fill="currentColor"':'')+'/></svg>'}
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)))
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)), pi=Math.PI, sin=Math.sin,cos=Math.cos
let play=true,loop=true,mesh=false,zoom=1,T=0,BG=0,last=0,W,H,k,ox,oy,autoX=0,autoY=0,px=0,py=0,inside=false,drag=null,timer,focus='',moving=false
const behavior=StarryBehavior.create()
let lastAutoPose=null
function animatedPose(state,dt){
 if(state.mode==='auto')return lastAutoPose=StarryBehavior.pose(state)
 // When a gesture interrupts an action, ease the previous pose out under the new input.
 if(lastAutoPose&&state.mode!=='idle'){
  const decay=Math.exp(-dt*19)
  for(const channel in lastAutoPose)lastAutoPose[channel]*=decay
  return lastAutoPose
 }
 lastAutoPose=null
 return StarryBehavior.pose(state)
}
const activityNames={watch:'四处张望',cuddle:'抱紧熊猫',stretch:'伸个懒腰',sway:'轻哼小曲',doze:'打瞌睡',hungry:'想吃点心'}
const autonomy=$('autonomy')
try{autonomy.checked=localStorage.getItem('starryNap.auto')!=='off'}catch{}
autonomy.onchange=()=>{
 if(!autonomy.checked)behavior.stopAuto()
 try{localStorage.setItem('starryNap.auto',autonomy.checked?'on':'off')}catch{}
}
function updateBehavior(dt){
 const enabled=autonomy.checked&&play&&!mesh&&!moving&&!document.hidden&&!$('viewer').open&&!drag&&!hands.size&&
   $('controls').hidden&&$('preset').selectedIndex===0&&lapTime===(show.panda?0:1)
 const dragging=drag?.moved||hands.size>1||[...hands.values()].some(h=>h.moved)
 const {nap,feed,play:joy,calm,wonder,trust}=care
 const state=behavior.tick(dt,{enabled,dragging,panda:show.panda,nap,feed,play:joy,calm,wonder,trust})
 const label=state.mode==='auto'?activityNames[state.id]:
   state.mode==='held'?'正在互动':state.mode==='reply'?'正在回应':state.mode==='care'?namesCare[state.id]:
   !autonomy.checked?'已关闭':enabled?'静静陪伴':'暂时休息'
 if($('activity').textContent!==label)$('activity').textContent=label
 if($('reply').textContent!==state.message){
  $('reply').textContent=state.message
  $('reply').hidden=!state.message
 }
 return state
}
const opt={},initial={},show={},assets={},layers=["panda","shirt","farSleeve","sleeve","legs","left","right","browL","browR","mouth","fringeL","fringeR","bang","wisp","arm","fore","grip","palm","far","farFore","farGrip","farPalm","core","shorts","neck","back","face"],names=["熊猫玩偶","白色上衣","画面左袖","画面右袖","星星长裤","画面左眼","画面右眼","画面左眉","画面右眉","嘴巴","左侧发","右侧发","中央刘海","呆毛","近侧上臂","近侧前臂","近侧手掌 · 抱姿","近侧放松手","远侧上臂","远侧前臂","远侧手掌 · 抱姿","远侧放松手","上身与腰部","短裤与小腿","颈部","后发","脸与耳朵"]
const defs=[['姿态',[['lean','身体倾斜',0,-1],['tilt','歪头',0,-1],['turn','脸部朝向',0,-1],['nod','低头',0,-1],['breath','呼吸',.56]]],['表情',[['eye','眼睛开度',1],['smile','笑眼',0],['look','视线左右',0,-1],['lift','眉毛高度',0,-1],['open','嘴巴开度',0],['grin','嘴角',0,-1]]],['动态',[['hair','发梢摆动',.68],['hug','抱紧熊猫',0],['follow','视线跟随',true],['blink','自动眨眼',true]]]]
function check(p,id,txt,obj){obj[id]=true;p.insertAdjacentHTML('beforeend','<label class="check">'+txt+'<input id="'+id+'" type="checkbox" checked></label>');$(id).onchange=e=>obj[id]=e.target.checked}
function slider(id,v){$(id).value=v;$(id).dispatchEvent(new Event('input'))}
for(let [title,list] of defs){
 let p=document.createElement('div');p.className='card';p.innerHTML='<h3>'+title+'</h3>';$('controls').append(p)
 for(let [id,txt,v,min=0] of list){
 initial[id]=v
 if(v===true){check(p,id,txt,opt);continue}
 p.insertAdjacentHTML('beforeend','<label>'+txt+'<input id="'+id+'" type="range" min="'+min+'" max="1" step=".01"><span class="num"></span></label>')
 let el=$(id);el.oninput=()=>{opt[id]=+el.value;el.nextElementSibling.textContent=opt[id].toFixed(2);el.style.setProperty('--v',(opt[id]-min)*100/(1-min)+'%')};slider(id,v)
 }}
$('layers').className='card'
const baseIds=new Set(['arm','fore','grip','palm','far','farFore','farGrip','farPalm','core','shorts','neck','face','back'])
const panel=$('layers')
panel.innerHTML='<div class="row"><h3>服装与玩偶</h3><button id="restoreParts">全部显示</button></div><div class="looks"><button id="noToy">放下熊猫</button><button id="summer">夏装</button><button id="winter">睡衣</button></div>'
for(const [i,id] of layers.entries()){
 if(id==='left')panel.insertAdjacentHTML('beforeend','<div class="base-title">表情与头发</div>')
 if(!baseIds.has(id))check(panel,id,names[i],show)
}
panel.insertAdjacentHTML('beforeend','<div class="base-title">人物底图</div><p class="desc">放下熊猫后，双手会搭在腿上。可分别拖动两只手，松开后自动回位。上衣开关联动双袖。</p>')
for(const [i,id] of layers.entries()){
 if(!baseIds.has(id))continue
 Object.defineProperty(show,id,{get:()=>true,enumerable:true})
 panel.insertAdjacentHTML('beforeend','<div class="locked">'+names[i]+'<small>底图</small></div>')
}
function toyStatus(){
 clearHands()
 behavior.stopAuto()
 if(['earL','earR','panda','nearHand','farHand'].includes(behavior.state.id))behavior.cancelReply()
 $('noToy').textContent=show.panda?'放下熊猫':'抱起熊猫'
 if(!show.panda){$('hint').textContent='拖动手掌、膝盖或小腿';$('counter').hidden=true}
 else{$('hint').textContent='摸摸头，或给熊猫送星星';$('counter').hidden=false}
}
function displayPart(n,on){show[n]=$(n).checked=on;if(n==='panda')toyStatus()}
function dress(on){for(let n of ['shirt','sleeve','farSleeve','legs'])displayPart(n,on)}
function restoreParts(){for(let n of layers)if(!baseIds.has(n))displayPart(n,true)}
$('shirt').addEventListener('change',()=>{for(let n of ['sleeve','farSleeve'])displayPart(n,show.shirt)})
$('restoreParts').onclick=restoreParts
$('summer').onclick=()=>dress(false)
$('winter').onclick=()=>dress(true)
$('noToy').onclick=()=>displayPart('panda',!show.panda)
$('panda').addEventListener('change',toyStatus)
const pages={journalTab:'journal',albumTab:'album',tune:'controls',parts:'layers'}
function page(tab){
 document.querySelector('aside').scrollTop=0
 for(const [id,area] of Object.entries(pages)){
  $(id).classList.toggle('active',tab===id)
  $(id).setAttribute('aria-pressed',String(tab===id))
  $(area).hidden=tab!==id
 }
}
for(const n in pages)$(n).onclick=()=>page(n)
page('journalTab')
const dailyKey='starryNap.care.1', activities=['feed','play','nap']
let canSave=true
const dateTag=ms=>{const t=new Date(ms);return [t.getFullYear(),t.getMonth()+1,t.getDate()].join('-')}
function readCare(){
 let now=Date.now(),v={feed:64,play:72,nap:58,xp:0,days:0,last:'',at:now,done:[],wear:true}
 try{
  const old=JSON.parse(localStorage.getItem(dailyKey))
  if(old&&Array.isArray(old.done)&&[...activities,'xp','days','at'].every(n=>Number.isFinite(old[n])))return StarryMood.restore({...v,...old})
 }catch{}
 return StarryMood.restore(v)
}
let care=readCare()
const memories=StarryMood.gallery
const cgURL=id=>window.offlineCG?.[id]||'./cg/'+id+'.webp'
let currentScene,noticeTimer,moodTimer
for(const [id,name] of Object.entries(StarryMood.labels)){
 $('feelings').insertAdjacentHTML('beforeend','<div><span>'+name+'</span><b id="'+id+'Val"></b><div class="meter"><i id="'+id+'Bar"></i></div></div>')
}
for(const [index,g] of memories.entries()){
 const card=document.createElement('button')
 card.id='memory-'+g.id
 card.className='memory'
 card.innerHTML='<span class="cover"><img hidden alt=""><span>✦</span></span><span><b>0'+(index+1)+'　'+g.title+'</b><span class="progress"></span><span class="tip">'+g.tip+'</span></span>'
 card.onclick=()=>openScene(g)
 $('memories').append(card)
}
function openScene(g){
 if(!g||!care.album.includes(g.id))return
 currentScene=g
 $('newMemory').hidden=true
 $('sceneArt').src=cgURL(g.id)
 $('sceneArt').alt=g.title
 $('sceneTitle').textContent=g.title
 $('sceneLine').textContent=g.line
 $('sceneNumber').textContent='星眠回忆　0'+(memories.indexOf(g)+1)+' / 0'+memories.length
 $('previousScene').disabled=$('nextScene').disabled=care.album.length<2
 if(!$('viewer').open)$('viewer').showModal()
}
function turnScene(step){
 const list=memories.filter(g=>care.album.includes(g.id))
 openScene(list[(list.indexOf(currentScene)+step+list.length)%list.length])
}
$('previousScene').onclick=()=>turnScene(-1)
$('nextScene').onclick=()=>turnScene(1)
$('closeScene').onclick=()=>$('viewer').close()
$('viewer').onkeydown=e=>{
 if(e.key==='ArrowLeft')turnScene(-1)
 if(e.key==='ArrowRight')turnScene(1)
}
$('goAlbum').onclick=()=>page('albumTab')
function paintMemories(){
 const fresh=StarryMood.unlock(care)
 $('albumCount').textContent=care.album.length+'/'+memories.length
 $('galleryTotal').textContent='已收集 '+$('albumCount').textContent
 $('moodName').textContent=StarryMood.feeling(care)
 for(const id of Object.keys(StarryMood.labels)){
  $(id+'Val').textContent=Math.round(care[id])
  $(id+'Bar').style.width=care[id]+'%'
 }
 for(const g of memories){
  const card=$('memory-'+g.id),image=card.querySelector('img')
  const unlocked=care.album.includes(g.id)
  card.disabled=!unlocked
  image.hidden=!unlocked
  if(unlocked&&!image.hasAttribute('src'))image.src=cgURL(g.id)
  card.querySelector('.progress').textContent=unlocked?'已点亮 · 点击回看':
   Object.entries(g.needs).map(([k,n])=>(StarryMood.labels[k]||'送星')+' '+Math.min(n,Math.round(care[k]))+'/'+n).join('　')
  card.querySelector('.tip').hidden=unlocked
 }
 if(fresh.length){
  clearTimeout(noticeTimer)
  const notice=$('newMemory')
  notice.textContent=fresh.length>1?'✦ 解锁 '+fresh.length+' 张回忆，去图鉴看看 ›':'✦ 新回忆 · '+fresh[0].title+' ›'
  notice.hidden=false
  notice.onclick=()=>{notice.hidden=true;if(fresh.length===1)openScene(fresh[0]);else page('albumTab')}
  noticeTimer=setTimeout(()=>notice.hidden=true,5500)
 }
}
function changeMood(key,now){
 const message=StarryMood.apply(care,key,now)
 if(!message)return
 clearTimeout(timer)
 $('toast').style.opacity=0
 $('moodNote').textContent=$('moodFeedback').textContent=message
 $('moodFeedback').hidden=false
 clearTimeout(moodTimer)
 moodTimer=setTimeout(()=>$('moodFeedback').hidden=true,2100)
}
function touchMood(id,gesture,e){
 const key=StarryMood.gesture(id,gesture.moved,e.timeStamp-gesture.downAt>=650,gesture.stroked)
 if(!key)return
 const now=Date.now()
 advanceCare(now)
 changeMood(key,now)
 paintCare()
}
$('friend').src=art.panda[4]
const namesCare={feed:'点心',play:'玩耍',nap:'小睡',gift:'送星星'}
const msgCare={feed:'饼干好香，留一块给你！',play:'再陪我玩一会儿吧！',nap:'打个盹，做个小小的梦。',gift:'收到星星啦！'}
function advanceCare(now){
 const hours=Math.max(0,now-care.at)/3600000
 for(const [i,key] of activities.entries())care[key]=clamp(care[key]-hours*[3.4,2.4,2.8][i],0,100)
 for(const key of ['calm','wonder'])care[key]=Math.max(0,care[key]-hours*1.5)
 care.at=now
 const date=dateTag(now)
 if(care.last!==date){care.done=[];care.last=date}
}
function paintCare(message,save=true){
 paintMemories()
 const level=1+Math.floor(care.xp/30),xp=care.xp%30
 $('level').textContent='Lv.'+level
 $('rank').textContent=['初见','小伙伴','好朋友','知心好友','星光挚友'][Math.min(4,level-1)]
 $('days').textContent=care.days?'已陪伴 '+care.days+' 天':'今天开始，一起长大'
 $('xp').textContent=xp+' / 30'
 $('xpBar').style.width=xp/30*100+'%'
 let count=0
 for(const key of activities){
  $(key+'Val').textContent=Math.round(care[key])
  $(key+'Bar').style.width=care[key]+'%'
  const done=care.done.includes(key)
  document.querySelector('[data-care="'+key+'"]').classList.toggle('earned',done)
  if(done)count++
 }
 $('done').textContent=count+' / 3'
 $('careNote').textContent=message||(count===3?'今天的陪伴完成啦，明天再见！':'每天每项首次 +10 亲密度，首次送星星额外 +5。')
 $('wear').hidden=level<2
 $('wear').textContent=care.wear?'摘下':'佩戴'
 $('awardDesc').textContent=level>=2?(care.wear?'已佩戴 · 抱起熊猫可见':'已解锁'):'升到 Lv.2 自动佩戴'
 if(save)try{localStorage.setItem(dailyKey,JSON.stringify(care))}catch{canSave=false;$('saveInfo').textContent='浏览器未允许保存，进度仅限本次打开'}
}
function spendTime(key){
 advanceCare(Date.now())
 const newDay=care.done.length===0,first=!care.done.includes(key)
 const earn=first?(key==='gift'?5:10):0,level=Math.floor(care.xp/30)
 if(newDay)care.days++
 if(first){care.done.push(key);care.xp+=earn}
 const [food,energy]={feed:[28,0],play:[-6,-9],nap:[-3,35],gift:[0,0]}[key]
 care.feed=clamp(care.feed+food,0,100)
 care.nap=clamp(care.nap+energy,0,100)
 changeMood(key,care.at)
 const upgrade=Math.floor(care.xp/30)>level
 if(key!=='gift')behavior.care(key)
 paintCare(msgCare[key]+(first?' 亲密度 +'+earn:' 今天这项已计分。'))
 if(upgrade)$('moodFeedback').textContent=level?'升到 Lv.'+(level+2)+' 了！':'Lv.2 · 解锁熊猫星星徽章'
 else if(earn)$('moodFeedback').textContent+='  亲密度+'+earn
 if(upgrade||key==='play')burst(ox+540*k,oy+378*k,upgrade?24:12)
}
for(const button of document.querySelectorAll('[data-care]'))button.onclick=()=>spendTime(button.dataset.care)
$('wear').onclick=()=>{care.wear=!care.wear;paintCare(care.wear?'抱起熊猫，看看它的新徽章！':'徽章已收好。')}
function refreshCare(){advanceCare(Date.now());paintCare()}
refreshCare()
setInterval(()=>{if(!document.hidden)refreshCare()},60000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(canSave)care=readCare();refreshCare()}})
window.addEventListener('storage',e=>{if(e.key===dailyKey){care=readCare();advanceCare(Date.now());paintCare('',false)}})
function makeBadge(q){
 q.beginPath()
 for(let i=0;i<10;i++){
  const a=i*pi/5-pi/2,r=i%2?12:24
  q.lineTo(28+cos(a)*r,28+sin(a)*r)
 }
 q.closePath();q.lineWidth=4;q.lineJoin='round';q.strokeStyle='#925838';q.stroke()
 q.fillStyle='#ffcd66';q.fill();q.fillStyle='#fff6cd';q.beginPath();q.arc(24,23,4,0,pi*2);q.fill()
}
function careFX(head){
 const {mode,id,time:t,duration}=behavior.state
 const action=mode==='care'?id:mode==='auto'?({doze:'nap',hungry:'feed'})[id]:null
 if(!action)return
 const w=pulse(t,0,.23,duration-.62,duration)
 const [x,y]=head(955,440)
 ctx.save();ctx.globalAlpha=w
 ctx.translate(Math.min(W-121*k,ox+x*k),oy+(y-32*t)*k);ctx.scale(k,k)
 if(action==='nap'){
  ctx.fillStyle=BG===1?'#ffecb6':'#596ba7';ctx.textAlign='center'
  for(let i=0;i<3;i++){ctx.font='bold '+(36+i*10)+'px Georgia';ctx.fillText('z',i*34,-i*40+sin(4*t+i)*6)}
 }else{
  ctx.translate(42,action==='play'?Math.abs(sin(5*t))*-110:sin(4*t)*8)
  ctx.rotate(t*(action==='play'?2:.5))
  ctx.beginPath();ctx.arc(0,0,45,0,pi*2)
  ctx.lineWidth=4;ctx.fillStyle=action==='feed'?'#f6c47f':'#d8eafd';ctx.strokeStyle=action==='feed'?'#996038':'#6682b3';ctx.fill();ctx.stroke()
  if(action==='feed'){
   ctx.fillStyle='#995c39'
   for(let [x,y]of [[-21,-12],[15,-22],[4,4],[-13,23],[25,16]]){
    ctx.beginPath();ctx.arc(x,y,6,0,pi*2);ctx.fill()
   }
  }else{
   ctx.beginPath();ctx.moveTo(-32,-32);ctx.quadraticCurveTo(15,0,-32,32);ctx.moveTo(32,-32);ctx.quadraticCurveTo(-15,0,32,32);ctx.moveTo(0,-44);ctx.lineTo(0,44);ctx.stroke()
  }
 }
 ctx.restore()
}
function toast(t){clearTimeout(timer);$('toast').textContent=t;$('toast').style.opacity=1;timer=setTimeout(()=>$('toast').style.opacity=0,1650)}
function setPlay(p){play=p;$('play').innerHTML=icon(play?'pause':'play')}
setPlay(true)
$('play').onclick=()=>{if(T>=8)T=0;setPlay(!play)}
$('home').onclick=()=>T=0
$('preset').onchange=()=>{T=0;if($('preset').selectedIndex!=5)for(let id of keyIds)slider(id,initial[id]);setPlay(true)}
$('repeat').onclick=()=>$('repeat').classList.toggle('active',loop=!loop)
$('bg').onclick=()=>{BG=(BG+1)%3;S.className='stage '+['','dark','plain'][BG];$('bg').innerHTML=icon('moon')+['日暮','夜空','白纸'][BG]}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():S.requestFullscreen?.()
function setZoom(z){zoom=clamp(z,.6,1.8);$('scale').textContent=Math.round(zoom*100)+'%'}
$('plus').onclick=()=>setZoom(zoom+.2);$('minus').onclick=()=>setZoom(zoom-.2)
function grid(v){mesh=v;$('mesh').classList.toggle('active',v);$('drag').classList.toggle('active',!v)}
$('mesh').onclick=()=>grid(!mesh);$('drag').onclick=()=>grid(false)
const spring={x:0,y:0,vx:0,vy:0}
$('reset').onclick=()=>{for(let id in initial)if(initial[id]===true)opt[id]=$(id).checked=true;else slider(id,initial[id]);restoreParts();behavior.reset();lapTime=0;clearHands();drag=null;shiftX=shiftY=pet=blush=stars=0;particles=[];trail=[];hint('');$('score').textContent=0;setZoom(1);grid(false);T=0;inside=false;autoX=autoY=0;Object.assign(spring,{x:0,y:0,vx:0,vy:0});$('journalTab').click();focus='';$('speed').selectedIndex=1;$('preset').selectedIndex=0;setPlay(true);if(!loop)$('repeat').click();toast('已恢复初始姿势')}
function resize(){const d=Math.min(devicePixelRatio,2);for(let c of [C,N,L]){let r=c.getBoundingClientRect();c.width=Math.round(r.width*d);c.height=Math.round(r.height*d)}W=C.width;H=C.height}
new ResizeObserver(resize).observe(S);resize()
function coords(e){let r=C.getBoundingClientRect();return [(e.clientX-r.x)*W/r.width,(e.clientY-r.y)*H/r.height]}
const picked=[]
// Resolve the pointer against visible, deformed triangles in front-to-back order.
function pick(X,Y){
 let sx=X*2/W-1,sy=1-Y*2/H
 for(let n of picked){
  let {indices:ix,pts:p,uv,w,h,pixels,x,y}=assets[n]
  for(let i=0;i<ix.length;i+=3){
   let a=ix[i]*2,b=ix[i+1]*2,c=ix[i+2]*2
   let x1=p[b]-p[a],x2=p[c]-p[a],y1=p[b+1]-p[a+1],y2=p[c+1]-p[a+1],dx=sx-p[a],dy=sy-p[a+1]
   let det=x1*y2-x2*y1
   if(Math.abs(det)<1e-10)continue
   let r=(dx*y2-dy*x2)/det,s=(dy*x1-dx*y1)/det
   if(r<0||s<0||r+s>1)continue
   let u=Math.floor((uv[a]*(1-r-s)+uv[b]*r+uv[c]*s)*w)
   let v=Math.floor((uv[a+1]*(1-r-s)+uv[b+1]*r+uv[c+1]*s)*h)
   if(pixels[v*w+u]>72&&n!=='rose'&&n!=='shut'){
    return zone(n,x+u,y+v)
   }
   break
  }
 }
 return ''
}
const tips={
 tuft:'呆毛 · 轻推会摇摆',lockL:'左侧发 · 轻轻拨开',lockR:'右侧发 · 轻轻拨开',hair:'刘海 · 左右拨动',crown:'头顶 · 来回摸一摸',
 winkL:'左眼 · 轻点眨眼，拖动看向你',winkR:'右眼 · 轻点眨眼，拖动看向你',
 browL:'左眉 · 上下挑眉',browR:'右眉 · 上下挑眉',cheekL:'左脸 · 揉揉脸颊',cheekR:'右脸 · 揉揉脸颊',
 mouth:'嘴角 · 上拉微笑，下拉张嘴',head:'小脸 · 转头或点头',body:'肩膀 · 轻轻侧身',nearHand:'近侧手 · 拖动后松开回位',farHand:'远侧手 · 拖动后松开回位',waist:'腰腹 · 随呼吸轻轻起伏',panda:'熊猫 · 晃一晃',earL:'熊猫左耳 · 捏一下',earR:'熊猫右耳 · 捏一下',
 knee:'膝盖 · 轻轻挪动坐姿',shin:'小腿 · 拖动后松手回位',foot:'袜尖 · 轻轻晃脚',move:'裤腰 · 移动整个角色',star:'拖出星星，送给熊猫'
}
let shiftX=0,shiftY=0,stars=0,life=0,pet=0,blush=0,guide=false,particles=[],trail=[],hot='',caught=false
const cat=(v,...names)=>names.includes(v)
function zone(n,x,y){
 if(n==='legs'||n==='shorts'){
  if(x>675&&y>1252)return 'foot'
  if(y>1284+clamp((546-x)*.3,0,74)&&x>273)return 'shin'
  if(x<337||(x<445&&y>=1200))return 'knee'
  return 'move'
 }
 if(n==='wisp')return 'tuft'
 // The hair roots overlap the crown in the front layers, even when the back is hidden.
 if(y<232&&cat(n,'fringeL','fringeR','bang'))return 'crown'
 if(n==='fringeL')return 'lockL'
 if(n==='fringeR')return 'lockR'
 if(n==='back')return y<315?'crown':x<540?'lockL':'lockR'
 if(n==='bang')return 'hair'
 n=n.replace(/Cut$/,'').replace(/Ink$/,'')
 if(cat(n,'core','shirt')&&x<586&&y>922&&y<1040)return 'waist'
 if(cat(n,'shirt','neck','core','farSleeve','sleeve'))return 'body'
 if(cat(n,'far','farFore','farPalm','farGrip'))return n==='far'&&y<857?'body':'farHand'
 if(cat(n,'arm','fore','grip','palm'))return n==='arm'&&y<878?'body':'nearHand'
 if(n==='pin')return 'panda'
 if(n==='panda'){
  if(x<234&&y<946)return 'earL'
  if(x>320&&y<870)return 'earR'
  return 'panda'
 }
 if(n==='left'||n==='right')return n==='left'?'winkL':'winkR'
 if(n==='browL'||n==='browR')return n
 if(n==='mouth'||n==='inside')return 'mouth'
 if(y<439&&y>355&&show.browL&&show.browR)return x<520?'browL':'browR'
 if(y>=439&&y<536&&show.left&&show.right)return x<525?'winkL':'winkR'
 if(y>525&&y<612&&(x<479||x>563))return x<525?'cheekL':'cheekR'
 if(y>=584&&y<=654&&x>452&&x<586)return 'mouth'
 return 'head'
}
function hint(n){
 if(hot===n)return
 hot=n
 $('hint').textContent=tips[n]||(show.panda?'摸摸头，或给熊猫送星星':'拖动手掌、膝盖或小腿')
}
function burst(x,y,count=9){
 for(let i=0;i<count;i++){let a=i*2*pi/count;particles.push({x,y,t:life,vx:cos(a)*78,vy:sin(a)*65-55})}
}
function pointer(e){
 const [x,y]=coords(e)
 if(drag){
  if(e.pointerId!==drag.id)return
  const dx=(x-drag.x)/k,dy=(y-drag.y)/k
  drag.path+=Math.hypot(dx-drag.dx,dy-drag.dy)
  drag.dx=dx;drag.dy=dy;drag.cx=x;drag.cy=y
  drag.moved ||= Math.hypot(x-drag.x,y-drag.y)>4*W/C.clientWidth
  if(focus==='move'){
   shiftX=drag.sx+dx;shiftY=drag.sy+dy
  }
  if(cat(focus,'crown','tuft','hair','lockL','lockR')&&drag.path>110){
   pet=1;drag.path=0;drag.stroked=true;burst(x,y,5)
  }
  if(focus==='star'){
   px=clamp(((x-ox)/k-530)/260,-1,1);py=clamp(((y-oy)/k-470)/310,-1,1)
   inside=true;trail.push({x,y});if(trail.length>13)trail.shift()
   caught=show.panda&&cat(pick(x,y),'earL','earR','panda','nearHand','farHand')
   $('hint').textContent=caught?'松开，把星星送给熊猫':'拖到熊猫身上再松手'
  }
  return
 }
 px=clamp((x-ox-k*528)/(k*440),-1,1);py=clamp((y-oy-k*495)/(k*550),-1,1);inside=true
 let n=pick(x,y)
 hint(n||(show.panda?'star':''));C.style.cursor=n==='move'?'move':n?'grab':show.panda?'crosshair':'default'
}
C.onpointermove=pointer
C.onpointerleave=()=>{if(!drag){inside=false;hint('')}}
C.onpointerdown=e=>{
 if(drag||hands.size||e.button!==0||!e.isPrimary||!k)return
 let [x,y]=coords(e),part=pick(x,y)||(show.panda?'star':'');if(!part)return
 if(e.shiftKey&&cat(part,'knee','shin','foot'))part='move'
 if(focus!==part)Object.assign(spring,{x:0,y:0,vx:0,vy:0})
 focus=part;hint(part);behavior.hold(part)
 C.setPointerCapture(e.pointerId)
 drag={x,y,cx:x,cy:y,id:e.pointerId,dx:0,dy:0,sx:shiftX,sy:shiftY,path:0,moved:false,downAt:e.timeStamp}
 C.style.cursor='grabbing';caught=false;pointer(e)
}
function finishDrag(e){
 if(!drag||e.pointerId!==drag.id)return
 if(e.type==='pointerup'){
  pointer(e)
  if(focus==='star'){
   burst(drag.cx,drag.cy,caught?17:8)
   if(caught){
    $('score').textContent=++stars;behavior.reply('panda')
    spendTime('gift')
   }
  }else if(!drag.moved){
   behavior.reply(focus)
   if(cat(focus,'panda','earL','earR','foot','crown'))burst(drag.cx,drag.cy,6)
  }else if(drag.stroked){
   behavior.reply('crown')
  }
  if(focus!=='star')touchMood(focus,drag,e)
 }
 behavior.release()
 drag=null;inside=false;trail=[];caught=false;hint('');C.style.cursor='grab'
}
C.onpointerup=C.onpointercancel=C.onlostpointercapture=finishDrag
window.addEventListener('blur',()=>{drag=null;inside=false;trail=[];caught=false;hint('');behavior.release();behavior.stopAuto()})
$('guide').onclick=()=>{$('guide').classList.toggle('active',guide=!guide);$('guide').setAttribute('aria-pressed',guide)}
$('homePos').onclick=()=>{shiftX=0;shiftY=0;setZoom(1)}
function drawFX(head,torso,toy,lower){
 careFX(head)
 const d=W/C.clientWidth
 ctx.save()
 function sparkle(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath()
  for(let i=0;i<10;i++){let a=pi*i/5-pi/2,R=i%2?r*.49:r;ctx.lineTo(x+cos(a)*R,y+sin(a)*R)}
  ctx.closePath();ctx.fill()
 }
 if(guide&&!drag){
  const dots=[[550,45,'wisp'],[531,147,'back'],[320,350,'fringeL'],[750,362,'fringeR'],[534,320,'bang'],[421,490,'left'],[647,510,'right'],[427,554,'face'],[627,567,'face'],[518,619,'mouth'],[603,837,'arm'],[0,0,'arm'],[0,0,'far'],[448,990,'waist'],[198,895,'panda'],[367,834,'panda'],[305,946,'panda'],[219,1289,'legs'],[515,1359,'legs'],[530,1266,'legs'],[766,1371,'legs']]
  for(let [x,y,n] of dots){
   if(!show[n]&&n!=='legs'&&n!=='waist'||n==='far'&&show.panda||n==='waist'&&show.panda)continue
   const [u,v]=n==='legs'?lower(x,y):n==='arm'&&!x?rigs.nearHand.pose.mark:n==='far'?rigs.farHand.pose.mark:n==='arm'||n==='waist'?torso(x,y):n==='panda'?toy(x,y):head(x,y)
   ctx.fillStyle='#526bbfbd';ctx.strokeStyle='white';ctx.lineWidth=d*1.6
   ctx.beginPath();ctx.arc(ox+u*k,oy+v*k,(4.5+sin(life*4)*.8)*d,0,pi*2);ctx.fill();ctx.stroke()
  }
 }
 particles=particles.filter(p=>life-p.t<.85)
 for(let p of particles){
  let t=life-p.t;ctx.globalAlpha=1-t/.85
  sparkle(p.x+p.vx*d*t,p.y+(p.vy*t+34*t*t)*d,(6-3*t)*d,'#ffaf48')
 }
 if(drag&&focus==='star'){
  for(let [i,p]of trail.entries()){ctx.globalAlpha=(i+1)/trail.length*.6;sparkle(p.x,p.y,(2+i*.65)*d,'#f3a442')}
  ctx.globalAlpha=1;ctx.shadowColor='#f8a62e';ctx.shadowBlur=15*d
  sparkle(drag.cx,drag.cy,(caught?23:17)*d,'#ffbf44');sparkle(drag.cx,drag.cy,10*d,'#fff3b6')
 }
 ctx.restore()
}

function seek(e){let r=L.getBoundingClientRect();T=clamp((e.clientX-r.x)/r.width)*8;applyKeys()}
L.onpointerdown=e=>{L.setPointerCapture(e.pointerId);moving=true;setPlay(false);seek(e)}
L.onpointermove=e=>{if(moving)seek(e)}
L.onpointerup=L.onpointercancel=()=>moving=false
function ease(t,a,b){let v=clamp((t-a)/(b-a));return v*v*(3-2*v)}
function pulse(t,a,b,c,d){return ease(t,a,b)*(1-ease(t,c,d))}
function motion(t){
 let s=$('preset').selectedIndex, wave=sin(t*pi/2),z=sin(t*pi/4),a=pulse(t,.55,2,3.5,5.5),b=pulse(t,1.2,2.3,4,5.2),c=pulse(t,4.5,5.7,6.2,7.9)
 return [[.06*z,.07*wave,.05*z,0,0,0],[.17*a,.76*a-.25*c,-.22*a,b,.1*b,.1*c],[-.32*b,.35*a,.46*a,b*.93,b,-.12*c],[.06*z,-.2*b,.95*b+.66*c,0,.22*a,.05*z],[-.48*a+.19*c,-.41*b,.2*c,.45*c,.12*b,.91*a-.56*c],[0,0,0,0,0,0]][s]}

const keys=[]
try{let saved=JSON.parse(localStorage.getItem('starryNap-v1')||'[]');if(Array.isArray(saved))keys.push(...saved)}catch{}
function persist(){try{localStorage.setItem('starryNap-v1',JSON.stringify(keys))}catch{}}

const keyIds=Object.keys(initial).filter(n=>initial[n]!==true)
function applyKeys(){
 if(!keys.length||$('preset').selectedIndex!==5)return
 let a=keys.filter(f=>f.at<=T).pop()||keys[0],b=keys.find(f=>f.at>T)||a,t=a===b?0:ease(T,a.at,b.at)
 for(let id of keyIds){let v=a[id]*(1-t)+b[id]*t;if(Math.abs(v-opt[id])>=.005)slider(id,v)}
}
$('addkey').onclick=()=>{
 setPlay(false)
 let at=Math.round(T*100)/100
 let i=keys.findIndex(f=>Math.abs(f.at-at)<.04)
 if(i>=0)keys.splice(i,1)
 keys.push({at,...opt});keys.sort((a,b)=>a.at-b.at);persist()
 $('preset').selectedIndex=5
 toast('已记录 '+at.toFixed(2)+' 秒 · 共 '+keys.length+' 帧')
}
$('clear').onclick=()=>{keys.length=0;persist();$('preset').selectedIndex=0;toast('已清空自定义动作')}
function pathValue(t,j){
 if($('preset').selectedIndex!==5)return motion(t)[j]+sin(t*pi/2+j)*.31
 if(!keys.length)return 0
 let a=keys.filter(f=>f.at<=t).pop()||keys[0],b=keys.find(f=>f.at>t)||a,f=a===b?0:ease(t,a.at,b.at),id=['lean','tilt','nod'][j]
 return a[id]*(1-f)+b[id]*f
}
function timeline(){
 let w=L.width,h=L.height;lc.clearRect(0,0,w,h);lc.fillStyle='#f4f6fb';lc.fillRect(0,h*.13,w,h*.56)
 lc.font=(h*.18)+'px monospace';for(let i=0;i<=8;i++){lc.fillStyle='#dce2ee';lc.fillRect(i*w/8,h*.1,1,h*.62);lc.fillStyle='#7b87a4';lc.fillText(i+'s',clamp(i*w/8-5,0,w-h*.25),h*.95)}
 for(let j=0;j<3;j++){lc.strokeStyle=['#7188bf','#cc92a0','#d6ae65'][j];lc.lineWidth=h*.023;lc.beginPath();for(let i=0;i<=128;i++){let t=i/16;lc.lineTo(w*i/128,h*(.32+j*.095-pathValue(t,j)*.21))}lc.stroke()}
 if($('preset').selectedIndex==5){lc.fillStyle='#c24e72';for(let f of keys){lc.save();lc.translate(f.at*w/8,h*.45);lc.rotate(pi/4);lc.fillRect(-h*.06,-h*.06,h*.12,h*.12);lc.restore()}}
 lc.fillStyle='#354976';lc.fillRect(w*T/8-1,h*.05,2,h*.68);lc.beginPath();lc.arc(w*T/8,h*.12,h*.065,0,pi*2);lc.fill()
 $('clock').textContent=T.toFixed(2)+' / 8s'
}
let gl=C.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true}),fb=gl?null:C.getContext('2d'),alpha,buf,uvBuf,idx
if(gl){
 const program=gl.createProgram()
 function shader(t,str){let s=gl.createShader(t);gl.shaderSource(s,str);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
 shader(gl.VERTEX_SHADER,'attribute vec2 p,uv;varying vec2 q;void main(){q=uv;gl_Position=vec4(p,0.,1.);}')
 shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D tex;uniform float a;varying vec2 q;void main(){gl_FragColor=texture2D(tex,q)*a;}')
 gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 alpha=gl.getUniformLocation(program,'a')
 const attrib=n=>{let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);let i=gl.getAttribLocation(program,n);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,2,gl.FLOAT,false,0,0);return b}
 buf=attrib('p');uvBuf=attrib('uv');idx=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx)
}
function add(n,img,x,y,w,h,step){
 let nx=Math.ceil(w/step),ny=Math.ceil(h/step),v=[],el=[],tex,mask
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
 v.push(i/nx,j/ny)
 if(i<nx&&j<ny){let a=j*(nx+1)+i,b=a+nx+1;el.push(a,a+1,b,b,b+1,a+1)}}
 if(gl){tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(let t of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,t,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)}
 let c=document.createElement('canvas');c.width=nx+1;c.height=ny+1;let cc=c.getContext('2d');cc.drawImage(img,0,0,c.width,c.height);mask=cc.getImageData(0,0,c.width,c.height).data
 c.width=w;c.height=h;cc.drawImage(img,0,0);let pixels=cc.getImageData(0,0,w,h).data.filter((v,i)=>i%4===3);assets[n]={pixels,img,x,y,w,h,uv:new Float32Array(v),pts:new Float32Array(v.length),indices:new Uint16Array(el),tex,mask}
}
function mark(n,x,y,w,h,d){let c=document.createElement('canvas');c.width=w*2;c.height=h*2;let q=c.getContext('2d');q.scale(2,2);d(q);add(n,c,x,y,w,h,10)}
function draw(n,fn,a=1){
 if(a<=.001)return; if(a>.18&&n!=='handShade'&&!n.endsWith('Band'))picked.unshift(n)
 let {img,x,y,w,h,uv,pts,indices,tex,mask}=assets[n]
 for(let i=0;i<uv.length;i+=2){let [u,v]=fn(x+uv[i]*w,y+uv[i+1]*h);pts[i]=(ox+k*u)*2/W-1;pts[i+1]=1-(oy+k*v)*2/H}
 if(gl){
 gl.uniform1f(alpha,a);gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,pts,gl.DYNAMIC_DRAW)
 gl.bindBuffer(gl.ARRAY_BUFFER,uvBuf);gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STREAM_DRAW)
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STREAM_DRAW);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
 }else{
 let [u,v]=fn(x+w/2,y+h/2),[xx,xy]=fn(x+w/2+20,y+h/2),[yx,yy]=fn(x+w/2,y+h/2+20)
 fb.save();fb.globalAlpha=a;fb.setTransform(k*(xx-u)/20,k*(xy-v)/20,k*(yx-u)/20,k*(yy-v)/20,ox+k*u,oy+k*v);fb.drawImage(img,-w/2,-h/2,w,h);fb.restore()
 }
 if(mesh){
 ctx.beginPath();ctx.strokeStyle=n=='bang'||(n=='arm'||n=='panda')&&focus=='panda'?'#c04972b0':'#3e669084';ctx.lineWidth=Math.max(.55,k)
 for(let i=0;i<indices.length;i+=3){let p=indices[i],q=indices[i+1],r=indices[i+2];if(mask[p*4+3]<65)continue;ctx.moveTo((1+pts[2*p])*W/2,(1-pts[2*p+1])*H/2);for(let t of [q,r,p])ctx.lineTo((1+pts[2*t])*W/2,(1-pts[2*t+1])*H/2)}ctx.stroke()}
}
// Bind pose coordinates in the original 1086 × 1448 artwork.
const rigs = {
 farHand:{socket:[467,805],start:[484,803],hinge:[392,951],wrist:[267,935],lap:[315,1121],upper:193,lower:164,angle:-.30,ids:['far','farFore','farGrip','farPalm','farSleeve']},
 nearHand:{socket:[607,805],start:[607,805],hinge:[491,1040],wrist:[315,1080],lap:[433,1176],upper:Math.hypot(116,235),lower:Math.hypot(176,40),angle:-.22,ids:['arm','fore','grip','palm','sleeve']}
}
const hands=new Map()
let lapTime=0
for(const rig of Object.values(rigs)){rig.dx=rig.dy=0}
function clearHands(){
 hands.clear()
 if(!drag)behavior.release()
 for(const rig of Object.values(rigs))rig.dx=rig.dy=0
}
function handDown(e){
 if(drag||e.button!==0)return
 const [x,y]=coords(e),id=pick(x,y)
 if(!rigs[id])return
 e.stopImmediatePropagation()
 if([...hands.values()].some(h=>h.id===id))return
 C.setPointerCapture(e.pointerId)
 hands.set(e.pointerId,{id,x,y,k,dx:0,dy:0,moved:false,downAt:e.timeStamp})
 behavior.hold(id)
 C.style.cursor='grabbing';hint(id)
}
function handMove(e){
 const h=hands.get(e.pointerId)
 if(!h)return
 e.stopImmediatePropagation()
 const [x,y]=coords(e)
 h.dx=(x-h.x)/h.k;h.dy=(y-h.y)/h.k
 h.moved ||= Math.hypot(x-h.x,y-h.y)>4*W/C.clientWidth
}
function handUp(e){
 const h=hands.get(e.pointerId)
 if(!h)return
 if(e.type==='pointerup')handMove(e)
 hands.delete(e.pointerId)
 e.stopImmediatePropagation()
 if(!hands.size){
  if(e.type==='pointerup')touchMood(h.id,h,e)
  if(e.type==='pointerup'&&!h.moved){behavior.reply(h.id);burst(h.x,h.y,5)}
  else behavior.release()
  C.style.cursor='grab';hint('')
 }
}
C.addEventListener('pointerdown',handDown,true)
C.addEventListener('pointermove',handMove,true)
for(const name of ['pointerup','pointercancel','lostpointercapture'])C.addEventListener(name,handUp,true)
window.addEventListener('blur',clearHands)
function bone(from,to,start,end){
 const ax=to[0]-from[0],ay=to[1]-from[1],bx=end[0]-start[0],by=end[1]-start[1]
 const len=Math.hypot(ax,ay),L=Math.hypot(bx,by)
 return (x,y)=>{
  x-=from[0];y-=from[1]
  const u=(x*ax+y*ay)/(len*len),v=(y*ax-x*ay)/(len*L)
  return [start[0]+u*bx-v*by,start[1]+u*by+v*bx]
 }
}
function solveArm(id,torso,lap,hx,hy,dt,lowerBody,lift){
 const r=rigs[id],far=id==='farHand'
 const input=[...hands.values()].find(h=>h.id===id)
 const approach=1-Math.exp(-dt*(input?25:13))
 const mix=(x,y,w)=>x+(y-x)*w
 for(const axis of ['dx','dy']){
  const v=input?input[axis]:lift*(axis==='dy'?-(32+65*lap):-22)
  const limit=axis==='dx'?(far?113:162):(far?155:186)
  r[axis]=mix(r[axis],limit*Math.tanh(v/limit),approach)
 }
 const S=torso(...r.socket)
 const home=torso(r.wrist[0]+hx,r.wrist[1]+hy)
 const rest=lowerBody(...r.lap)
 const tx=mix(home[0],rest[0],lap)+r.dx
 const ty=mix(home[1],rest[1],lap)+r.dy
 const a=r.upper,b=r.lower
 const direction=clamp(Math.atan2(Math.max(34,ty-S[1]),Math.min(-28,tx-S[0])),far?1.85:1.65,far?2.86:2.91)
 const len=clamp(Math.hypot(tx-S[0],ty-S[1]),Math.sqrt(a*a+b*b+2*a*b*Math.cos(2.17)),a+b-4)
 // The same elbow branch is used throughout the motion. No bone scales with pointer distance.
 const bend=Math.acos(clamp((a*a+len*len-b*b)/(2*a*len),-1,1))
 const theta=clamp(direction-bend,far?1.73:1.36,far?2.51:2.55)
 const elbow=[S[0]+a*cos(theta),S[1]+a*sin(theta)]
 const phi=theta+Math.acos(clamp((len*len-a*a-b*b)/(2*a*b),-1,1))
 const wrist=[elbow[0]+b*cos(phi),elbow[1]+b*sin(phi)]
 const rot=mix(0,r.angle,lap)+clamp((phi-mix(far?3.48:2.92,far?2.33:2.55,lap))*.54,-.38,.38)
 const hand=(x,y)=>[wrist[0]+(x-r.wrist[0])*cos(rot)-(y-r.wrist[1])*sin(rot),wrist[1]+(x-r.wrist[0])*sin(rot)+(y-r.wrist[1])*cos(rot)]
 r.pose={S,elbow,wrist,mark:hand(r.wrist[0]-50,r.wrist[1])}
 const [up,fore,grip,palm,sleeve]=r.ids
 const upper=bone(r.start,r.hinge,S,elbow),lower=bone(r.hinge,r.wrist,elbow,wrist)
 let cover=show[sleeve]?'Cut':''
 const shadow=lap*(1-ease(Math.hypot(r.dx,r.dy),1,62))
 if(shadow>.01)draw('handShade',(x,y)=>hand(r.wrist[0]+x-134,r.wrist[1]+y-18),shadow)
 draw(up+'Ink'+cover,upper);draw(fore+'Ink',lower)
 draw(up+cover,upper);draw(fore,lower)
 draw(lap>.42?palm:grip,hand)
 if(show[sleeve])draw(sleeve,upper)
}

function render(dt){
 if(!W||!H||!assets.inside)return;picked.length=0
 if(play){T+=dt*parseFloat($('speed').value);if(T>=8){if(loop)T%=8;else{T=8;setPlay(false)}}}
 if(play)applyKeys();if(gl){gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT)}else fb.clearRect(0,0,W,H)
 ctx.clearRect(0,0,W,H)
 k=Math.min(W/1070,H/1620)*zoom;ox=W*.5-547*k;oy=H*.5-714*k+Math.max(0,zoom-1)*300*k
 
 life+=dt;pet=Math.max(0,pet-dt*.78)
 const rangeX=Math.max(65,W/k/2-436),rangeY=Math.max(48,H/k/2-690)
 shiftX=clamp(shiftX,-rangeX,rangeX);shiftY=clamp(shiftY,-rangeY,rangeY)
 ox+=shiftX*k;oy+=shiftY*k
 S.style.setProperty('--ground',((ox+524*k)/W*100)+'%')
 S.style.setProperty('--bottom',(100-(oy+1416*k)/H*100)+'%')
 let [lean,tilt,nod,smile,hug,turn]=motion(T)
 const b=sin(T*pi/2)*opt.breath
 const state=updateBehavior(dt),pose=animatedPose(state,dt)
 const kind=state.mode==='reply'||(state.mode==='held'&&state.id!=='star')?state.id:'',t=state.time
 const tap=kind?pulse(t,0,.18,.65,1.62):0
 const response=(...ids)=>ids.includes(kind)?tap:0
 const petting=Math.max(sin(pi*pet),response('crown'))
 const action=state.mode==='care'?state.id:''
 const careTime=t,activeCare=pulse(careTime,0,.32,2.22,2.85)
 const snack=action==='feed'?activeCare:0,game=action==='play'?activeCare:0,resting=action==='nap'?activeCare:0
 const side=response('cheekR','lockR','earR')-response('cheekL','lockL','earL')
 lean+=pose.lean-.48*response('panda')+.31*response('move')+.24*side
 tilt+=pose.tilt+game*.31*sin(careTime*5)+resting*.33+.55*side+.43*response('body')
 nod+=pose.nod+resting*.84+snack*.18*sin(careTime*9)+response('head')*.64*sin(t*8)-response('tuft')*.45
 turn+=pose.turn+.68*response('body')+.55*side
 hug+=pose.hug
 smile+=pose.smile+game*.74+snack*.39
 
 const playful=response('cheekL','cheekR','panda','nearHand','foot','earL','earR')+.45*response('head','farHand','knee')
 autoX+=((inside&&opt.follow?px:0)-autoX)*(1-Math.exp(-dt*6));autoY+=((inside&&opt.follow?py:0)-autoY)*(1-Math.exp(-dt*6))
 // Saturate the gesture radially before applying a critically damped response.
 const s=spring,rx=drag?.dx||0,ry=drag?.dy||0
 const length=Math.hypot(rx,ry),gain=length>0?Math.tanh(length/73)/length:0
 const omega=drag?28:19,decay=Math.exp(-omega*dt)
 for(const dir of ['x','y']){
  let target=(dir==='x'?rx:ry)*gain,delta=s[dir]-target,v='v'+dir,dv=s[v]+omega*delta
  s[dir]=target+(delta+dv*dt)*decay
  s[v]=(s[v]-omega*dv*dt)*decay
 }
 const norm=Math.max(1,Math.hypot(s.x,s.y)),dx=s.x/norm,dy=s.y/norm
 const hair=focus==='hair',tuft=focus==='tuft',panda=focus==='panda',body=focus==='body',faceGrab=focus==='head'
 const cheek=cat(focus,'cheekL','cheekR'),gaze=cat(focus,'winkL','winkR')
 const pull=(...ids)=>ids.includes(focus)?Math.hypot(dx,dy):0
 const snuggle=response('panda')
 const footWave=pose.foot+response('foot')*sin(t*15)+game*.48*sin(careTime*10)
 const cheekTouch=pull('cheekL','cheekR')+response('cheekL','cheekR')
 const earTouch=pull('earL','earR')+response('earL','earR')
 lean=clamp(lean+opt.lean+.16*response('body')*sin(life*6),-1,1)
 tilt=clamp(tilt+opt.tilt+.12*autoX+.28*playful+.24*petting+(faceGrab?dx*.46:cheek?dx*.2:0),-1,1)
 turn=clamp(turn+opt.turn+autoX*.47+(faceGrab?dx*.53:0),-1,1)
 nod=clamp(nod+opt.nod+autoY*.23+(faceGrab?dy*.52:0)+.52*petting+.36*snuggle,-1,1)
 hug=show.panda?clamp(hug+opt.hug+snuggle):0
 smile=clamp(smile+opt.smile+playful*.95+petting+.4*cheekTouch)
 blush+=(clamp(cheekTouch+petting+snuggle*.6)-blush)*(1-Math.exp(-dt*6))
 // Fixed lower body. One rigid transform for shirt, neck and shoulder socket.
 const waist=clamp(.066*lean+(body ? .044 : faceGrab ? .009 : panda ? .006 : 0)*dx,-.084,.084)
 const c0=cos(waist),s0=sin(waist),rise=clamp(-5*b+(body?dy*7:0)-hug*2,-10,8)
 function torso(x,y){return [537+(x-537)*c0-(y-1178)*s0,1178+(x-537)*s0+(y-1178)*c0+rise]}
 // The toy moves with the forearm. Fade displacement to zero at the shoulder.
 const holdX=clamp(hug*8+(panda?dx*12:0),-12,15),holdY=clamp(-hug*11+(panda?dy*11:0),-15,10)
 function toy(x,y){
 let l=1-ease(Math.hypot(x-198,y-895),24,90),r=1-ease(Math.hypot(x-367,y-834),26,86)
 let w=l*(focus==='earL'?1:0)+r*(focus==='earR'?1:0)
 let wobble=sin(life*16)*(l*response('earL')+r*response('earR'))
 let roll=((panda?dx:0)*.038+response('panda')*sin(life*10)*.04)*(1-ease(y,882,1020))
 return torso(x+holdX-(y-944)*roll+dx*w*12+wobble*9,y+holdY+(x-304)*roll+dy*w*12+Math.abs(wobble)*6)
 }
 const ang=clamp(tilt*.118,-.134-waist,.134-waist),ca=cos(ang),sa=sin(ang)
 function head(x,y){
  const a=x-558+turn*(1-ease(Math.abs(x-540),35,375))*ease(y,170,480)*12
  const b=(y-678)*(1-nod*.012)
  return torso(558+ca*a-sa*b+turn*4,678+sa*a+ca*b+nod*6)
 }
 const wind=opt.hair*(sin(T*pi/2-.55)*4+sin(T*pi*1.5)*1.7-tilt*4+tap*6)
 function hairfn(x,y){
  let edge=Math.max(ease(Math.abs(x-540),222,385),1-ease(y,30,175))
  return head(x+edge*(wind+(focus==='crown'?dx*12:0)),y+edge*(wind*.3+(focus==='crown'?dy*8:0)))
 }
 function lower(x,y){
  // Move the folded leg as a unit. Weight falls to zero at the waistband and hip.
  const hip=ease(y,1065,1190)
  const knee=hip*(1-ease(x,245,645)),shin=ease(y,1210,1352)*ease(x,166,388)*(1-ease(x,645,890))
  const foot=ease(x,662,841)*ease(y,1244,1310)
  const drive=focus==='knee'?knee+.26*shin:focus==='shin'?shin+.22*knee:0
  const xMove=drive*dx*26+foot*(focus==='foot'?dx*12:0)-knee*response('knee')*19+shin*response('shin')*16
  const yMove=drive*dy*(dy>0?10:20)+foot*((focus==='foot'?dy*19:0)+footWave*15)-knee*response('knee')*9-shin*response('shin')*12
  return [x+xMove,y+yMove]
 }
 function cloth(x,y){
  const [u,v]=torso(x,y),w=1-ease(y,932,1017)
  const area=pulse(y,865,966,991,1032)*(1-ease(x,422,620))
  const wobble=focus==='waist'?dx*5.8:0
  const breath=-5.6*b-response('waist')*6
  return [x+(u-x)*w+area*(breath+wobble),y+(v-y)*w+area*((focus==='waist'?dy*4:0)-2.5*b)]
 }
 lapTime=clamp(lapTime+(show.panda?-1:1)*dt/.48)
 const lap=ease(lapTime,0,1)
 draw(show.legs?'legs':'shorts',lower)
 solveArm('farHand',torso,lap,holdX,holdY,dt,lower,pose.farHand+response('farHand')*(.7-.3*cos(t*12)))
 draw('neck',torso)
 draw(show.shirt?'shirt':'core',cloth)
 if(!show.shirt)draw(show.legs?'legsBand':'shortsBand',lower)
 if(show.panda){
  const visible=ease(1-lap,.47,.96)
  draw('panda',toy,visible)
  if(care.xp>=30&&care.wear)draw('pin',(x,y)=>toy(255+x,839+y),visible)
 }
 solveArm('nearHand',torso,lap,holdX,holdY,dt,lower,pose.nearHand+response('nearHand'))
 if(show.back)draw('back',hairfn)
 if(show.face){
  draw('face',(x,y)=>{
   let w=cheek?1-ease(Math.hypot(x-(focus==='cheekL'?407:646),y-562),10,108):0
   return head(x+dx*w*10,y+dy*w*8)
  })
  if(blush>.015)for(let x of [431,632])draw('rose',(u,v)=>head(x+u-65,(x<500?542:563)+v-29),blush*.65)
 }
 const shut=opt.blink?Math.max(pulse(T,1.53,1.62,1.67,1.81),pulse(T,5.41,5.5,5.56,5.71),pulse(T,5.84,5.91,5.96,6.09)):0
 let openness=opt.eye*(1-pose.shut)*(1-resting)*(1-shut)*(1-smile)*(1-($('preset').selectedIndex==3?clamp(nod*1.48):0))
 for(let [n,cx,cy,slope] of [['left',422,489,-.04],['right',646,511,.34]]){
 if(!show[n])continue
 let id=n==='left'?'winkL':'winkR'
 let lid=openness*(1-ease(response(id),.05,.38))
 let look=clamp(pose.look+autoX*(1-Math.abs(pose.look))+opt.look+turn*.35+(gaze?dx*1.2:0),-1,1)
 draw(n,(x,y)=>{let zone=clamp(1-((x-cx)/54)**4)*clamp(1-((y-cy)/22)**4)
 let mid=cy+10+slope*(x-cx)
 return head(x+zone*look*8,mid+(y-mid)*Math.max(.13,lid)+clamp(autoY+(gaze?dy:0),-1,1)*zone*4)},ease(lid,.08,.44))
 draw('shut',(x,y)=>head(cx+x-60,cy+9+(y-18)*(smile>.46?1:-.63)+slope*(x-60)),1-ease(lid,.08,.44))
 }
 for(let id of ['browL','browR'])if(show[id])draw(id,(x,y)=>head(x,y-opt.lift*14-smile*6+3*b+(focus===id?dy*15:0)-response(id)*16))
 let mouth=clamp(opt.open+pose.mouth+snack*(.18+.17*sin(12*careTime))+game*.36+playful*.17+response('mouth')*.8+.4*response('tuft')+(focus==='mouth'?Math.max(0,dy)*.94:0)+($('preset').selectedIndex==3?nod*.48:0)),grin=clamp(opt.grin+smile+(focus==='mouth'?-dy+dx*.65:0)+earTouch*.45,-1,1)
 if(show.mouth){
 if(mouth>.01)draw('inside',(x,y)=>head(x,618+(y-618)*mouth+grin*4-(x-516)**2*.005*grin),clamp(mouth*7))
 draw('mouth',(x,y)=>head(x,y+grin*(5-(x-516)**2*.011)-mouth*7),1-ease(mouth,.03,.24))
 }
 for(let [n,id] of [['fringeL','lockL'],['fringeR','lockR']]){
  if(show[n])draw(n,(x,y)=>{
   const w=ease(y,220,580),dir=n==='fringeL'?-1:1
   return head(x+w*(wind*.75+(focus===id?dx*17:0)+dir*response(id)*9),y+w*((focus===id?dy*11:0)+wind*.4))
  })
 }
 if(show.bang)draw('bang',(x,y)=>{let w=ease(y,204,550);return head(x+w*(clamp(wind+(hair?dx*20:0)+response('hair')*17,-23,23)),y+w*((hair?dy*9:0)+wind*.24))})
 if(show.wisp)draw('wisp',(x,y)=>{
  let w=1-ease(x,427,612)
  return head(x+w*(wind+(tuft?dx*24:0)),y+w*(wind*.65+(tuft?dy*14:0)+sin(life*14)*response('tuft')*9))
 })
 if(!exporting)drawFX(head,torso,toy,lower)
 timeline()
}
function frame(ms){if(window.captureMode)return;let dt=Math.min(.08,(ms-last)/1000);last=ms;render(dt);requestAnimationFrame(frame)}
let exporting=false
$('save').onclick=()=>{exporting=true;render(0);exporting=false;let out=document.createElement('canvas');out.width=W;out.height=H;let q=out.getContext('2d');q.drawImage(C,0,0);if(mesh)q.drawImage(N,0,0);let a=document.createElement('a');a.download='星眠-'+T.toFixed(2)+'.png';a.href=out.toDataURL();a.click();toast('已导出透明画面')}
async function start(){
 await Promise.all(Object.entries(art).map(async([n,[x,y,w,h,url]])=>{let im=new Image();im.src=url;await im.decode();add(n,im,x,y,w,h,['core','shirt'].includes(n)?10:['legs','shorts','face'].includes(n)?24:['panda','arm','far','sleeve','farSleeve','bang'].includes(n)?16:7)}))
 for(let n of ['arm','armInk','far','farInk','legs','shorts']){
   let {img,x,y,w,h}=assets[n],c=document.createElement('canvas')
   c.width=w;c.height=h;let q=c.getContext('2d')
   if(n==='legs'||n==='shorts'){
    const torso=assets.core
    q.drawImage(torso.img,torso.x-x,torso.y-y)
    q.globalCompositeOperation='source-in';q.drawImage(img,0,0)
    add(n+'Band',c,x,y,w,h,26)
   }else{
    q.drawImage(img,0,0);q.clearRect(0,0,w,(n.startsWith('far')?843:882)-y)
    add(n+'Cut',c,x,y,w,h,14)
   }
 }
 mark('handShade',0,0,180,80,q=>{
   q.scale(1,.44);let g=q.createRadialGradient(90,90,0,90,90,90)
   g.addColorStop(0,'#54344980');g.addColorStop(.58,'#553d5338');g.addColorStop(1,'#49324800')
   q.fillStyle=g;q.fillRect(0,0,180,180)
 })
 mark('pin',0,0,56,56,makeBadge)
 mark('rose',0,0,130,58,q=>{
   q.scale(1,.446);let g=q.createRadialGradient(65,65,0,65,65,64);g.addColorStop(0,'#fd7586bf');g.addColorStop(1,'#f9768000');q.fillStyle=g;q.fillRect(0,0,130,130)
 })
 mark('shut',0,0,120,36,q=>{q.fillStyle='#523539';q.beginPath();q.moveTo(5,24);q.quadraticCurveTo(57,-9,113,21);q.quadraticCurveTo(55,1,12,29);q.lineTo(4,28);q.fill()})
 mark('inside',475,600,82,54,q=>{q.lineWidth=3;q.strokeStyle='#714249';q.fillStyle='#874c54';q.beginPath();q.ellipse(41,21,32,16,.09,0,pi*2);q.fill();q.stroke();q.clip();q.fillStyle='#e38c8a';q.beginPath();q.ellipse(41,37,24,13,0,0,2*pi);q.fill()})
 $('toast').style.opacity=0;requestAnimationFrame(frame)
}
start().catch(e=>{console.error(e);toast('素材加载失败')})

