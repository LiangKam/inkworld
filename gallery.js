const plates = [
  {
    path: 'art/01-first-stroke.png',
    en: ['First Stroke', 'The brush is still touching the paper when the first boat slips into the ink. Beneath a red umbrella, a traveler follows the current.',
      'A calligraphy brush touches paper. A small wooden boat with a red umbrella floats in the jade river left by the brush.'],
    zh: ['落笔', '笔尖还没有离开宣纸，墨里就有了水声。一叶乌篷船载着撑红伞的旅人，沿着第一笔顺流而下。',
      '毛笔落在宣纸上，墨迹化作碧绿的河道，一叶乌篷船载着红伞从河面驶过。']
  },
  {
    path: 'art/02-unfolding.png',
    en: ['Paper Town', 'A torn edge curls up to form a bank. A little farther on, the folds turn into tiled roofs. The boat is about to pass under the first bridge.',
      'Layers of paper rise into mountains and whitewashed houses. The boat approaches a stone arch in the evening sun.'],
    zh: ['生城', '纸边一卷，成了岸。再往前，层层褶皱已经叠成了屋檐。小船就要穿过第一座石桥。',
      '纸张翻卷成山，白墙黛瓦沿河而建，夕阳下的小船正驶向石拱桥。']
  },
  {
    path: 'art/03-lantern-hour.png',
    en: ['Lantern Hour', 'On foot now, the traveler finds the bridge again. Lanterns flicker in its reflection. A few loose flecks of ink take flight as paper cranes.',
      'A traveler with a red umbrella pauses by a canal. Lanterns glow beneath tiled eaves and paper cranes fly toward a mountain pagoda.'],
    zh: ['入城', '天色渐蓝。旅人上岸，又见到了那座桥。桥洞和倒影合成一轮满月，檐角几滴墨化成纸鹤，飞向山里的灯火。',
      '旅人撑着红伞停在石板路上，桥边亮起灯笼，一群纸鹤飞向青山中的塔。']
  },
  {
    path: 'art/04-water.png',
    en: ['Water', 'From above, the canals trace 水, the Chinese character for water. Look closely at the central stroke. The red umbrella is still there.',
      'A town seen from above. Its canals and rows of lanterns form the Chinese character 水 on a sheet of paper.'],
    zh: ['回望', '从高处回望，河道连起街巷，整座城原来是一个「水」字。顺着中间那一竖找一找，红伞还在。',
      '鸟瞰宣纸上的整座小城，四笔河道与两岸的灯火组成汉字「水」。']
  }
]
const copy = {
  en: ['中文', 'Vol. 01 · 水', 'Original PNG', 'AI-generated concept art · INKWORLD', 'Previous artwork', 'Next artwork', 'Enlarge artwork', 'Close', 'Four scenes'],
  zh: ['English', '第一卷 · 水', '下载原图', '字里山河 · AI 生成概念图', '上一幅', '下一幅', '放大查看', '关闭', '四幅概念图']
}
const $ = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
let locale = navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
let active = 0
const chapters = plates.map((plate, i) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.scene = i
  const thumb = new Image()
  thumb.src = plate.path
  thumb.alt = ''
  thumb.fetchPriority = 'low'
  const label = document.createElement('span')
  const number = document.createElement('small')
  number.textContent = '0' + (i + 1)
  const title = document.createTextNode('')
  label.append(number, title)
  button.append(thumb, label)
  button.onclick = () => show(i)
  $('chapters').append(button)
  return {button, title}
})

// 画册和大图共用同一张原稿，切换语言时保留当前画面。
function show(index) {
  active = (index + plates.length) % plates.length
  const plate = plates[active]
  const altLocale = locale === 'zh' ? 'en' : 'zh'
  const [title, caption, alt] = plate[locale]
  $('title').textContent = title
  $('subtitle').lang = altLocale
  $('subtitle').textContent = plate[altLocale][0]
  $('caption').textContent = caption
  $('counter').textContent = '0' + (active + 1) + ' / 04'
  for (const img of [$('scene'), $('large')]) {
    img.alt = alt
    if (img.getAttribute('src') !== plate.path) img.src = plate.path
  }
  $('original').href = plate.path
  chapters.forEach(({button}, i) => button.setAttribute('aria-current', String(active === i)))
}
function translate() {
  document.documentElement.lang = locale === 'zh' ? 'zh-Hans' : 'en'
  const [language, volume, file, credit, ...labels] = copy[locale]
  $('lang').textContent = language
  $('game').textContent = locale === 'zh' ? '游玩' : 'Play'
  $('volume').textContent = volume
  $('original').firstElementChild.textContent = file
  $('credit').textContent = credit
  ;['prev','next','expand','close','chapters'].forEach((id, i) => $(id).setAttribute('aria-label', labels[i]))
  dialog.setAttribute('aria-label', labels[2])
  chapters.forEach(({button, title}, i) => {
    title.textContent = plates[i][locale][0]
    button.setAttribute('aria-label', (i + 1) + ' · ' + title.textContent)
  })
  show(active)
}
$('lang').onclick = () => {
  locale = locale === 'zh' ? 'en' : 'zh'
  translate()
}
$('prev').onclick = () => show(active - 1)
$('next').onclick = () => show(active + 1)
$('expand').onclick = () => dialog.showModal()
$('close').onclick = $('large').onclick = () => dialog.close()
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'ArrowRight') show(active + 1)
  if (e.key === 'ArrowLeft') show(active - 1)
})

// 只处理单指横向翻页，保留浏览器纵向滚动和双指缩放。
for (const img of [$('scene'), $('large')]) {
  let start
  img.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null
  }, {passive:true})
  img.addEventListener('touchend', e => {
    if (!start || e.touches.length) return
    const dx = e.changedTouches[0].clientX - start.clientX
    const dy = e.changedTouches[0].clientY - start.clientY
    start = null
    if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.6)) {
      if (e.cancelable) e.preventDefault()
      show(active + (dx < 0 ? 1 : -1))
    }
  }, {passive:false})
}
translate()
