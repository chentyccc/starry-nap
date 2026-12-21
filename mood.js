const StarryMood = (() => {
  // Keep the existing play field so old saves retain their mood.
  const labels = {play:'开心', calm:'安心', wonder:'好奇', trust:'信赖'}
  const gallery = [
    {id:'cookie', title:'第一块留给你', line:'我偷偷挑了最像星星的那一块。', tip:'喂点心或逗他笑', needs:{play:80}},
    {id:'dream', title:'月亮值夜班', line:'熊猫说，今晚轮到月亮守着我们。', tip:'来回摸头、抱熊猫或小睡', needs:{calm:75}},
    {id:'kite', title:'追风的午后', line:'再放一点线，就能碰到云了吧？', tip:'拨呆毛、挥手或一起玩', needs:{wonder:70,play:75}},
    {id:'stars', title:'掌心的星河', line:'你送来的那颗星星，已经找到回家的路啦。', tip:'牵手、陪伴，再送一颗星星', needs:{trust:65,gifts:1}}
  ]
  const limit = n => Math.min(100,Math.max(0,n))
  function restore(care) {
    const defaults = {calm:38,wonder:25,trust:18,gifts:care.done.includes('gift')?1:0}
    for(const [key,value] of Object.entries(defaults)){
      care[key]=Number.isFinite(care[key])?limit(care[key]):value
    }
    care.album=gallery.filter(g=>Array.isArray(care.album)&&care.album.includes(g.id)).map(g=>g.id)
    return care
  }
  function unlock(care){
    const fresh=[]
    for(const g of gallery){
      if(!care.album.includes(g.id)&&Object.entries(g.needs).every(([k,n])=>Math.round(care[k])>=n)){
        care.album.push(g.id)
        fresh.push(g)
      }
    }
    return fresh
  }
  const effects = {
    feed:['分享点心',{play:10,trust:4}],
    play:['一起玩',{play:20,wonder:16,calm:-3}],
    nap:['小睡',{calm:20,trust:5,play:2}],
    gift:['送星星',{wonder:14,trust:12,play:6}],
    pet:['抚摸头发',{calm:14,trust:6}],
    crown:['摸摸头',{calm:8,trust:4}],
    hair:['整理头发',{calm:5,wonder:2}],
    tuft:['拨呆毛',{wonder:8,play:3}],
    wink:['眨眼游戏',{play:5,wonder:4}],
    brow:['做鬼脸',{wonder:5,play:3}],
    cheek:['逗他笑',{play:7,trust:2}],
    mouth:['学说话',{wonder:5,play:2}],
    head:['点点头',{trust:5,calm:3}],
    body:['打招呼',{trust:4,wonder:3}],
    nearHand:['击掌',{play:8,trust:3}],
    farHand:['挥挥手',{wonder:7,play:4}],
    wave:['牵手摇一摇',{trust:8,wonder:5}],
    hold:['静静陪伴',{trust:9,calm:6}],
    panda:['抱紧熊猫',{calm:9,trust:5}],
    ear:['捏熊猫耳朵',{wonder:8,play:4}],
    toy:['摇摇熊猫',{play:8,wonder:6}],
    foot:['打节拍',{play:5,wonder:2}],
    adjust:['调整坐姿',{calm:3}],
    explore:['跟着你看',{wonder:6,play:2}]
  }
  function gesture(id, moved, held, stroked){
    if(!id||id==='star'||id==='move')return null
    const group=id.replace(/[LR]$/,'')
    if(stroked)return 'pet'
    if(['knee','shin','waist'].includes(id))return 'adjust'
    if(moved){
      if(id.endsWith('Hand'))return 'wave'
      if(id==='panda'||group==='ear')return 'toy'
      if(['crown','hair','lock','tuft'].includes(group))return 'hair'
      return id==='foot'?'foot':'explore'
    }
    if(held&&['nearHand','farHand','panda','crown','head','body'].includes(id))return 'hold'
    return group==='lock'?'hair':group
  }
  function apply(care,key,now){
    if(!effects[key])return ''
    const [name,changes]=effects[key]
    const elapsed=now-care.lastFeelingAt
    const repeated=care.lastFeeling===key&&elapsed>=0
    if(key==='gift')care.gifts=Math.min(100,care.gifts+1)
    if(repeated&&elapsed<850)return name+' · 慢一点呀'
    const scale=repeated&&elapsed<6000 ? .5 : 1
    const results=[]
    for(const [k,points] of Object.entries(changes)){
      const before=Math.round(care[k])
      care[k]=limit(care[k]+Math.round(points*scale))
      const delta=Math.round(care[k])-before
      if(delta)results.push(labels[k]+(delta>0?'+':'')+delta)
    }
    care.lastFeeling=key
    care.lastFeelingAt=now
    return name+' · '+(results.join('  ')||'已经满啦')
  }
  function feeling(c){
    if(c.nap<25)return '困得眯眼'
    if(c.feed<25)return '肚子咕咕叫'
    if(c.trust>=65)return '很信赖你'
    if(c.calm>=75)return '安心自在'
    if(c.wonder>=70)return '满心好奇'
    if(c.play>=80)return '兴高采烈'
    return c.play<35?'想找人玩':'悠闲放松'
  }
  return {labels,gallery,restore,unlock,gesture,apply,feeling}
})()
if(typeof module!=='undefined')module.exports=StarryMood
