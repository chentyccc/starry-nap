// Times are in seconds of foreground animation. Nothing here writes to the care journal.
const StarryBehavior = (() => {
  const actions = {
    watch:   [3.6, '那边好像有颗星星。'],
    cuddle:  [3.3, '熊猫也要抱抱。'],
    stretch: [3.4, '伸个懒腰～'],
    sway:    [3.2, '哼哼，哼哼哼♪'],
    doze:    [4.4, '让我眯一小会儿……'],
    hungry:  [2.8, '还有小饼干吗？']
  }
  const replies = {
    crown:'再摸摸头吧。', tuft:'呀，呆毛又翘起来了！', hair:'看得更清楚啦。',
    lockL:'左边的头发有点乱。', lockR:'右边也梳好啦。', head:'嗯？我在听。',
    winkL:'左眼眨一下！', winkR:'右眼也会眨！', browL:'咦？', browR:'嗯哼？',
    cheekL:'嘿嘿，有点痒。', cheekR:'被你发现我在笑了。', mouth:'啊——',
    body:'你在叫我吗？', waist:'一起深呼吸。', move:'坐这里好啦。',
    nearHand:'跟你击个掌！', farHand:'我也来挥挥手！',
    earL:'熊猫的左耳动啦！', earR:'熊猫的右耳也会动。', panda:'一起抱抱熊猫。',
    knee:'换个坐姿。', shin:'小腿伸一伸。', foot:'跟着节拍晃一晃！'
  }

  function create(random = Math.random) {
    let current, previous = '', wait
    function enter(mode, id = '', duration = Infinity, message = '') {
      current = { mode, id, duration, message, time: 0 }
    }
    function idle(first = false) {
      enter('idle')
      wait = first ? 2.5 + random()*1.5 : 4 + random()*5
    }
    function choose({ panda, nap, play, feed, calm=0, wonder=0, trust=0 }) {
      const options = [
        ['watch', wonder>=70 ? 7 : 3], [panda ? 'cuddle' : 'stretch', (play < 40 ? 5 : 3)+(panda&&trust>=65?4:0)],
        ['sway', nap < 25 ? 0 : play > 70 ? 4 : 1],
        ['doze', nap < 35 ? 10 : calm>=75 ? 3 : 1], ['hungry', feed < 35 ? 7 : 0]
      ].filter(([id, weight]) => weight && id !== previous)
      let ticket = random() * options.reduce((sum, [, weight]) => sum + weight, 0)
      const [id] = options.find(([, weight]) => (ticket -= weight) < 0)
      previous = id
      enter('auto', id, ...actions[id])
    }
    function tick(dt, context) {
      if (current.mode === 'auto' && !context.enabled) idle()
      if (current.mode === 'idle') {
        if (context.enabled && (wait -= dt) <= 0) choose(context)
      } else if (current.mode === 'held') {
        // Give a stationary press a head start. A drag uses only the physical rig.
        current.time = context.dragging ? 0 : Math.min(.38, current.time+dt)
        current.message = current.time >= .16 ? replies[current.id] || '' : ''
      } else {
        current.time += dt
        if (current.time >= current.duration) idle()
      }
      return current
    }
    idle(true)
    return {
      get state() { return current },
      tick,
      reset() { previous = ''; idle(true) },
      stopAuto() { if (current.mode === 'auto') idle() },
      cancelReply() { if (current.mode === 'reply') idle() },
      hold(id) { enter('held', id) },
      release() { if (current.mode === 'held') idle() },
      reply(id) {
        if (!replies[id]) return
        const held = current.mode === 'held' && current.id === id ? current.time : 0
        enter('reply', id, 1.8, replies[id])
        current.time = held
      },
      care(id) { enter('care', id, 2.9) }
    }
  }

  // Pose offsets only. The renderer still applies the same joint and expression limits.
  function pose({mode, id, time, duration}) {
    const p = {lean:0, tilt:0, turn:0, nod:0, smile:0, hug:0, look:0,
      shut:0, mouth:0, foot:0, nearHand:0, farHand:0}
    if (mode !== 'auto') return p
    const u = time / duration
    const smooth = x => { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x) }
    const w = smooth(u/.23) * smooth((1-u)/.26)
    const wave = Math.sin(4*Math.PI*u)
    switch (id) {
      case 'watch':
        p.look = w*(1-2*smooth((u-.37)/.16))
        p.turn = w*(1-2*smooth((u-.43)/.22))*.85
        p.tilt = p.turn*.66; p.lean = p.turn*.36; p.nod = -.46*w
        break
      case 'cuddle':
        p.hug = w; p.lean = -.62*w; p.tilt = -.47*w
        p.nod = .78*w; p.smile = .94*w; p.foot = .42*w*wave
        break
      case 'stretch':
        p.lean = .65*w; p.nod = -.8*w; p.shut = w
        p.nearHand = w; p.farHand = .86*w; p.mouth = .5*w
        break
      case 'sway':
        p.tilt = .73*w*wave; p.lean = .39*w*wave; p.smile = .82*w
        p.foot = .94*w*wave; p.mouth = w*(.34+.22*Math.sin(15*time))
        break
      case 'doze':
        p.shut = w; p.tilt = .52*w; p.nod = w*(.73-.24*wave)
        p.lean = -.27*w; p.mouth = w*.52*smooth((.65-u)/.24)
        break
      case 'hungry':
        p.look = .85*w; p.tilt = .75*w; p.nod = -.34*w
        p.mouth = w*(.35+.22*Math.sin(10*time))
        break
    }
    return p
  }
  return {create, pose}
})()
if (typeof module !== 'undefined') module.exports = StarryBehavior
