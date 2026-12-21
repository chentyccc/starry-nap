const assert = require('node:assert/strict')
const {create,pose} = require('../behavior.js')
const context = {enabled:true, panda:true, feed:64, nap:58, play:72}
const b = create(()=>0)
const step = (seconds, changes) => b.tick(seconds,{...context,...changes})
assert.equal(step(2).mode,'idle')
assert.equal(step(1).id,'watch')
assert.equal(step(0,{enabled:false}).mode,'idle')
assert.equal(step(60,{enabled:false}).mode,'idle')
assert.equal(step(5).id,'cuddle')
b.hold('nearHand')
assert.equal(step(12).mode,'held')
assert(b.state.message)
assert.equal(step(.2,{dragging:true}).message,'')
assert.equal(step(.2).time,.2)
b.reply('nearHand')
assert.equal(b.state.time,.2)
b.release()
assert.equal(step(.3).id,'nearHand')
b.reply('winkL')
assert.equal(step(1.6).id,'winkL')
assert.equal(step(.3).mode,'idle')
b.care('nap')
assert.equal(step(2.8).mode,'care')
assert.equal(step(.2).mode,'idle')
b.hold('star')
b.release()
assert.equal(b.state.mode,'idle')

// Sweep a fixed set of tickets so all six choices and their constraints are exercised.
function sample(changes) {
  const counts = {}
  for(let i=0;i<100;i++){
    const machine = create(()=>i/100)
    const state = machine.tick(5,{...context,...changes})
    counts[state.id]=(counts[state.id]||0)+1
    const neutral=pose({mode:'idle'})
    assert(Object.values(pose(state)).every(v=>v===0))
    const moving=pose({...state,time:state.duration*.35})
    assert.notDeepEqual(moving,neutral)
    assert(Object.values(moving).every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
    assert(Object.values(pose({...state,time:state.duration})).every(v=>v===0))
    machine.tick(6,context)
    assert.notEqual(machine.tick(10,context).id,state.id)
  }
  return counts
}
const normal=sample({}), tired=sample({nap:10}), hungry=sample({feed:10}), free=sample({panda:false})
assert(tired.doze>normal.doze && !tired.sway)
assert(hungry.hungry && !normal.hungry)
assert(normal.cuddle && !normal.stretch && free.stretch && !free.cuddle)
assert(normal.sway > sample({play:20}).sway)
console.log('Behavior transitions and weighted choices passed.')
