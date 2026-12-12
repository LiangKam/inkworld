import {$,t,icon,notify} from './interface.js'
import {collection,keep,forget,shareURL,sourceFile,readFile,inkMark,parseWork,seasonNames} from './work.js'
import {canFilm} from './film.js'

export function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function filename(work){
  const title=work.title.replace(/[\\/:*?"<>|]/g,'-')
  return 'inkworld-'+(title||Date.now())
}
const displayName=w=>w.title||t(w.ink.startsWith('ink=')?'custom':w.ink)
const captions={publish:'create',library:'works',movie:'film',screening:'filmReady'}
const formats={wide:16/9,tall:9/16,square:1}
const dialog=$('edition')
const player=$('result')

// 画卷、影片和交互链接都从同一份已校验的作品数据生成。
export function editor(app){
  let ratio=innerWidth<innerHeight?9/16:16/9,videoFile
  const message=key=>{$('feedback').textContent=key?t(key):''}
  function page(id){
    for(const section of Object.keys(captions))$(section).hidden=section!==id
    $('editionTitle').textContent=t(captions[id])
    $('editionBack').hidden=id==='publish'||id==='library'
    message()
    if(!dialog.open){
      app.pause()
      dialog.showModal()
    }
    dialog.scrollTop=0
    $('editionClose').focus({preventScroll:true})
  }
  function releaseFilm(){
    if(!videoFile)return
    player.pause()
    URL.revokeObjectURL(player.src)
    player.removeAttribute('src')
    player.load()
    videoFile=null
    app.resumeMusic()
  }
  const close=()=>{releaseFilm();dialog.close()}
  dialog.addEventListener('cancel',releaseFilm)
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
  })
  $('editionClose').onclick=close
  $('editionBack').onclick=()=>{releaseFilm();page('publish')}
  function openShare(){
    const current=app.current()
    $('workName').value=current.title
    $('author').value=current.artist
    $('linkText').hidden=true
    $('send').hidden=!navigator.share
    inkMark($('imprint'),current)
    markSeason(current.season)
    page('publish')
  }
  function current(){
    return parseWork({...app.current(),title:$('workName').value,artist:$('author').value})
  }
  function edit(){
    $('linkText').hidden=true
    message()
    app.identify(current())
  }
  function markSeason(i){
    Array.from($('seasons').children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
  }
  $('share').onclick=openShare
  $('workName').oninput=$('author').oninput=edit
  Array.from($('seasons').children).forEach((btn,i)=>btn.onclick=()=>{
    app.season(i);markSeason(i);edit()
  })
  $('save').onclick=()=>{
    try{keep(current());message('saved')}catch{message('storageError')}
  }
  $('project').onclick=()=>{
    const work=current()
    download(sourceFile(work),filename(work)+'.inkworld.json')
  }
  $('photo').onclick=async()=>{
    const work=current()
    try{download(await app.photo(work),filename(work)+'.png')}catch{message('failed')}
  }
  $('remix').onclick=()=>app.remix(current())
  $('copy').onclick=async()=>{
    const url=shareURL(current())
    try{await navigator.clipboard.writeText(url);message('copied')}
    catch{
      const input=$('linkText')
      input.value=url;input.hidden=false;input.focus();input.select()
      message('shareHelp')
    }
  }
  $('send').onclick=async()=>{
    const work=current()
    try{await navigator.share({title:displayName(work),text:t('shareHelp'),url:shareURL(work)})}
    catch(e){if(e.name!=='AbortError')$('copy').click()}
  }
  function load(item){
    try{app.load(item);close()}
    catch{message('badFile')}
  }
  $('works').onclick=library
  function library(){
    page('library')
    const shelf=$('shelf')
    shelf.replaceChildren()
    let entries
    try{entries=collection()}catch{message('storageError');return}
    if(!entries.length)shelf.textContent=t('noWorks')
    for(const row of entries){
      const work=row.item,el=document.createElement('div')
      el.className='workRow'
      const button=(label,action,symbol)=>{
        const b=document.createElement('button')
        b.title=t(label)
        b.setAttribute('aria-label',t(label)+' · '+displayName(work))
        if(symbol)b.innerHTML=icon(symbol)
        b.onclick=action
        el.append(b)
        return b
      }
      const open=button('load',()=>load(work))
      const swatch=document.createElement('canvas')
      swatch.width=swatch.height=108
      inkMark(swatch,work)
      const name=document.createElement('span'),by=document.createElement('small')
      name.textContent=displayName(work)
      by.textContent=[work.artist,t(seasonNames[work.season]),new Date(row.date).toLocaleDateString(document.documentElement.lang)].filter(Boolean).join(' · ')
      name.append(by);open.append(swatch,name)
      button('remix',()=>app.remix(work),'brush')
      button('remove',()=>{
        if(!confirm(t('removeAsk')))return
        try{forget(row.key);library()}catch{message('storageError')}
      },'bin')
      shelf.append(el)
    }
  }
  $('import').onclick=()=>$('file').click()
  $('file').onchange=async e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    try{load(await readFile(file))}catch{message('badFile')}
  }

  function format(next){
    ratio=next
    for(const b of $('formats').children)b.setAttribute('aria-pressed',String(formats[b.dataset.format]===ratio))
  }
  for(const b of $('formats').children)b.onclick=()=>format(formats[b.dataset.format])
  function setup(){
    releaseFilm()
    format(ratio)
    page('movie')
    const supported=canFilm()
    $('filmStart').disabled=!supported
    $('movieNote').textContent=t(supported?'filmHelp':'unavailable')
  }
  $('film').onclick=()=>{$('music').checked=app.musicDefault();setup()}
  $('again').onclick=setup
  $('filmStart').onclick=async()=>{
    const work=current()
    close()
    const seconds=Number($('duration').value)
    const clock=$('elapsed')
    const onProgress=x=>{
      const text='0:'+String(Math.floor(x)).padStart(2,'0')+' / 0:'+seconds
      if(clock.textContent!==text)clock.textContent=text
      $('filmStop').disabled=x<.5
    }
    onProgress(0)
    let file
    try{
      const blob=await app.film({ratio,seconds,music:$('music').checked,onProgress})
      if(!blob)return notify('interrupted')
      const ext=blob.type.startsWith('video/mp4')?'.mp4':'.webm'
      file=new File([blob],filename(work)+ext,{type:blob.type})
    }catch(e){
      console.error(e)
      setup();message('filmError');return
    }
    videoFile=file
    page('screening')
    app.pauseMusic()
    player.src=URL.createObjectURL(file)
    $('sendFilm').hidden=!navigator.share||!navigator.canShare?.({files:[file]})
  }
  $('download').onclick=()=>download(videoFile,videoFile.name)
  $('sendFilm').onclick=async()=>{
    try{await navigator.share({files:[videoFile],title:displayName(current())})}
    catch(e){if(e.name!=='AbortError')message('filmError')}
  }
  return {close}
}
