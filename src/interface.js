import {browserLocale,game,languages} from './locales.js'
import {creator} from './locales-creator.js'

export const $=id=>document.getElementById(id)
const picker=$('lang')
const automatic=new Option('', 'auto')
picker.add(automatic)
for(const [code,name] of Object.entries(languages)){
  const option=new Option(name,code)
  option.lang=code
  picker.add(option)
}
try{
  const saved=localStorage.getItem('inkLocale')
  // 兼容旧版中英文切换保存的 zh 值。
  if(saved==='zh')picker.value='zh-Hans'
  else if(Object.hasOwn(languages,saved))picker.value=saved
}catch{}

let active
export const locale=()=>active
export const t=k=>game[active]?.[k]??creator[active]?.[k]??game.en[k]??creator.en[k]??k
const icons={
  image:'M3 4H21V20H3Z M3 16L9 10L14 15L17 12L21 16 M15 8a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
  link:'M9 15L15 9M10 7L13 4A5 5 0 0 1 20 11L17 14M14 17L11 20A5 5 0 0 1 4 13L7 10',
  sound:'M9 18V5L20 3V16M9 18C9 22 2 23 2 19C2 16 7 15 9 17M20 16C20 20 13 21 13 17C13 14 18 13 20 15',
  mute:'M3 3L21 21 M9 15V10 M9 18C9 22 2 23 2 19C2 16 7 15 9 17 M9 5L20 3V14 M17 20Q12 21 14 17',
  brush:'M10 13Q19 1 22 2Q23 5 12 15L10 13ZM10 13C5 10 6 18 2 20C10 22 16 18 10 13 M13 10L15 12',
  boat:'M2 15H22L19 19H6ZM7 15Q7 7 12 7H16Q20 8 20 15M12 7Q16 8 16 15M4 21Q7 20 10 21T17 21T22 21M5 15V5M3 6H7',
  compass:'M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2ZM16 7L13.6 13.4L8 17L10 10.5Z',
  out:'M6 18L18 6H8 M18 6V16',
  move:'M12 2L9 5M12 2L15 5M12 2V22L9 19M12 22L15 19M2 12L5 9M2 12L5 15M2 12H22L19 9M22 12L19 15',
  back:'M21 12H3L10 5M3 12L10 19',right:'M3 12H21L14 5M21 12L14 19',
  bin:'M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
  undo:'M8 4L3 9L8 14M3 9H14C23 9 23 20 14 20H10',
  moon:'M20 14A9 9 0 0 1 10 3A9 9 0 1 0 20 14Z M17 3V9M14 6H20',
  sun:'M12 7A5 5 0 1 0 12 17A5 5 0 1 0 12 7M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
  camera:'M3 7H7L9 4H15L17 7H21V20H3ZM12 10A3.5 3.5 0 1 0 12 17A3.5 3.5 0 1 0 12 10Z',
  play:'M6 4L20 12L6 20Z',pause:'M7 5H9V19H7Z M15 5H17V19H15Z',stop:'M5 5H19V19H5Z',
  lamp:'M6 4Q12 1 18 4L16 16H8ZM12 18V22M9 18V20M15 18V20M9 16Q9 13 12 10Q15 13 15 16',
  walk:'M13 3A2 2 0 1 0 13 7A2 2 0 1 0 13 3ZM5 13L8 10L12 9L16 13H20M12 9L10 15L15 17L16 22M10 15L8 19L4 21',
  path:'M3 5C9 1 15 9 21 5M3 12C9 8 15 16 21 12M3 19C9 15 15 23 21 19',
  water:'M12 2Q12 9 12 20Q12 23 8 19M3 9L9 8Q7 14 2 17M19 5L13 11M12 8Q15 15 22 18',
  mountain:'M12 3V18M4 8L4 19L20 18M20 7V20',
  heart:'M12 20C8 17 0 12 3 6Q7 1 12 7Q18 1 21 6C24 12 16 17 12 20Z',
  stream:'M2 7C8 -1 16 15 21 6C21 -3 9 19 3 14C-1 6 16 24 22 17',
  custom:'M3 20L8 19L21 6L18 3L4 16ZM15 6L18 9'
}
export const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
for(const i of document.querySelectorAll('[data-icon]'))i.innerHTML=icon(i.dataset.icon)
for(const k of ['water','mountain','heart','stream','custom']){
  const b=document.createElement('button')
  b.dataset.tip=k;b.id=k;b.innerHTML=icon(k)
  $('examples').append(b)
}
const label=(node,value)=>{node.title=value;node.setAttribute('aria-label',value)}
export function translate(){
  const detected=browserLocale([...(navigator.languages||[]),navigator.language])
  active=picker.value==='auto'?detected:picker.value
  automatic.textContent=t('auto')+' · '+languages[detected]
  $('langCode').textContent=active==='zh-Hans'?'简':active==='zh-Hant'?'繁':active.toUpperCase()
  document.documentElement.lang=active
  document.title='INKWORLD · '+t('title').replaceAll('\n',' ')
  for(const n of document.querySelectorAll('[data-i]'))n.textContent=t(n.dataset.i)
  for(const n of document.querySelectorAll('[data-tip]'))label(n,t(n.dataset.tip))
  for(const n of document.querySelectorAll('[data-label]'))n.setAttribute('aria-label',t(n.dataset.label))
  for(const n of document.querySelectorAll('[data-placeholder]'))n.placeholder=t(n.dataset.placeholder)
  const seconds=new Intl.NumberFormat(active,{style:'unit',unit:'second',unitDisplay:'short'})
  for(const n of $('duration').options)n.textContent=seconds.format(Number(n.value))
  label($('width'),t('brushWidth'))
  $('world').setAttribute('aria-label',t('world'))
  $('ink').setAttribute('aria-label',t('empty'))
  $('loading').querySelector('a').textContent=t('gallery')
  $('waiting').textContent=t('loading')
  $('title').textContent=t('title')
}
export function changeLang(){
  try{
    if(picker.value==='auto')localStorage.removeItem('inkLocale')
    else localStorage.setItem('inkLocale',picker.value)
  }catch{}
  translate()
}
// 只有跟随浏览器时才响应系统语言调整，不覆盖玩家手动选择。
window.addEventListener('languagechange',()=>{
  if(picker.value==='auto')picker.dispatchEvent(new Event('change'))
})
let timer
export function notify(key){
  $('notice').textContent=t(key)
  $('notice').classList.add('visible')
  clearTimeout(timer)
  timer=setTimeout(()=>$('notice').classList.remove('visible'),1950)
}
export function updateUI(town,key,custom,sound,night,top){
  for(const b of $('examples').children)b.setAttribute('aria-pressed',String(b.id===key))
  $('custom').hidden=!custom
  $('switch').hidden=!town.onBoat||town.map.lines.length<2
  $('trip').hidden=!town.onBoat
  $('trip').querySelector('span').textContent=t(town.driving?'stop':'trip')
  $('trip').querySelector('i').innerHTML=icon(town.driving?'pause':'play')
  $('step').classList.toggle('primary',!town.onBoat)
  $('step').querySelector('span').textContent=t(town.onBoat?'walk':'boat')
  $('step').querySelector('i').innerHTML=icon(town.onBoat?'walk':'boat')
  $('instructions').textContent=t(town.onBoat?'sailing':'walking')
  $('sound').innerHTML=icon(sound?'sound':'mute')
  $('sound').setAttribute('aria-pressed',String(sound))
  $('night').innerHTML=icon(night?'sun':'moon')
  $('overhead').querySelector('span').textContent=t(top?'tilt':'top')
  label($('overhead'),t(top?'tilt':'top'))
}
translate()
