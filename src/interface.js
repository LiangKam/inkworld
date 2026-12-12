export const $=id=>document.getElementById(id)
const words={
  preface:['江南 · 第一卷','Jiangnan · Volume I'],
  title:['字里山河','Rivers in\nInk'],
  subtitle:['写下一个字，让墨迹长成水乡。\n乘一叶乌篷，走进自己的笔画。','Draw a word. Watch a river town rise from the ink, then sail through it.'],
  write:['提笔造境','Draw a world'],enter:['入城漫游','Explore'],
  gallery:['概念画册','Artbook'],copy:['复制这座城的链接','Copy a link to this town'],copied:['已复制，打开链接就能重游这一笔','Town link copied'],
  sound:['音乐开关','Toggle music'],orbit:['拖动环看 · 滚轮缩放','Drag to orbit · Scroll to zoom'],
  top:['俯瞰原字','View from above'],tilt:['立体视角','Tilt the view'],draw:['提笔造境','Draw in ink'],
  clear:['清空','Clear'],undo:['撤销上一笔','Undo stroke'],cancel:['返回','Back'],
  empty:['在此落笔','Draw here'],build:['墨化山河','Bring to life'],
  studioHint:['拖动滑杆改变笔触粗细，可写字，也可随手画。','Adjust the brush width with the slider. Write or sketch anything.'],
  return:['回望全城','Overview'],night:['切换晨昏','Change the light'],camera:['保存画面','Save view'],
  switch:['换一笔','Next stroke'],lamp:['放天灯','Lantern'],skip:['跳过运镜','Skip'],
  walk:['上岸','Go ashore'],boat:['乘船','Board'],trip:['顺流','Cruise'],stop:['停船','Stop'],
  limit:['笔迹太密了，试试少写几笔','Try a shorter drawing'],
  water:['水','Water'],mountain:['山','Mountain'],heart:['心','Heart'],stream:['游丝','Ribbon'],custom:['我的笔迹','My drawing'],
  walking:['WASD 行走　Shift 跑　拖动环顾　E 乘船　H 隐藏界面','WASD Walk   ·   Shift Run   ·   Drag to look   ·   E Board   ·   H Hide UI'],
  sailing:['W / S 划船　拖动环顾　空格 顺流　E 上岸　H 隐藏界面','W / S Row   ·   Drag to look   ·   Space Cruise   ·   E Go ashore   ·   H Hide UI'],
  noGPU:['需要支持 WebGL 2 的浏览器，请开启硬件加速后重试。','WebGL 2 is required. Enable graphics acceleration and reload.'],
  loading:['正在铺开画卷…','Unfolding the paper…'],
  lit:['一盏灯，寄向远山','A wish for the distant hills'],
  short:['这里无法上岸，请换个位置','No landing here. Try another spot.'],
  hidden:['按 H 恢复界面','Press H to show the controls'],
  failed:['生成遇到问题，请刷新后重试','Unable to build the town. Reload to retry.']
}
let en=!navigator.language.toLowerCase().startsWith('zh')
try{if(localStorage.inkLocale)en=localStorage.inkLocale==='en'}catch{}
export const t=k=>words[k][+en]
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
  play:'M6 4L20 12L6 20Z',stop:'M5 5H19V19H5Z',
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
  document.documentElement.lang=en?'en':'zh-Hans'
  for(const n of document.querySelectorAll('[data-i]'))n.textContent=t(n.dataset.i)
  for(const n of document.querySelectorAll('[data-tip]'))label(n,t(n.dataset.tip))
  $('waiting').textContent=t('loading')
  $('title').textContent=t('title')
  $('lang').textContent=en?'中文':'EN'
}
export function changeLang(){
  en=!en
  try{localStorage.inkLocale=en?'en':'zh'}catch{}
  translate()
}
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
  $('trip').querySelector('i').innerHTML=icon(town.driving?'stop':'play')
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
