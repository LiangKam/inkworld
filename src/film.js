// 只取 WebGL 最终画面与游戏内的音乐总线。界面、麦克风和系统声音均不进入视频。
function formats(audio) {
  const aac=audio?',mp4a.40.2':'',opus=audio?',opus':''
  return [
    'video/mp4;codecs=avc1.42E01F'+aac,
    'video/mp4',
    'video/webm;codecs=vp9'+opus,
    'video/webm;codecs=vp8'+opus,
    'video/webm'
  ].filter(type=>MediaRecorder.isTypeSupported(type))
}

export function canFilm() {
  return !!(globalThis.HTMLCanvasElement?.prototype.captureStream &&
    globalThis.MediaRecorder?.isTypeSupported && formats(false).length)
}

export function startFilm({canvas,sound,ratio=16/9,seconds=15,onProgress}) {
  if(!canFilm())throw new Error('MediaRecorder unavailable')
  if(!(ratio>=.5&&ratio<=2&&seconds>=1&&seconds<=180))throw new RangeError('Invalid movie dimensions or duration')
  const preview=document.createElement('canvas')
  const half=ratio===1?480:360
  const w=preview.width=2*Math.round(half*Math.max(1,ratio))
  const h=preview.height=2*Math.round(half*Math.max(1,1/ratio))
  const ctx=preview.getContext('2d',{alpha:false})
  if(!ctx)throw new Error('Canvas unavailable')
  ctx.imageSmoothingQuality='high'
  // 只有新帧才送编码器，避免捕获定时器与游戏帧彼此错过。
  const manual=!!globalThis.CanvasCaptureMediaStreamTrack?.prototype.requestFrame
  const stream=preview.captureStream(manual?0:30)
  const video=stream.getVideoTracks()[0]
  let audio,recorder
  try {
    if(!video)throw new Error('Video track unavailable')
    audio=sound?.filmAudio(seconds)
    if(audio)stream.addTrack(audio.track)
    // 声明支持的编码在部分移动设备上仍可能无法初始化，逐个尝试可用格式。
    for(const mimeType of formats(!!audio)) {
      try {
        recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:6500000,audioBitsPerSecond:160000})
        break
      }catch{}
    }
    if(!recorder)throw new Error('No available encoder')
  } catch(error) {
    video?.stop()
    audio?.close()
    throw error
  }
  const type=recorder.mimeType.split(';')[0]
  let resolve,reject,begin,next=0,timer,ending=false,done=false
  const chunks=[]
  const result=new Promise((ok,fail)=>{resolve=ok;reject=fail})
  function finish(blob,error) {
    if(done)return
    done=true
    clearTimeout(timer)
    document.removeEventListener('visibilitychange',visibility)
    window.removeEventListener('pagehide',cancel)
    recorder.onstop=recorder.onerror=recorder.ondataavailable=null
    if(recorder.state!=='inactive')recorder.stop()
    video.stop()
    audio?.close()
    chunks.length=0
    if(error)reject(error)
    else resolve(blob)
  }
  function cancel(){finish(null)}
  function visibility(){if(document.hidden)cancel()}
  function stop() {
    if(done||ending)return
    if(begin===undefined)return cancel()
    ending=true
    clearTimeout(timer)
    try {
      recorder.stop()
      timer=setTimeout(()=>finish(null,new Error('Video finalization timeout')),12000)
    } catch(error) {finish(null,error)}
  }
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  recorder.onerror=e=>finish(null,e.error||new Error('Encoding failed'))
  recorder.onstop=()=>{
    if(chunks.length)finish(new Blob(chunks,{type}))
    else finish(null,new Error('Empty video'))
  }
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',cancel)
  // 必须紧接渲染调用；WebGL 默认在交给合成器后清空后备缓冲。
  function frame(focusX=canvas.width/canvas.height<5/6?.5:.412,focusY=.555) {
    if(done||ending)return
    if(document.hidden)return cancel()
    const now=performance.now()
    const elapsed=begin===undefined?0:(now-begin)/1000
    if(elapsed>=seconds)return stop()
    if(elapsed+.001<next)return
    next=(Math.floor((elapsed+.001)*30)+1)/30
    try {
      const W=canvas.width,H=canvas.height
      const scale=Math.min(W/w,H/h),sw=w*scale,sh=h*scale
      const x=Math.max(0,Math.min(W-sw,focusX*W-sw*.5))
      const y=Math.max(0,Math.min(H-sh,focusY*H-sh*.5))
      if(manual)video.requestFrame()
      ctx.drawImage(canvas,x,y,sw,sh,0,0,w,h)
      if(begin===undefined) {
        recorder.start()
        begin=now
        timer=setTimeout(stop,seconds*1000)
      }
      onProgress?.(elapsed)
    }catch(error){finish(null,error)}
  }
  return {frame,preview,stop,cancel,result,type}
}
