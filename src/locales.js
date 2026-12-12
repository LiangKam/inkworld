// 选单始终用每种语言自己的名称，浏览器语言不可用时仍然容易找到。
export const languages = {
  'zh-Hans':'简体中文','zh-Hant':'繁體中文',en:'English',ja:'日本語',ko:'한국어',
  es:'Español',pt:'Português',fr:'Français',de:'Deutsch',it:'Italiano',ru:'Русский',id:'Bahasa Indonesia'
}

export function browserLocale(preferences){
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

export const game = {
  'zh-Hans':{
    language:'语言',auto:'跟随浏览器',world:'江南水乡三维场景',brushWidth:'笔触粗细',
    preface:'江南 · 第一卷',title:'字里山河',subtitle:'写下名字，或随手画几笔。\n乘一叶乌篷，走进水墨江南。',
    write:'提笔造境',enter:'入城漫游',gallery:'概念画册',copy:'复制这座城的链接',copied:'已复制，打开链接就能重游这一笔',
    sound:'音乐开关',orbit:'拖动环看 · 滚轮缩放',top:'俯瞰原字',tilt:'立体视角',
    draw:'提笔造境',clear:'清空',undo:'撤销上一笔',cancel:'返回',empty:'在此落笔',build:'墨化山河',
    studioHint:'滑动调节笔触粗细。每一笔墨迹都会化作一条河。',
    return:'回望全城',night:'切换晨昏',camera:'保存画面',switch:'换一笔',lamp:'放天灯',skip:'跳过运镜',
    walk:'上岸',boat:'乘船',trip:'继续',stop:'暂停',limit:'笔迹太密了，试试少写几笔',
    water:'水',mountain:'山',heart:'心',stream:'游丝',custom:'我的笔迹',
    walking:'WASD 行走　Shift 跑　拖动环顾　E 乘船　H 隐藏界面',
    sailing:'W / S 划船　拖动环顾　空格 暂停或继续　E 上岸　H 隐藏界面',
    noGPU:'需要支持 WebGL 2 的浏览器，请开启硬件加速后重试。',loading:'正在铺开画卷…',
    lit:'一盏灯，寄向远山',short:'这里无法上岸，请换个位置',hidden:'按 H 恢复界面',failed:'生成遇到问题，请刷新后重试'
  },
  'zh-Hant':{
    language:'語言',auto:'依瀏覽器設定',world:'江南水鄉立體場景',brushWidth:'筆觸粗細',
    preface:'江南 · 第一卷',title:'字裡山河',subtitle:'寫下名字，或隨手畫幾筆。\n乘一葉烏篷，走進水墨江南。',
    write:'提筆造境',enter:'入城漫遊',gallery:'概念畫冊',copy:'複製這座城的連結',copied:'已複製連結，隨時可以重遊這座城',
    sound:'音樂開關',orbit:'拖曳環顧 · 滾輪縮放',top:'俯瞰原字',tilt:'立體視角',
    draw:'提筆造境',clear:'清空',undo:'復原上一筆',cancel:'返回',empty:'在此落筆',build:'墨化山河',
    studioHint:'滑動調整筆觸粗細。每一筆墨跡都會化作一條河。',
    return:'回望全城',night:'切換晨昏',camera:'儲存畫面',switch:'換一筆',lamp:'放天燈',skip:'略過運鏡',
    walk:'上岸',boat:'乘船',trip:'繼續',stop:'暫停',limit:'筆跡太密了，試試少寫幾筆',
    water:'水',mountain:'山',heart:'心',stream:'遊絲',custom:'我的筆跡',
    walking:'WASD 行走　Shift 跑　拖曳環顧　E 乘船　H 隱藏介面',
    sailing:'W / S 划船　拖曳環顧　空白鍵 暫停或繼續　E 上岸　H 隱藏介面',
    noGPU:'瀏覽器須支援 WebGL 2，請開啟硬體加速後重試。',loading:'正在鋪開畫卷…',
    lit:'一盞燈，寄向遠山',short:'此處無法上岸，請換個位置',hidden:'按 H 顯示介面',failed:'無法生成水鄉，請重新整理頁面。'
  },
  en:{
    language:'Language',auto:'Use browser language',world:'3D river town in Jiangnan',brushWidth:'Brush width',
    preface:'Jiangnan · Volume I',title:'Rivers in\nInk',subtitle:'Write your name or sketch a shape. Sail through a Chinese ink painting as your strokes turn into canals.',
    write:'Draw a world',enter:'Explore',gallery:'Artbook',copy:'Copy a link to this town',copied:'Town link copied',
    sound:'Toggle music',orbit:'Drag to orbit · Scroll to zoom',top:'View from above',tilt:'Tilt the view',
    draw:'Draw in ink',clear:'Clear',undo:'Undo stroke',cancel:'Back',empty:'Draw here',build:'Bring to life',
    studioHint:'Use the slider to adjust the brush width. Each stroke becomes a river.',
    return:'Overview',night:'Change the light',camera:'Save view',switch:'Next stroke',lamp:'Lantern',skip:'Skip',
    walk:'Go ashore',boat:'Board',trip:'Resume',stop:'Pause',limit:'Try a shorter drawing',
    water:'Water',mountain:'Mountain',heart:'Heart',stream:'Ribbon',custom:'My drawing',
    walking:'WASD Walk · Shift Run · Drag to look · E Board · H Hide UI',
    sailing:'W / S Row · Drag to look · Space Pause or resume · E Go ashore · H Hide UI',
    noGPU:'WebGL 2 is required. Enable graphics acceleration and reload.',loading:'Unfolding the paper…',
    lit:'A wish for the distant hills',short:'No landing here. Try another spot.',hidden:'Press H to show the controls',failed:'Unable to build the town. Reload to retry.'
  },
  ja:{
    language:'言語',auto:'ブラウザに合わせる',world:'江南の水郷の立体風景',brushWidth:'筆の太さ',
    preface:'江南 · 第一巻',title:'字中山水',subtitle:'名前や絵を自由に描いてみましょう。\n筆跡が川に変わり、江南の水墨画の中を舟で巡れます。',
    write:'筆をとる',enter:'町を巡る',gallery:'画集',copy:'この町のリンクをコピー',copied:'町のリンクをコピーしました',
    sound:'音楽のオン・オフ',orbit:'ドラッグで回転 · ホイールで拡大縮小',top:'真上から見る',tilt:'斜めから見る',
    draw:'墨で描く',clear:'全部消す',undo:'一筆戻す',cancel:'戻る',empty:'ここに描く',build:'町を生み出す',
    studioHint:'スライダーで筆の太さを調整できます。一筆ごとに川が生まれます。',
    return:'町を見渡す',night:'朝と夜を切り替える',camera:'風景を保存',switch:'次の筆跡',lamp:'灯籠を放つ',skip:'スキップ',
    walk:'舟を降りる',boat:'舟に乗る',trip:'再開',stop:'一時停止',limit:'筆跡が多すぎます。少し減らしてください。',
    water:'水',mountain:'山',heart:'心',stream:'流線',custom:'自分の筆跡',
    walking:'WASD 歩く　Shift 走る　ドラッグ 見回す　E 乗船　H 表示切替',
    sailing:'W / S 漕ぐ　ドラッグ 見回す　スペース 一時停止・再開　E 下船　H 表示切替',
    noGPU:'WebGL 2 が必要です。ハードウェアアクセラレーションを有効にして再読み込みしてください。',loading:'絵巻を広げています…',
    lit:'遠い山へ願いを込めて',short:'ここでは降りられません。別の場所でお試しください。',hidden:'H で操作を表示',failed:'町を作れませんでした。再読み込みしてください。'
  },
  ko:{
    language:'언어',auto:'브라우저 언어 사용',world:'중국 강남 수향 마을의 3D 풍경',brushWidth:'붓 굵기',
    preface:'강남 · 제1권',title:'먹빛 강산',subtitle:'이름을 쓰거나 그림을 그려 보세요.\n붓자국이 물길로 변하면 배를 타고 강남의 수묵화 속을 누비세요.',
    write:'붓 들기',enter:'마을 탐방',gallery:'화집',copy:'마을 링크 복사',copied:'마을 링크를 복사했습니다',
    sound:'음악 켜기 또는 끄기',orbit:'드래그로 회전 · 휠로 확대 및 축소',top:'위에서 보기',tilt:'입체로 보기',
    draw:'먹으로 그리기',clear:'모두 지우기',undo:'한 획 되돌리기',cancel:'뒤로',empty:'여기에 그리세요',build:'마을 만들기',
    studioHint:'슬라이더로 붓 굵기를 조절하세요. 한 획마다 강이 생깁니다.',
    return:'마을 전경',night:'아침과 밤 전환',camera:'풍경 저장',switch:'다음 획',lamp:'풍등 날리기',skip:'건너뛰기',
    walk:'내리기',boat:'배 타기',trip:'재개',stop:'일시정지',limit:'획이 너무 많습니다. 조금 줄여 보세요.',
    water:'물',mountain:'산',heart:'마음',stream:'물결',custom:'내 그림',
    walking:'WASD 걷기 · Shift 달리기 · 드래그 둘러보기 · E 배 타기 · H 화면 메뉴 숨기기',
    sailing:'W / S 노 젓기 · 드래그 둘러보기 · 스페이스 일시정지 또는 재개 · E 내리기 · H 화면 메뉴 숨기기',
    noGPU:'WebGL 2 지원이 필요합니다. 하드웨어 가속을 켜고 다시 불러오세요.',loading:'두루마리를 펼치는 중…',
    lit:'먼 산으로 소원을 띄웁니다',short:'여기서는 내릴 수 없습니다. 다른 곳을 찾아보세요.',hidden:'H 키로 메뉴 표시',failed:'마을을 만들 수 없습니다. 다시 불러오세요.'
  },
  es:{
    language:'Idioma',auto:'Idioma del navegador',world:'Pueblo fluvial de Jiangnan en 3D',brushWidth:'Grosor del pincel',
    preface:'Jiangnan · Volumen I',title:'Ríos de\ntinta',subtitle:'Escribe tu nombre o dibuja una figura. Navega por los canales que tus trazos abren en un paisaje chino a tinta.',
    write:'Dibujar',enter:'Explorar',gallery:'Álbum',copy:'Copiar enlace al pueblo',copied:'Enlace al pueblo copiado',
    sound:'Activar o silenciar la música',orbit:'Arrastra para girar · Rueda para acercar',top:'Vista aérea',tilt:'Vista oblicua',
    draw:'Dibuja con tinta',clear:'Borrar todo',undo:'Deshacer trazo',cancel:'Volver',empty:'Dibuja aquí',build:'Dar vida',
    studioHint:'Ajusta el grosor del pincel con el deslizador. Cada trazo se convierte en un río.',
    return:'El pueblo',night:'Cambiar la luz',camera:'Guardar vista',switch:'Otro trazo',lamp:'Farol',skip:'Saltar',
    walk:'Bajar',boat:'Embarcar',trip:'Reanudar',stop:'Pausa',limit:'Prueba con menos trazos.',
    water:'Agua',mountain:'Montaña',heart:'Corazón',stream:'Cinta',custom:'Mi dibujo',
    walking:'WASD Andar · Shift Correr · Arrastra para mirar · E Embarcar · H Ocultar menú',
    sailing:'W / S Remar · Arrastra para mirar · Espacio Pausar o reanudar · E Bajar · H Ocultar menú',
    noGPU:'Se requiere WebGL 2. Activa la aceleración gráfica y recarga la página.',loading:'Desplegando el papel…',
    lit:'Un deseo para las montañas lejanas',short:'No se puede bajar aquí. Prueba en otro sitio.',hidden:'Pulsa H para ver los controles',failed:'No se pudo crear el pueblo. Recarga la página.'
  },
  pt:{
    language:'Idioma',auto:'Idioma do navegador',world:'Vila ribeirinha de Jiangnan em 3D',brushWidth:'Espessura do pincel',
    preface:'Jiangnan · Volume I',title:'Rios de\ntinta',subtitle:'Escreva seu nome ou faça um desenho. Navegue pelos canais que seus traços abrem em uma pintura chinesa a tinta.',
    write:'Desenhar',enter:'Explorar',gallery:'Álbum',copy:'Copiar link da vila',copied:'Link da vila copiado',
    sound:'Ativar ou silenciar a música',orbit:'Arraste para girar · Role para ampliar',top:'Vista aérea',tilt:'Vista inclinada',
    draw:'Desenhe com tinta',clear:'Limpar',undo:'Desfazer traço',cancel:'Voltar',empty:'Desenhe aqui',build:'Dar vida',
    studioHint:'Ajuste a espessura do pincel na barra. Cada traço vira um rio.',
    return:'Visão geral',night:'Mudar a luz',camera:'Salvar vista',switch:'Outro traço',lamp:'Lanterna',skip:'Pular',
    walk:'Descer',boat:'Embarcar',trip:'Retomar',stop:'Pausar',limit:'Tente usar menos traços.',
    water:'Água',mountain:'Montanha',heart:'Coração',stream:'Fita',custom:'Meu desenho',
    walking:'WASD Andar · Shift Correr · Arraste para olhar · E Embarcar · H Ocultar menu',
    sailing:'W / S Remar · Arraste para olhar · Espaço Pausar ou retomar · E Descer · H Ocultar menu',
    noGPU:'É preciso ter WebGL 2. Ative a aceleração gráfica e recarregue a página.',loading:'Abrindo o rolo de papel…',
    lit:'Um desejo para as montanhas distantes',short:'Não dá para descer aqui. Tente em outro lugar.',hidden:'Pressione H para ver os controles',failed:'Não foi possível criar a vila. Recarregue a página.'
  },
  fr:{
    language:'Langue',auto:'Langue du navigateur',world:'Village de canaux du Jiangnan en 3D',brushWidth:'Épaisseur du pinceau',
    preface:'Jiangnan · Volume I',title:'Rives\nd’encre',subtitle:'Écrivez votre nom ou dessinez. Vos traits deviennent les canaux d’un paysage à l’encre de Chine.',
    write:'Dessiner',enter:'Explorer',gallery:'Album',copy:'Copier le lien du village',copied:'Lien du village copié',
    sound:'Activer ou couper la musique',orbit:'Glisser pour tourner · Molette pour zoomer',top:'Vue du ciel',tilt:'Vue inclinée',
    draw:'Dessin à l’encre',clear:'Effacer',undo:'Annuler le trait',cancel:'Retour',empty:'Dessinez ici',build:'Donner vie',
    studioHint:'Réglez l’épaisseur du pinceau avec le curseur. Chaque trait devient une rivière.',
    return:'Le village',night:'Changer la lumière',camera:'Enregistrer la vue',switch:'Autre trait',lamp:'Lanterne',skip:'Passer',
    walk:'À terre',boat:'Monter',trip:'Reprendre',stop:'Pause',limit:'Essayez avec moins de traits.',
    water:'Eau',mountain:'Montagne',heart:'Cœur',stream:'Ruban',custom:'Mon dessin',
    walking:'WASD Marcher · Maj Courir · Glisser pour regarder · E Monter · H Masquer',
    sailing:'W / S Ramer · Glisser pour regarder · Espace Pause ou reprise · E À terre · H Masquer',
    noGPU:'WebGL 2 est requis. Activez l’accélération graphique et rechargez la page.',loading:'Le rouleau se déploie…',
    lit:'Un vœu pour les montagnes lointaines',short:'Impossible de débarquer ici. Essayez ailleurs.',hidden:'Appuyez sur H pour afficher les commandes',failed:'Impossible de créer le village. Rechargez la page.'
  },
  de:{
    language:'Sprache',auto:'Browsersprache',world:'3D-Kanalstadt in Jiangnan',brushWidth:'Pinselbreite',
    preface:'Jiangnan · Band I',title:'Fluss in\nTusche',subtitle:'Schreib deinen Namen oder zeichne etwas. Fahr auf deinen Pinselstrichen durch ein chinesisches Tuschebild.',
    write:'Zeichnen',enter:'Erkunden',gallery:'Bildband',copy:'Link zur Stadt kopieren',copied:'Stadtlink kopiert',
    sound:'Musik an oder aus',orbit:'Ziehen zum Drehen · Scrollen zum Zoomen',top:'Draufsicht',tilt:'Schrägansicht',
    draw:'Tuschezeichnung',clear:'Alles löschen',undo:'Letzten Strich entfernen',cancel:'Zurück',empty:'Hier zeichnen',build:'Stadt bauen',
    studioHint:'Stell die Pinselbreite mit dem Regler ein. Aus jedem Strich wird ein Fluss.',
    return:'Übersicht',night:'Licht wechseln',camera:'Ansicht speichern',switch:'Weiterer Strich',lamp:'Laterne',skip:'Überspringen',
    walk:'An Land',boat:'Einsteigen',trip:'Weiter',stop:'Pause',limit:'Versuch es mit weniger Strichen.',
    water:'Wasser',mountain:'Berg',heart:'Herz',stream:'Band',custom:'Meine Skizze',
    walking:'WASD Gehen · Shift Rennen · Ziehen für Rundblick · E Einsteigen · H Ausblenden',
    sailing:'W / S Rudern · Ziehen für Rundblick · Leertaste Pause oder weiter · E An Land · H Ausblenden',
    noGPU:'WebGL 2 ist nötig. Aktiviere die Grafikbeschleunigung und lade die Seite neu.',loading:'Die Bildrolle öffnet sich…',
    lit:'Ein Wunsch für die fernen Berge',short:'Hier kannst du nicht anlegen. Versuch es woanders.',hidden:'Drücke H, um die Steuerung einzublenden',failed:'Die Stadt konnte nicht erstellt werden. Lade die Seite neu.'
  },
  it:{
    language:'Lingua',auto:'Lingua del browser',world:'Borgo fluviale del Jiangnan in 3D',brushWidth:'Spessore del pennello',
    preface:'Jiangnan · Volume I',title:'Acqua\ne china',subtitle:'Scrivi il tuo nome o disegna una forma. Naviga sui canali che i tuoi tratti aprono in un paesaggio cinese a inchiostro.',
    write:'Disegna',enter:'Esplora',gallery:'Album',copy:'Copia il link del borgo',copied:'Link del borgo copiato',
    sound:'Attiva o disattiva la musica',orbit:'Trascina per ruotare · Scorri per lo zoom',top:'Vista dall’alto',tilt:'Vista obliqua',
    draw:'Disegno a china',clear:'Cancella tutto',undo:'Annulla tratto',cancel:'Indietro',empty:'Disegna qui',build:'Dai vita',
    studioHint:'Regola lo spessore del pennello con il cursore. Ogni tratto diventa un fiume.',
    return:'Panorama',night:'Cambia luce',camera:'Salva panorama',switch:'Altro tratto',lamp:'Lanterna',skip:'Salta',
    walk:'Scendi',boat:'Sali',trip:'Riprendi',stop:'Pausa',limit:'Prova con meno tratti.',
    water:'Acqua',mountain:'Montagna',heart:'Cuore',stream:'Nastro',custom:'Il mio disegno',
    walking:'WASD Cammina · Shift Corri · Trascina per guardare · E Sali · H Nascondi',
    sailing:'W / S Rema · Trascina per guardare · Spazio Pausa o riprendi · E Scendi · H Nascondi',
    noGPU:'Serve WebGL 2. Attiva l’accelerazione grafica e ricarica la pagina.',loading:'Il rotolo si apre…',
    lit:'Un desiderio per i monti lontani',short:'Qui non puoi scendere. Prova altrove.',hidden:'Premi H per mostrare i comandi',failed:'Impossibile creare il borgo. Ricarica la pagina.'
  },
  ru:{
    language:'Язык',auto:'Язык браузера',world:'Речной городок Цзяннани в 3D',brushWidth:'Толщина кисти',
    preface:'Цзяннань · Свиток I',title:'Реки\nтушью',subtitle:'Напишите имя или нарисуйте узор. Штрихи станут реками на китайском пейзаже, написанном тушью.',
    write:'Рисовать',enter:'В город',gallery:'Альбом',copy:'Скопировать ссылку на город',copied:'Ссылка на город скопирована',
    sound:'Включить или отключить музыку',orbit:'Тяните для поворота · Колесо для масштаба',top:'Вид сверху',tilt:'Вид под углом',
    draw:'Рисунок тушью',clear:'Очистить',undo:'Убрать штрих',cancel:'Назад',empty:'Рисуйте здесь',build:'Оживить',
    studioHint:'Ползунок меняет толщину кисти. Каждый штрих станет рекой.',
    return:'Весь город',night:'Сменить освещение',camera:'Сохранить вид',switch:'Другой штрих',lamp:'Фонарь',skip:'Пропустить',
    walk:'На берег',boat:'В лодку',trip:'Продолжить',stop:'Пауза',limit:'Попробуйте сделать меньше штрихов.',
    water:'Вода',mountain:'Гора',heart:'Сердце',stream:'Лента',custom:'Мой рисунок',
    walking:'WASD Идти · Shift Бежать · Тяните для обзора · E В лодку · H Скрыть меню',
    sailing:'W / S Грести · Тяните для обзора · Пробел Пауза / продолжить · E На берег · H Скрыть меню',
    noGPU:'Требуется WebGL 2. Включите аппаратное ускорение и обновите страницу.',loading:'Свиток разворачивается…',
    lit:'Пусть мечта летит к дальним горам',short:'Здесь не причалить. Попробуйте в другом месте.',hidden:'Нажмите H, чтобы показать меню',failed:'Не удалось создать город. Обновите страницу.'
  },
  id:{
    language:'Bahasa',auto:'Bahasa peramban',world:'Kota air Jiangnan dalam 3D',brushWidth:'Ketebalan kuas',
    preface:'Jiangnan · Jilid I',title:'Aliran\nTinta',subtitle:'Tulis namamu atau buat sketsa. Goresanmu menjadi kanal untuk berlayar di dalam lukisan tinta Tiongkok.',
    write:'Gambar',enter:'Jelajahi',gallery:'Album',copy:'Salin tautan kota',copied:'Tautan kota disalin',
    sound:'Nyalakan atau matikan musik',orbit:'Seret untuk memutar · Gulir untuk memperbesar',top:'Dari atas',tilt:'Tampilan miring',
    draw:'Melukis dengan tinta',clear:'Hapus semua',undo:'Urungkan goresan',cancel:'Kembali',empty:'Gambar di sini',build:'Hidupkan',
    studioHint:'Atur ketebalan kuas dengan penggeser. Setiap goresan menjadi sungai.',
    return:'Lihat kota',night:'Ganti cahaya',camera:'Simpan tampilan',switch:'Ganti goresan',lamp:'Lentera',skip:'Lewati',
    walk:'Turun',boat:'Naik',trip:'Lanjutkan',stop:'Jeda',limit:'Coba kurangi jumlah goresan.',
    water:'Air',mountain:'Gunung',heart:'Hati',stream:'Pita',custom:'Gambarku',
    walking:'WASD Jalan · Shift Lari · Seret untuk menoleh · E Naik · H Sembunyikan menu',
    sailing:'W / S Dayung · Seret untuk menoleh · Spasi Jeda atau lanjutkan · E Turun · H Sembunyikan menu',
    noGPU:'WebGL 2 diperlukan. Aktifkan akselerasi grafis dan muat ulang halaman.',loading:'Membentangkan kertas…',
    lit:'Sebuah harapan untuk gunung di kejauhan',short:'Tidak bisa turun di sini. Coba di tempat lain.',hidden:'Tekan H untuk menampilkan menu',failed:'Kota tidak dapat dibuat. Muat ulang halaman.'
  }
}
