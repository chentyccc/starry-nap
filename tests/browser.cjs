// Run with Playwright and a local Chrome installation.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')
const {pathToFileURL} = require('node:url')
const {resolve} = require('node:path')
const fs = require('node:fs')
const zones = {
  tuft:[550,45], crown:[531,147], lockL:[320,350], lockR:[750,362], hair:[534,320],
  winkL:[421,490], winkR:[647,510], cheekL:[427,554], cheekR:[627,567],
  browL:[416,400], browR:[646,418], head:[527,570], mouth:[518,619],
  body:[603,837], waist:[448,990], earL:[198,895], earR:[367,834], panda:[305,946],
  knee:[219,1289], shin:[515,1359], move:[530,1266], foot:[766,1371]
}
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:1360,height:920},hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href)
    await p.waitForFunction(()=>typeof k==='number'&&picked.length)
    await p.evaluate(()=>{
      window.captureMode=true
      window.at=([x,y])=>{
        const r=C.getBoundingClientRect()
        return [r.x+(ox+k*x)*r.width/W,r.y+(oy+k*y)*r.height/H]
      }
      behavior.reset()
      T=0
      render(0)
    })
    fs.mkdirSync('.checks',{recursive:true})
    const pos=point=>p.evaluate(point=>at(point),point)
    const step=seconds=>p.evaluate(dt=>{render(dt);return behavior.state},seconds)
    const photo=name=>p.screenshot({path:'.checks/'+name+'.png'})
    assert.equal((await step(4.1)).mode,'auto')
    await step(1.1)
    await photo('auto')
    const xp=await p.evaluate(()=>care.xp)
    await p.mouse.move(...await pos(zones.hair))
    await p.mouse.down()
    assert.equal((await step(5)).mode,'held')
    await p.mouse.up()
    assert.equal((await step(.2)).mode,'reply')
    await p.evaluate(()=>{setPlay(false);T=0;opt.hair=0;render(2)})
    const messages=new Set()
    async function tap(id,point,touch=false){
      const [x,y]=await pos(point)
      if(touch)await p.touchscreen.tap(x,y)
      else await p.mouse.click(x,y)
      const state=await step(.32)
      assert.equal(state.id,id,'tapped '+id+' got '+state.id)
      assert.equal(state.mode,'reply')
      assert(state.message && !messages.has(state.message))
      messages.add(state.message)
      if(id==='cheekR'||id==='nearHand')await photo(id)
      assert.equal((await step(2)).mode,'idle')
    }
    for(const [id,point] of Object.entries(zones))await tap(id,point)
    await p.evaluate(()=>$('noToy').click())
    await step(.6)
    for(const id of ['nearHand','farHand'])await tap(id,await p.evaluate(id=>rigs[id].pose.mark,id),true)
    assert.equal(messages.size,24)
    await p.mouse.click(...await pos([50,700]))
    assert.equal((await step(.1)).mode,'idle')
    await p.evaluate(()=>{setPlay(true);$('autonomy').click()})
    assert.equal((await step(10)).mode,'idle')
    await p.evaluate(()=>{$('autonomy').click();$('preset').selectedIndex=5})
    assert.equal((await step(10)).mode,'idle')
    await p.evaluate(()=>{$('preset').selectedIndex=0;$('tune').click()})
    assert.equal((await step(10)).mode,'idle')
    await p.evaluate(()=>$('reset').click())
    assert.equal((await step(4.1)).mode,'auto')
    assert.equal(await p.evaluate(()=>care.xp),xp)
    await p.evaluate(()=>$('journal').querySelector('[data-care="nap"]').click())
    assert.equal((await step(.7)).mode,'care')
    assert.equal((await step(3)).mode,'idle')
    await p.setViewportSize({width:390,height:844})
    await p.evaluate(()=>{resize();T=0;render(0)})
    await p.touchscreen.tap(...await pos(zones.crown))
    assert.equal((await step(.3)).id,'crown')
    await photo('touch')
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&gl&&gl.getError()===0))
    assert.deepEqual(errors,[])
    console.log(messages.size+' touch zones, autonomous interruption, care, editing and mobile WebGL passed.')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
