// 选单始终用每种语言自己的名称，浏览器语言不可用时仍然容易找到。
const languages = {
  'zh-Hans':'简体中文','zh-Hant':'繁體中文',en:'English',ja:'日本語',ko:'한국어',
  es:'Español',pt:'Português',fr:'Français',de:'Deutsch',it:'Italiano',ru:'Русский',id:'Bahasa Indonesia'
}

function browserLocale(preferences){
  for(const value of preferences){
    const tag=String(value).replaceAll('_','-').toLowerCase()
    const lang=tag.split('-')[0]
    if(lang==='zh'||lang==='cmn'||lang==='yue'){
      // 文字系统优先于地区，例如 zh-Hans-HK 表示在香港使用简体中文。
      if(/-hans(?:-|$)/.test(tag))return 'zh-Hans'
      return lang==='yue'||/-(hant|tw|hk|mo)(?:-|$)/.test(tag)?'zh-Hant':'zh-Hans'
    }
    if(lang==='in')return 'id'
    if(Object.hasOwn(languages,lang))return lang
  }
  return 'en'
}

// 画册可通过 file:// 双击打开，所有多语言文案随本地脚本加载。
const plates = [
  {
    'path': "art/01-first-stroke.png",
    'en': ["First Stroke","The brush is still touching the paper when the first boat slips into the ink. Beneath a red umbrella, a traveler follows the current.","A calligraphy brush touches paper. A small wooden boat with a red umbrella floats in the jade river left by the brush."],
    'zh-Hans': ["落笔","笔尖还没有离开宣纸，墨里就有了水声。一叶乌篷船载着撑红伞的旅人，沿着第一笔顺流而下。","毛笔落在宣纸上，墨迹化作碧绿的河道，一叶乌篷船载着红伞从河面驶过。"],
    'zh-Hant': ["落筆","筆尖還沒有離開宣紙，墨裡就有了水聲。一葉烏篷船載著撐紅傘的旅人，沿著第一筆順流而下。","毛筆落在宣紙上，墨跡化作碧綠的河道，一葉烏篷船載著紅傘駛過。"],
    'ja': ["最初の一筆","筆先が紙を離れる前に、墨の中から水音が聞こえる。赤い傘を差した旅人を乗せて、小舟が流れに沿って進む。","筆跡が翡翠色の川に変わり、赤い傘を乗せた舟が浮かぶ。"],
    'ko': ["첫 획","붓끝이 종이에서 떨어지기도 전에 먹물 속에서 물소리가 난다. 빨간 우산을 쓴 나그네가 배를 타고 첫 획을 따라 흐른다.","옥빛 강으로 변한 붓자국 위로 빨간 우산을 실은 배가 떠간다."],
    'es': ["Primer trazo","El pincel aún toca el papel cuando la primera barca se desliza por la tinta. Bajo un paraguas rojo, un viajero sigue la corriente.","Un pincel dibuja un río de jade. Flota una barca con un paraguas rojo."],
    'pt': ["Primeiro traço","O pincel ainda toca o papel quando o primeiro barco desliza pela tinta. Sob um guarda-chuva vermelho, um viajante segue a correnteza.","Um pincel traça um rio verde. Nele flutua um barco com um guarda-chuva vermelho."],
    'fr': ["Premier trait","Le pinceau touche encore le papier quand la première barque glisse sur l’encre. Sous une ombrelle rouge, un voyageur suit le courant.","Un pinceau trace une rivière de jade. Une barque y flotte sous une ombrelle rouge."],
    'de': ["Erster Strich","Der Pinsel berührt noch das Papier, da gleitet schon das erste Boot auf der Tusche dahin. Ein Reisender unter einem roten Schirm folgt der Strömung.","Aus dem Pinselstrich wird ein jadegrüner Fluss. Darauf schwimmt ein Boot mit einem roten Schirm."],
    'it': ["Primo tratto","Il pennello tocca ancora il foglio quando la prima barca scivola sull’inchiostro. Sotto un ombrello rosso, un viaggiatore segue la corrente.","Un pennello traccia un fiume di giada su cui galleggia una barca con un ombrello rosso."],
    'ru': ["Первый штрих","Кисть ещё касается бумаги, а по туши уже скользит первая лодка. Путник под красным зонтом плывёт по течению.","След кисти стал нефритовой рекой. По ней плывёт лодка с красным зонтом."],
    'id': ["Goresan awal","Kuas masih menyentuh kertas saat perahu pertama meluncur di atas tinta. Di bawah payung merah, seorang pengelana mengikuti arus.","Goresan kuas membentuk sungai hijau giok dengan perahu berpayung merah."]
  },
  {
    'path': "art/02-unfolding.png",
    'en': ["Paper Town","A torn edge curls up to form a bank. A little farther on, the folds turn into tiled roofs. The boat is about to pass under the first bridge.","Layers of paper rise into mountains and whitewashed houses. The boat approaches a stone arch in the evening sun."],
    'zh-Hans': ["生城","纸边一卷，成了岸。再往前，层层褶皱已经叠成了屋檐。小船就要穿过第一座石桥。","纸张翻卷成山，白墙黛瓦沿河而建，夕阳下的小船正驶向石拱桥。"],
    'zh-Hant': ["生城","紙邊一捲，成了岸。再往前，層層褶皺已經疊成了屋簷。小船就要穿過第一座石橋。","紙張翻捲成山，白牆黛瓦沿河而建，夕陽下的小船正駛向石拱橋。"],
    'ja': ["紙の町","紙の端がめくれて岸になる。その先では幾重もの折り目が瓦屋根に変わり、舟は最初の橋に近づく。","紙が山と白壁の家々に姿を変え、夕暮れの石橋に舟が向かう。"],
    'ko': ["종이 마을","종이 끝이 말려 강둑이 되고 겹겹이 접힌 자리는 기와지붕이 된다. 작은 배가 첫 돌다리로 다가간다.","종이가 산과 흰 집으로 변한다. 노을 속 배가 아치형 다리로 향한다."],
    'es': ["Pueblo de papel","Un borde de papel se curva y forma la orilla. Más allá, los pliegues se vuelven tejados de tejas. La barca llega al primer puente.","Montañas y casas blancas de papel. Una barca se acerca al arco de piedra al atardecer."],
    'pt': ["Vila de papel","A ponta do papel se enrola e vira margem. Mais adiante, as dobras se tornam telhados de barro. O barco chega à primeira ponte.","Montanhas e casas brancas de papel. O barco se aproxima do arco de pedra ao entardecer."],
    'fr': ["Village de papier","Le bord du papier se recourbe et devient une rive. Plus loin, des plis se changent en toits de tuiles. La barque approche du premier pont.","Montagnes et maisons blanches de papier. Au soleil couchant, la barque gagne l’arche de pierre."],
    'de': ["Papierstadt","Der Rand des Papiers rollt sich zum Ufer auf. Weiter vorn werden die Falten zu Ziegeldächern. Das Boot erreicht die erste Brücke.","Berge und weiße Häuser aus Papier. Ein Boot nähert sich im Abendlicht einem Steinbogen."],
    'it': ["Borgo di carta","Il bordo del foglio si arriccia e diventa riva. Più in là, le pieghe si trasformano in tetti di tegole. La barca arriva al primo ponte.","Monti e case bianche di carta. Al tramonto una barca si avvicina all’arco di pietra."],
    'ru': ["Город из бумаги","Край бумаги сворачивается и становится берегом. Чуть дальше складки превращаются в черепичные крыши. Лодка подходит к первому мосту.","Бумажные горы и белые дома. На закате лодка приближается к каменной арке."],
    'id': ["Kota kertas","Tepi kertas menggulung menjadi tepian sungai. Di kejauhan, lipatan menjelma atap genting. Perahu mendekati jembatan pertama.","Gunung dan rumah putih dari kertas. Perahu menuju lengkungan batu saat senja."]
  },
  {
    'path': "art/03-lantern-hour.png",
    'en': ["Lantern Hour","On foot now, the traveler finds the bridge again. Lanterns flicker in its reflection. A few loose flecks of ink take flight as paper cranes.","A traveler with a red umbrella pauses by a canal. Lanterns glow beneath tiled eaves and paper cranes fly toward a mountain pagoda."],
    'zh-Hans': ["入城","天色渐蓝。旅人上岸，又见到了那座桥。桥洞和倒影合成一轮满月，檐角几滴墨化成纸鹤，飞向山里的灯火。","旅人撑着红伞停在石板路上，桥边亮起灯笼，一群纸鹤飞向青山中的塔。"],
    'zh-Hant': ["入城","天色漸藍。旅人上岸，又見到了那座橋。橋洞和倒影合成一輪滿月，簷角幾滴墨化成紙鶴，飛向山裡的燈火。","旅人撐著紅傘停在石板路上，橋邊亮起燈籠，一群紙鶴飛向青山中的塔。"],
    'ja': ["灯がともる頃","舟を降りた旅人は再びあの橋に出会う。水面に灯が揺れ、墨のしずくが折り鶴となって舞い上がる。","赤い傘の旅人と軒先の提灯。折り鶴が山の塔へ飛ぶ。"],
    'ko': ["등불이 켜질 때","뭍에 오른 나그네는 그 다리를 다시 만난다. 물에 비친 등불이 흔들리고 먹방울이 종이학으로 날아오른다.","물가에 선 빨간 우산의 나그네와 등불. 종이학들이 산의 탑으로 날아간다."],
    'es': ["Los faroles","Ya en tierra, el viajero vuelve al puente. Tiemblan los faroles en su reflejo y unas gotas de tinta alzan el vuelo como grullas de papel.","Un viajero con paraguas rojo junto al canal iluminado. Las grullas vuelan hacia una pagoda."],
    'pt': ["Hora das luzes","Em terra, o viajante reencontra a ponte. As luzes das lanternas tremem no reflexo. Gotas de tinta voam como grous de papel.","Um viajante com guarda-chuva vermelho à beira do canal iluminado. Grous voam rumo ao pagode."],
    'fr': ["Les lanternes","À pied, le voyageur retrouve le pont. Les lanternes dansent dans son reflet. Des gouttes d’encre s’envolent en grues de papier.","Un voyageur à l’ombrelle rouge près du canal éclairé. Des grues volent vers une pagode."],
    'de': ["Laternen","An Land findet der Reisende die Brücke wieder. In ihrem Spiegelbild flackern Laternen. Tuschetropfen fliegen als Papierkraniche davon.","Ein Reisender mit rotem Schirm am beleuchteten Kanal. Kraniche fliegen zur Pagode."],
    'it': ["Lanterne","A terra il viaggiatore ritrova il ponte. Nel riflesso tremano le lanterne. Gocce d’inchiostro prendono il volo come gru di carta.","Un viaggiatore con un ombrello rosso accanto al canale illuminato. Gru in volo verso una pagoda."],
    'ru': ["Час фонарей","На берегу путник снова видит мост. В его отражении мерцают фонари. Капли туши взлетают бумажными журавлями.","Путник с красным зонтом у освещённого канала. Журавли летят к пагоде в горах."],
    'id': ["Kala lentera","Di darat, pengelana menemukan kembali jembatan itu. Cahaya lentera bergetar di pantulannya. Tetesan tinta terbang sebagai bangau kertas.","Pengelana berpayung merah di tepi kanal bercahaya. Bangau terbang ke pagoda di gunung."]
  },
  {
    'path': "art/04-water.png",
    'en': ["Water","From above, the canals trace 水, the Chinese character for water. Look closely at the central stroke. The red umbrella is still there.","A town seen from above. Its canals and rows of lanterns form the Chinese character 水 on a sheet of paper."],
    'zh-Hans': ["回望","从高处回望，河道连起街巷，整座城原来是一个「水」字。顺着中间那一竖找一找，红伞还在。","鸟瞰宣纸上的整座小城，四笔河道与两岸的灯火组成汉字「水」。"],
    'zh-Hant': ["回望","從高處回望，河道連起街巷，整座城原來是一個「水」字。順著中間那一豎找一找，紅傘還在。","鳥瞰宣紙上的整座小城，四筆河道與兩岸的燈火組成漢字「水」。"],
    'ja': ["水","上空から見ると、水路が「水」という字を描いている。真ん中の縦画をたどると、あの赤い傘が見える。","紙の上の町を真上から見た図。川と灯りが「水」の字を描く。"],
    'ko': ["물 수","하늘에서 보니 마을의 물길이 물 수(水) 자를 이룬다. 가운데 세로획을 따라가면 그 빨간 우산이 보인다.","위에서 본 종이 마을의 수로와 등불이 한자 水를 그린다."],
    'es': ["Agua","Desde arriba, los canales dibujan 水, el carácter chino que significa agua. Busca en el trazo central. El paraguas rojo sigue ahí.","Vista aérea del pueblo. Los canales y los faroles forman el carácter 水."],
    'pt': ["Água","Do alto, os canais desenham 水, o caractere chinês que significa água. Procure no traço central. O guarda-chuva vermelho continua lá.","Vista aérea da vila. Os canais e as lanternas formam o caractere 水."],
    'fr': ["L’eau","Vus du ciel, les canaux tracent 水, le caractère chinois qui signifie « eau ». Cherchez sur le trait central. L’ombrelle rouge est toujours là.","Vue aérienne du village dont les canaux et les lanternes dessinent le caractère 水."],
    'de': ["Wasser","Von oben zeichnen die Kanäle das chinesische Zeichen 水 für Wasser. Schau auf den mittleren Strich. Dort ist noch der rote Schirm.","Die Stadt von oben. Kanäle und Laternen bilden das Schriftzeichen 水."],
    'it': ["Acqua","Dall’alto i canali disegnano 水, il carattere cinese che significa acqua. Guarda il tratto centrale. L’ombrello rosso è ancora lì.","Vista aerea del borgo. I canali e le lanterne formano il carattere 水."],
    'ru': ["Вода","С высоты каналы складываются в китайский иероглиф 水 — «вода». На центральном штрихе всё ещё виден красный зонт.","Вид на город сверху. Каналы и фонари образуют иероглиф 水."],
    'id': ["Air","Dari atas, kanal membentuk aksara Mandarin 水 yang berarti air. Perhatikan goresan di tengah. Payung merah itu masih ada.","Kota dari atas. Kanal dan deretan lentera membentuk aksara 水."]
  }
]
// 语言、跟随浏览器、游玩、卷名、原图、署名，以及五个无障碍标签。
const copy = {
  'zh-Hans': ["语言","跟随浏览器","游玩","第一卷 · 水","下载原图","字里山河 · AI 生成概念图","上一幅","下一幅","放大查看","关闭","四幅概念图"],
  'en': ["Language","Use browser language","Play","Vol. 01 · 水","Original PNG","AI-generated concept art · INKWORLD","Previous artwork","Next artwork","Enlarge artwork","Close","Four scenes"],
  'zh-Hant': ["語言","依瀏覽器設定","遊玩","第一卷 · 水","下載原圖","字裡山河 · AI 生成概念圖","上一幅","下一幅","放大查看","關閉","四幅概念圖"],
  'ja': ["言語","ブラウザに合わせる","遊ぶ","第一巻 · 水","原寸 PNG","AI 生成コンセプト画 · INKWORLD","前の絵","次の絵","絵を拡大","閉じる","四つの風景"],
  'ko': ["언어","브라우저 언어 사용","시작","제1권 · 水","원본 PNG","AI로 제작한 콘셉트 아트 · INKWORLD","이전 그림","다음 그림","그림 확대","닫기","네 장면"],
  'es': ["Idioma","Idioma del navegador","Jugar","Tomo 01 · 水","PNG original","Arte conceptual generado por IA · INKWORLD","Obra anterior","Obra siguiente","Ampliar obra","Cerrar","Cuatro escenas"],
  'pt': ["Idioma","Idioma do navegador","Jogar","Vol. 01 · 水","PNG original","Arte conceitual gerada por IA · INKWORLD","Obra anterior","Próxima obra","Ampliar obra","Fechar","Quatro cenas"],
  'fr': ["Langue","Langue du navigateur","Jouer","Vol. 01 · 水","PNG original","Illustrations conceptuelles générées par IA · INKWORLD","Œuvre précédente","Œuvre suivante","Agrandir l’œuvre","Fermer","Quatre scènes"],
  'de': ["Sprache","Browsersprache","Spielen","Band 01 · 水","Original-PNG","KI-generierte Konzeptkunst · INKWORLD","Vorheriges Bild","Nächstes Bild","Bild vergrößern","Schließen","Vier Szenen"],
  'it': ["Lingua","Lingua del browser","Gioca","Vol. 01 · 水","PNG originale","Illustrazioni concettuali generate con IA · INKWORLD","Opera precedente","Opera successiva","Ingrandisci opera","Chiudi","Quattro scene"],
  'ru': ["Язык","Язык браузера","Играть","Свиток 01 · 水","Исходный PNG","Концепт-арт создан с помощью ИИ · INKWORLD","Предыдущая работа","Следующая работа","Увеличить картину","Закрыть","Четыре сцены"],
  'id': ["Bahasa","Bahasa peramban","Main","Jilid 01 · 水","PNG asli","Ilustrasi konsep buatan AI · INKWORLD","Karya sebelumnya","Karya berikutnya","Perbesar karya","Tutup","Empat adegan"]
}
const $ = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const picker = $('lang')
const auto = new Option('', 'auto')
picker.add(auto)
for (const [code, name] of Object.entries(languages)) {
  const option = new Option(name, code)
  option.lang = code
  picker.add(option)
}
function restore() {
  picker.value = 'auto'
  try {
    const saved = localStorage.getItem('inkLocale')
    if (saved === 'zh') picker.value = 'zh-Hans'
    else if (Object.hasOwn(languages, saved)) picker.value = saved
  } catch {}
}
restore()
let locale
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
  const altLocale = locale.startsWith('zh') ? 'en' : 'zh-Hans'
  const [title, caption, alt] = plate[locale]
  $('title').textContent = title
  document.title = 'INKWORLD · ' + title
  dialog.setAttribute('aria-label', title)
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
  const preferred = browserLocale([...(navigator.languages || []), navigator.language])
  locale = picker.value === 'auto' ? preferred : picker.value
  document.documentElement.lang = locale
  const [language, automatic, play, volume, file, credit, ...labels] = copy[locale]
  picker.setAttribute('aria-label', language)
  auto.textContent = automatic + ' · ' + languages[preferred]
  $('langCode').textContent = locale === 'zh-Hans' ? '简' : locale === 'zh-Hant' ? '繁' : locale.toUpperCase()
  $('game').textContent = play
  $('volume').textContent = volume
  $('original').firstElementChild.textContent = file
  $('credit').textContent = credit
  ;['prev','next','expand','close','chapters'].forEach((id, i) => $(id).setAttribute('aria-label', labels[i]))
  chapters.forEach(({button, title}, i) => {
    title.textContent = plates[i][locale][0]
    button.setAttribute('aria-label', (i + 1) + ' · ' + title.textContent)
  })
  show(active)
}
picker.onchange = () => {
  try {
    if (picker.value === 'auto') localStorage.removeItem('inkLocale')
    else localStorage.setItem('inkLocale', picker.value)
  } catch {}
  translate()
  picker.blur()
}
window.addEventListener('languagechange', translate)
window.addEventListener('storage', e => {
  if (e.key === 'inkLocale') { restore(); translate() }
})
$('prev').onclick = () => show(active - 1)
$('next').onclick = () => show(active + 1)
$('expand').onclick = () => dialog.showModal()
$('close').onclick = $('large').onclick = () => dialog.close()
document.addEventListener('keydown', e => {
  if (e.target === picker || e.ctrlKey || e.metaKey || e.altKey) return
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
