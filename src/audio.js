// 清商小景。音源、装饰音、空间响应均在本地合成，页面加载时不占用音频设备。
const scale = [50, 52, 54, 57, 59] // D 宫五声
const key = d => scale[(d % 5 + 5) % 5] + Math.floor(d / 5) * 12
const hz = n => 440 * 2 ** ((n - 69) / 12)
const clamp = n => Math.max(0, Math.min(n, 1))
const tau = Math.PI * 2
const motifs = [
  [5, null, 6, 8, null, 7],
  [4, 5, null, 6, null, null],
  [3, null, 4, 5, 6, null],
  [7, null, 8, 9, null, 8],
  [6, null, null, 5, 4, null],
  [8, null, 7, 5, null, null],
  [4, null, 3, 1, null, 3],
  [5, null, null, null, null, null]
]
const harmony = [
  [-5, -2, 2], [-6, -3, 0], [-8, -5, -1], [-7, -4, 0],
  [-9, -6, -2], [-8, -5, 3], [-7, -4, 1], [-5, -2, 2]
]
const cooldown = { ink: .115, city: 1, lamp: .3, step: .17, paddle: .36 }

function noiseSequence(seed) {
  let n = seed | 0
  return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296)
}

// 按小三度缓存拨弦音。各分音具有不同的微小失谐和衰减时间，余音比起音更柔和。
function stringSample(ctx, pitch) {
  const sr = 24000
  const f = hz(pitch)
  const sustain = 1.15 * (220 / f) ** .28
  const data = ctx.createBuffer(1, Math.ceil(sr * sustain * 4.1), sr)
  const wave = data.getChannelData(0)
  const spectrum = [.61, .281, .204, .079, .042, .064, .031, .014, .011]
  for (let k = 1; k <= spectrum.length; k++) {
    const partial = f * k * (1 + .000075 * (k ** 2 - 1))
    if (partial > 9100) break
    const step = tau * partial / sr
    const decay = Math.exp(-(1 + (k - 1) * .8) / (sr * sustain))
    let amp = spectrum[k - 1] / (1 + (partial / 3450) ** 2)
    const advance = 2 * Math.cos(step)
    let prev = -Math.sin(step), current = 0
    for (let n = 0; n < wave.length && amp > .00002; n++) {
      wave[n] += current * amp
      const next = current * advance - prev
      prev = current
      current = next
      amp *= decay
    }
  }
  for (let n = 0; n < wave.length; n++) {
    const t = n / sr
    const attack = Math.min(1, t * 214)
    const release = Math.min(1, (wave.length - n) / 8000)
    const beat = .84 + .16 * Math.cos(t * f * .009)
    wave[n] *= attack * release * beat
  }
  return data
}

function hall(ctx) {
  // 一段有限的双声道脉冲响应。卷积只处理乐器信号本身，空拍没有持续的噪声源。
  const data = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 2.18), ctx.sampleRate)
  const random = noiseSequence(1137)
  for (let channel = 0; channel < 2; channel++) {
    const wave = data.getChannelData(channel)
    let low = 0
    for (let i = 0; i < wave.length; i++) {
      const t = i / ctx.sampleRate
      low += .28 * (random() * 2 - 1 - low)
      wave[i] = low * clamp((t - .031) * 21) * Math.exp(-3.12 * t)
    }
  }
  return data
}

export class Sound {
  constructor() {
    this.ctx = null
    this.enabled = false
    this.samples = new Map()
    this.voices = new Set()
    this.last = {}
    this.night = this.motion = this.stroke = 0
    this.onBoat = false
    this.seed(0)
    this.visibility = () => this._gate()
  }

  _start() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Audio) return
    const c = this.ctx = new Audio()
    this.master = c.createGain()
    this.master.gain.value = 0
    this.mix = c.createGain()
    this.mix.gain.value = .87
    const limit = c.createDynamicsCompressor()
    limit.threshold.value = -13
    limit.knee.value = 8
    limit.ratio.value = 4
    limit.attack.value = .003
    limit.release.value = .29
    this.mix.connect(limit)
    const room = c.createConvolver()
    room.buffer = hall(c)
    const wet = c.createGain()
    wet.gain.value = .28
    this.mix.connect(room).connect(wet).connect(limit)
    limit.connect(this.master).connect(c.destination)
    this.flute = c.createPeriodicWave(
      new Float32Array(6), new Float32Array([0, 1, .185, .093, .034, .011]))
    document.addEventListener('visibilitychange', this.visibility)
  }

  _gate() {
    const c = this.ctx
    if (!c || c.state === 'closed') return
    const play = this.enabled && !document.hidden
    const now = c.currentTime
    clearTimeout(this.pause)
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setTargetAtTime(play ? .83 : 0, now, play ? .095 : .021)
    if (play) {
      if (c.state !== 'running') c.resume().catch(() => {})
      this.next = Math.max(this.next || 0, now + .045)
    } else {
      this.pause = setTimeout(() => {
        if (c.state === 'running' && (!this.enabled || document.hidden)) c.suspend().catch(() => {})
      }, 165)
    }
  }

  enable(enabled) {
    this.enabled = !!enabled
    if (this.enabled && !this.ctx) {
      try { this._start() } catch {
        this.dispose()
        return
      }
    }
    this._gate()
  }

  // 从游戏总线分出录音支路，首尾淡入淡出；耳机音量与其他应用的声音均不影响导出。
  filmAudio(seconds) {
    const c = this.ctx
    if (!this.enabled || !c?.createMediaStreamDestination) return null
    const output = c.createMediaStreamDestination()
    const track = output.stream.getAudioTracks()[0]
    const fade = c.createGain()
    const now = c.currentTime
    fade.gain.setValueAtTime(0, now)
    fade.gain.linearRampToValueAtTime(1, now + .09)
    fade.gain.setValueAtTime(1, now + seconds - .36)
    fade.gain.linearRampToValueAtTime(0, now + seconds - .04)
    const master = this.master
    master.connect(fade).connect(output)
    return { track, close() {
      master.disconnect(fade)
      fade.disconnect()
      track.stop()
    } }
  }

  seed(number) {
    const rng = noiseSequence(number)
    // 每幅字共享五声调式及收束句，笔迹种子决定问答顺序、装饰音、速度和主音。
    this.theme = [0, 1, 2, 3, 4, 5, 6, 7]
    for (let i = 5; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[this.theme[i], this.theme[j]] = [this.theme[j], this.theme[i]]
    }
    this.transpose = [0, -2, 3, 0, 2][Math.floor(rng() * 5)]
    this.interval = .336 + rng() * .055
    this.random = rng
    this.tick = this.stroke = 0
    this.next = (this.ctx?.currentTime || 0) + .34
  }

  _connect(source, out, pan) {
    const c = this.ctx
    const balance = c.createStereoPanner?.()
    if (balance) {
      balance.pan.value = pan
      out.connect(balance).connect(this.mix)
    } else out.connect(this.mix)
    this.voices.add(source)
    source.onended = () => {
      this.voices.delete(source)
      source.disconnect()
      out.disconnect()
      balance?.disconnect()
    }
  }

  _pluck(note, when, volume, pan = 0, duration = 0) {
    if (this.voices.size > 43) return
    const c = this.ctx
    const pitch = key(note) + this.transpose
    const base = Math.round(pitch / 3) * 3
    if (!this.samples.has(base)) this.samples.set(base, stringSample(c, base))
    const source = c.createBufferSource()
    source.buffer = this.samples.get(base)
    source.playbackRate.value = 2 ** ((pitch - base) / 12)
    const gain = c.createGain()
    gain.gain.value = volume
    if (duration) {
      gain.gain.setValueAtTime(volume, when)
      gain.gain.exponentialRampToValueAtTime(.0001, when + duration)
    }
    source.connect(gain)
    this._connect(source, gain, pan)
    source.start(when)
    if (duration) source.stop(when + duration + .01)
  }

  _flute(note, when, volume, pan, duration) {
    const c = this.ctx
    const source = c.createOscillator()
    source.setPeriodicWave(this.flute)
    source.frequency.value = hz(key(note) + this.transpose)
    const gain = c.createGain()
    gain.gain.setValueAtTime(0, when)
    gain.gain.linearRampToValueAtTime(volume, when + .21)
    gain.gain.linearRampToValueAtTime(volume * .77, when + duration * .7)
    gain.gain.exponentialRampToValueAtTime(.0001, when + duration + .55)
    // 笛音起句略低，随后以很小的幅度颤音。
    source.detune.setValueAtTime(-20, when)
    source.detune.linearRampToValueAtTime(0, when + .14)
    for (let dt = .18; dt < duration; dt += .046) {
      const cents = 5 * Math.sin(tau * dt * 4.7) * clamp(dt * 1.7)
      source.detune.linearRampToValueAtTime(cents, when + dt)
    }
    source.connect(gain)
    this._connect(source, gain, pan)
    source.start(when)
    source.stop(when + duration + .59)
  }

  note(type) {
    if (!this.enabled || !this.ctx || document.hidden || !Object.hasOwn(cooldown, type)) return
    const now = this.ctx.currentTime
    if (now - (this.last[type] ?? -20) < cooldown[type]) return
    this.last[type] = now
    const t = now + .014
    if (type === 'ink') {
      this._pluck([2, 3, 5, 6, 8, 5][this.stroke++ % 6], t, .157, .05, 1.03)
    } else if (type === 'city' || type === 'lamp') {
      const notes = type === 'city' ? [-2, 0, 3, 5, 7, 8, 10] : [5, 8, 10]
      notes.forEach((tone, i) => this._pluck(tone, t + i * .105, .184 - i * .012, -.4 + .15 * i))
    } else if (type === 'paddle') {
      this._pluck(-2, t, .058, -.31, .64)
      this._pluck(3, t + .084, .038, .1, .56)
    } else {
      this._pluck(-5, t, .043, 0, .21)
    }
  }

  _score(t) {
    const index = this.tick++
    const bar = Math.floor(index / 6)
    const eighth = index % 6
    const section = this.theme[bar % 8]
    const chord = harmony[section]
    const melody = motifs[section][eighth]
    const mellow = this.night * .55 + (this.onBoat ? .29 : 0)
    if (eighth === 0) {
      this._pluck(chord[0], t, .185, -.13)
      if (bar % 4 === 1 || bar % 4 === 2 || (mellow > .38 && bar % 4 === 0)) {
        this._flute(chord[2] + 5, t + .06, .062 + .036 * mellow, .28, this.interval * 5)
      }
    }
    if (eighth === 1 || eighth === 3 || (eighth === 5 && this.motion > .2)) {
      this._pluck(chord[eighth === 3 ? 2 : 1], t + .017, .093 + .022 * this.motion, -.35)
    }
    if (melody !== null) {
      const vol = (.246 - .051 * mellow) * (eighth % 3 ? .74 : 1)
      this._pluck(melody, t + .013, vol, .08)
      if (eighth === 0 && this.random() < .24) this._pluck(melody + 5, t + .136, .054, -.48)
    }
  }

  update(time = 0, night = 0, speed = 0, onBoat = false) {
    if (!this.enabled || !this.ctx || document.hidden || this.ctx.state !== 'running') return
    this.night = clamp(night)
    this.motion = clamp(speed / 5)
    this.onBoat = onBoat
    // 使用声卡时间提前排程。切后台恢复或丢帧时不补奏过期音符。
    const now = this.ctx.currentTime
    if (this.next < now) this.next = now + .023
    while (this.next < now + .27) {
      this._score(this.next)
      this.next += this.interval * (1 + .075 * this.night - .061 * this.motion + .018 * Math.sin(.63 * time))
    }
  }

  dispose() {
    clearTimeout(this.pause)
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.visibility)
    this.enabled = false
    if (this.ctx && this.ctx.state !== 'closed') this.ctx.close().catch(() => {})
    this.ctx = null
    this.voices.clear()
    this.samples.clear()
    this.next = 0
    this.last = {}
  }
}
