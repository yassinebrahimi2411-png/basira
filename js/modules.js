/* BASIRA — modules.js
 * 1) Simulated content (samples, scenes, routes, ID results) — REPLACE with real AI/OCR/vision calls later.
 * 2) Local command understanding (NLU) + dialogue state machine + wake-word loop.
 * 3) Views: home, read, see, talk, access, go, identify.
 * No network calls anywhere in this file.
 */
(function () {
  'use strict';
  var B = window.BASIRA, S = B.state, t = B.t;

  /* ─────────────────────────── helpers ─────────────────────────── */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function main() { return document.getElementById('main'); }
  function say(text, opts) { return B.speech.speak(text, opts); }
  function C() { return B.pick(CONTENT); }
  function title(key) { return '<h1 id="viewTitle" tabindex="-1">' + esc(t(key)) + '</h1>'; }
  function icon(name, cls) {
    return '<img class="ic ' + (cls || '') + '" data-icon="' + name + '" src="' + B.icons.path(name) + '" alt="" width="512" height="360" loading="lazy">';
  }
  function sw(key, labelKey, descKey, iconName) {
    var on = key === 'large' ? S.get('scale') >= 1.3 : !!S.get(key);
    return '<div class="row">' + (iconName ? icon(iconName, 'ic-sm') : '') +
      '<div class="row-text"><div class="row-t" id="lbl-' + key + '">' + esc(t(labelKey)) + '</div><div class="row-d">' + esc(t(descKey)) + '</div></div>' +
      '<button type="button" class="switch" role="switch" aria-checked="' + on + '" aria-labelledby="lbl-' + key + '" data-act="toggle" data-key="' + key + '">' +
      '<span class="knob" aria-hidden="true"></span><span class="sw-text">' + esc(on ? t('on') : t('off')) + '</span></button></div>';
  }
  function syncSwitches() {
    document.querySelectorAll('.switch[data-key]').forEach(function (b) {
      var k = b.dataset.key, on = k === 'large' ? S.get('scale') >= 1.3 : !!S.get(k);
      b.setAttribute('aria-checked', on);
      b.querySelector('.sw-text').textContent = on ? t('on') : t('off');
    });
  }

  /* ─────────────────────────── simulated content ─────────────────────────── */
  var CONTENT = {
    en: {
      samples: {
        med: 'Paracetamol 500 milligrams. Adults: one tablet every six hours, no more than four tablets a day. Keep out of reach of children. Expiry date: March 2028.',
        sign: 'Pharmacy. Open every day from 8 a.m. to 10 p.m. Pharmacist on duty tonight. Entrance on the right.',
        letter: 'Dear Madam or Sir, your appointment is confirmed for Tuesday at 10:30 a.m. at the civil registry office. Please bring your identity card and one recent photo.'
      },
      scenes: {
        kitchen: {
          detected: [{ n: 'A table', c: 92 }, { n: 'A glass', c: 88 }, { n: 'A plate with bread', c: 81 }],
          inferred: ['It is probably mealtime.', 'The glass is probably within arm’s reach, at the right edge of the table.'],
          unsure: ['I cannot tell whether the glass is full or empty.'],
          followups: [{ q: 'Where is the glass?', a: 'The glass looks to be at the right edge of the table, probably within reach. I am fairly sure, not certain.' },
                      { q: 'Is anything hot?', a: 'I cannot judge temperature from an image. Check carefully with the back of your hand, near the plate, not on it.' }]
        },
        street: {
          detected: [{ n: 'A pedestrian crossing', c: 90 }, { n: 'A pole with a traffic light', c: 79 }, { n: 'A car on the left', c: 72 }],
          inferred: ['The crossing is probably controlled by the traffic light.', 'The car may be waiting, but I cannot tell if it is moving.'],
          unsure: ['I cannot tell the colour of the light. Do not cross based on my description alone.'],
          followups: [{ q: 'Is it safe to cross?', a: 'I cannot say that. Please use your cane or guide dog, listen to the traffic, and ask for help if needed.' },
                      { q: 'Where is the car?', a: 'A car appears on the left, partly cut off by the edge of the image. I am not certain of its distance.' }]
        }
      },
      route: {
        pharmacy: ['Stand with your back to the building door.', 'Walk straight along the wall for about twenty steps.', 'A kerb may be ahead. Slow down and check with your cane.', 'Turn right. The pharmacy is the second door on your left.'],
        bus: ['Face the road with the building behind you.', 'Walk about thirty steps to the right along the pavement.', 'The bus stop pole should be on your left. Check with your cane.']
      },
      hazard: 'Careful: steps going down ahead. Slow down. This is a simulated alert.',
      money: [{ n: 'A 500 dinar banknote', c: 84, x: 'Fairly sure.' }, { n: 'A 1000 dinar banknote', c: 78, x: 'Fairly sure, but the lighting is poor.' }, { n: 'Possibly a 200 dinar banknote', c: 52, x: 'Low confidence: the image is partly blurred. Please scan again.' }],
      product: [{ n: 'A carton of milk', c: 90, x: 'I cannot read the expiry date.' }, { n: 'A can of tomato paste', c: 86, x: '' }, { n: 'A medicine box, but I am not sure which one', c: 55, x: 'Do not rely on me for medicines. Ask a pharmacist.' }],
      quick: ['Repeat that', 'Speak slower', 'Speak faster', 'Change language', 'Describe my surroundings', 'Goodbye BASIRA']
    },
    fr: {
      samples: {
        med: 'Paracétamol 500 milligrammes. Adultes : un comprimé toutes les six heures, pas plus de quatre comprimés par jour. Tenir hors de portée des enfants. Date de péremption : mars 2028.',
        sign: 'Pharmacie. Ouverte tous les jours de 8 heures à 22 heures. Pharmacien de garde ce soir. Entrée à droite.',
        letter: 'Madame, Monsieur, votre rendez-vous est confirmé pour mardi à 10 h 30 au service de l’état civil. Merci d’apporter votre carte d’identité et une photo récente.'
      },
      scenes: {
        kitchen: {
          detected: [{ n: 'Une table', c: 92 }, { n: 'Un verre', c: 88 }, { n: 'Une assiette avec du pain', c: 81 }],
          inferred: ['C’est probablement l’heure du repas.', 'Le verre est probablement à portée de main, au bord droit de la table.'],
          unsure: ['Je ne peux pas dire si le verre est plein ou vide.'],
          followups: [{ q: 'Où est le verre ?', a: 'Le verre semble au bord droit de la table, probablement à portée. J’en suis assez sûr, sans certitude.' },
                      { q: 'Y a-t-il quelque chose de chaud ?', a: 'Je ne peux pas juger la température sur une image. Vérifiez prudemment avec le dos de la main, près de l’assiette, pas dessus.' }]
        },
        street: {
          detected: [{ n: 'Un passage piéton', c: 90 }, { n: 'Un poteau avec feu tricolore', c: 79 }, { n: 'Une voiture à gauche', c: 72 }],
          inferred: ['Le passage est probablement réglé par le feu.', 'La voiture attend peut-être, mais je ne sais pas si elle roule.'],
          unsure: ['Je ne peux pas voir la couleur du feu. Ne traversez pas uniquement sur ma description.'],
          followups: [{ q: 'Puis-je traverser ?', a: 'Je ne peux pas le dire. Utilisez votre canne ou votre chien guide, écoutez la circulation et demandez de l’aide si besoin.' },
                      { q: 'Où est la voiture ?', a: 'Une voiture apparaît à gauche, coupée par le bord de l’image. Je ne suis pas sûr de sa distance.' }]
        }
      },
      route: {
        pharmacy: ['Dos à la porte de l’immeuble.', 'Marchez tout droit le long du mur, environ vingt pas.', 'Un trottoir peut se présenter. Ralentissez et vérifiez avec votre canne.', 'Tournez à droite. La pharmacie est la deuxième porte à votre gauche.'],
        bus: ['Face à la route, l’immeuble derrière vous.', 'Marchez environ trente pas vers la droite sur le trottoir.', 'Le poteau de l’arrêt devrait être à votre gauche. Vérifiez avec votre canne.']
      },
      hazard: 'Attention : des marches descendent devant vous. Ralentissez. Ceci est une alerte simulée.',
      money: [{ n: 'Un billet de 500 dinars', c: 84, x: 'Assez sûr.' }, { n: 'Un billet de 1000 dinars', c: 78, x: 'Assez sûr, mais l’éclairage est faible.' }, { n: 'Peut-être un billet de 200 dinars', c: 52, x: 'Confiance faible : l’image est floue. Scannez à nouveau.' }],
      product: [{ n: 'Un carton de lait', c: 90, x: 'Je ne peux pas lire la date de péremption.' }, { n: 'Une boîte de concentré de tomate', c: 86, x: '' }, { n: 'Une boîte de médicament, mais je ne sais pas lequel', c: 55, x: 'Ne vous fiez pas à moi pour les médicaments. Demandez à un pharmacien.' }],
      quick: ['Répète', 'Plus lentement', 'Plus vite', 'Changer de langue', 'Décris ce qui m’entoure', 'Au revoir BASIRA']
    },
    ar: {
      samples: {
        med: 'باراسيتامول ٥٠٠ ملغ. للكبار: قرص واحد كل ست ساعات، ولا يزيد عن أربعة أقراص في اليوم. يحفظ بعيداً عن متناول الأطفال. تاريخ الانتهاء: مارس ٢٠٢٨.',
        sign: 'صيدلية. مفتوحة كل يوم من الثامنة صباحاً إلى العاشرة مساءً. صيدلي المناوبة الليلة. المدخل على اليمين.',
        letter: 'السيدة أو السيد المحترم، تم تأكيد موعدك يوم الثلاثاء الساعة العاشرة والنصف في مصلحة الحالة المدنية. يرجى إحضار بطاقة التعريف وصورة حديثة.'
      },
      scenes: {
        kitchen: {
          detected: [{ n: 'طاولة', c: 92 }, { n: 'كأس', c: 88 }, { n: 'صحن فيه خبز', c: 81 }],
          inferred: ['الأرجح أنه وقت الأكل.', 'الأرجح أن الكأس في متناول يدك عند الحافة اليمنى للطاولة.'],
          unsure: ['لا أستطيع أن أعرف إن كان الكأس ممتلئاً أم فارغاً.'],
          followups: [{ q: 'أين الكأس؟', a: 'يبدو أن الكأس عند الحافة اليمنى للطاولة وفي المتناول غالباً. أنا متأكد إلى حدّ ما وليس تماماً.' },
                      { q: 'هل هناك شيء ساخن؟', a: 'لا أستطيع الحكم على الحرارة من صورة. تحقق بحذر بظهر يدك قرب الصحن لا فوقه.' }]
        },
        street: {
          detected: [{ n: 'معبر مشاة', c: 90 }, { n: 'عمود إشارة مرور', c: 79 }, { n: 'سيارة على اليسار', c: 72 }],
          inferred: ['الأرجح أن المعبر تنظمه إشارة المرور.', 'قد تكون السيارة متوقفة لكنني لا أعرف إن كانت تتحرك.'],
          unsure: ['لا أستطيع معرفة لون الإشارة. لا تعبر اعتماداً على وصفي وحده.'],
          followups: [{ q: 'هل العبور آمن؟', a: 'لا أستطيع قول ذلك. استعن بعصاك أو كلب الإرشاد وأنصت للمرور واطلب المساعدة عند الحاجة.' },
                      { q: 'أين السيارة؟', a: 'تظهر سيارة على اليسار وهي مقطوعة جزئياً بحافة الصورة. لست متأكداً من بعدها.' }]
        }
      },
      route: {
        pharmacy: ['قف وظهرك إلى باب المبنى.', 'امشِ مستقيماً بمحاذاة الجدار نحو عشرين خطوة.', 'قد يكون أمامك رصيف مرتفع. أبطئ وتحقق بعصاك.', 'انعطف يميناً. الصيدلية هي الباب الثاني على يسارك.'],
        bus: ['واجه الطريق والمبنى خلفك.', 'امشِ نحو ثلاثين خطوة إلى اليمين على الرصيف.', 'يفترض أن يكون عمود المحطة على يسارك. تحقق بعصاك.']
      },
      hazard: 'انتبه: درج نازل أمامك. أبطئ. هذا تنبيه تجريبي.',
      money: [{ n: 'ورقة نقدية من ٥٠٠ دينار', c: 84, x: 'متأكد إلى حدّ ما.' }, { n: 'ورقة نقدية من ١٠٠٠ دينار', c: 78, x: 'متأكد إلى حدّ ما لكن الإضاءة ضعيفة.' }, { n: 'ربما ورقة من ٢٠٠ دينار', c: 52, x: 'ثقة منخفضة: الصورة مشوشة. أعد المسح.' }],
      product: [{ n: 'علبة حليب', c: 90, x: 'لا أستطيع قراءة تاريخ الانتهاء.' }, { n: 'علبة معجون طماطم', c: 86, x: '' }, { n: 'علبة دواء لكنني لا أعرف أيّ دواء', c: 55, x: 'لا تعتمد عليّ في الأدوية. اسأل الصيدلي.' }],
      quick: ['أعد ما قلت', 'تكلم أبطأ', 'تكلم أسرع', 'غيّر اللغة', 'صف لي ما حولي', 'مع السلامة يا بصيرة']
    }
  };
  CONTENT.arq = {
    quick: ['عاود', 'بشوية', 'أسرع', 'بدّل اللغة', 'وصف لي واش حوالي', 'بسلامة يا بصيرة']
  };
  CONTENT.arq = Object.assign({}, CONTENT.ar, CONTENT.arq);
  CONTENT.tzm = Object.assign({}, CONTENT.fr);   // Tamazight content falls back to French until validated

  var HELLOS = [
    { lang: 'ar', text: 'مرحباً يا بصيرة' }, { lang: 'arq', text: 'السلام يا بصيرة، واش راك؟' }, { lang: 'tzm', text: 'ⴰⵣⵓⵍ ⴱⴰⵙⵉⵔⴰ' },
    { lang: 'fr', text: 'Salut BASIRA' }, { lang: 'en', text: 'Hey BASIRA' }
  ];

  /* ─────────────────────────── NLU (local rules) ─────────────────────────── */
  function norm(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[ً-ٰٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function compile(list) { return list.map(norm); }
  function hit(text, kws) {
    for (var i = 0; i < kws.length; i++) {
      var k = kws[i];
      if (/^[a-z ]+$/.test(k) && k.length <= 5) { if (new RegExp('(^| )' + k + '( |$)').test(text)) return true; }
      else if (text.indexOf(k) >= 0) return true;
    }
    return false;
  }
  var K = {
    goodbye: compile(['goodbye', 'bye bye', 'au revoir', 'a bientot', 'مع السلامة', 'بالسلامة', 'بسلامة', 'وداعا']),
    repeat: compile(['repeat', 'say that again', 'repete', 'repeter', 'encore une fois', 'اعد', 'أعد', 'عاود', 'كرر', 'اعادة']),
    slower: compile(['slower', 'slow down', 'more slowly', 'plus lentement', 'moins vite', 'doucement', 'ابطا', 'أبطأ', 'ببطء', 'بشوية', 'اقل سرعة']),
    faster: compile(['faster', 'speed up', 'plus vite', 'accelere', 'اسرع', 'أسرع', 'بسرعة']),
    lang: compile(['change language', 'switch language', 'changer de langue', 'changer la langue', 'غير اللغة', 'غيّر اللغة', 'تغيير اللغة', 'بدل اللغة', 'بدّل اللغة']),
    back: compile(['go back', 'back', 'retour', 'revenir', 'رجوع', 'ارجع', 'ارجعني', 'عود']),
    stop: compile(['stop', 'arrete', 'silence', 'توقف', 'اسكت', 'وقف', 'كفى']),
    read: compile(['read', 'lis', 'lire', 'اقرا', 'اقرأ', 'قرا']),
    see: compile(['describe', 'surroundings', 'decris', 'autour', 'صف', 'وصف', 'حولي', 'حوالي']),
    go: compile(['guide', 'navigate', 'direction', 'guide moi', 'دلني', 'دلّني', 'طريق']),
    identify: compile(['banknote', 'money', 'billet', 'identify', 'identifier', 'تعرف', 'فلوس', 'ورقة نقدية']),
    access: compile(['settings', 'contrast', 'parametres', 'reglages', 'اعدادات', 'سهل', 'تباين']),
    talk: compile(['talk', 'chat', 'parle', 'تحدث', 'هدر']),
    home: compile(['home', 'accueil', 'الرئيسية', 'الصفحة الرئيسية']),
    hello: compile(['hello', 'hey', 'hi', 'salut', 'bonjour', 'bonsoir', 'مرحبا', 'سلام', 'اهلا', 'ازول', 'ⴰⵣⵓⵍ', 'واش راك'])
  };
  var LANGNAMES = [
    ['fr', compile(['francais', 'french', 'فرنسية', 'فرنسيه', 'فرانسي'])], ['en', compile(['english', 'anglais', 'انجليزية', 'انجليزيه', 'انقليزية'])],
    ['arq', compile(['darija', 'algerian', 'دارجة', 'الدارجه', 'جزائرية', 'جزايرية'])], ['tzm', compile(['tamazight', 'amazigh', 'berbere', 'ⵜⴰⵎⴰⵣⵉⵖⵜ', 'امازيغية', 'امازيغيه', 'تمازيغت'])],
    ['ar', compile(['arabic', 'arabe', 'عربية', 'العربيه', 'فصحى'])]
  ];
  var WAKE_RE = /(basira|bassira|basera|basiraa|بصيره|ⴱⴰⵙⵉⵔⴰ)/;

  function isWake(text) { return WAKE_RE.test(norm(text)); }
  function stripWake(text) {
    var n = norm(text), m = n.match(WAKE_RE);
    return m ? n.slice(m.index + m[0].length).trim() : text;
  }
  function detectLang(text) {
    var n = norm(text), ui = S.get('lang');
    if (/[ⴰ-⵿]/.test(text)) return 'tzm';
    if (/[؀-ۿ]/.test(text)) {
      if (/(واش|راك|راني|كاش|بزاف|علاش|نبغي|دير|عاود|بشويه|وقف|هدر|حوالي|دروك)/.test(n)) return 'arq';
      return ui === 'arq' ? 'arq' : 'ar';
    }
    if (/(^| )(salut|bonjour|bonsoir|lis|lire|decris|repete|plus|vite|lentement|arrete|langue|billet|au revoir|merci|parle|moi)( |$)/.test(n)) return 'fr';
    if (/(^| )(hey|hello|hi|read|describe|repeat|slower|faster|stop|language|goodbye|banknote|thanks|talk|surroundings)( |$)/.test(n)) return 'en';
    return (ui === 'fr' || ui === 'en') ? ui : 'en';
  }
  function parse(text) {
    var n = norm(text);
    if (hit(n, K.goodbye)) return { type: 'goodbye' };
    if (hit(n, K.repeat)) return { type: 'repeat' };
    if (hit(n, K.slower)) return { type: 'slower' };
    if (hit(n, K.faster)) return { type: 'faster' };
    if (hit(n, K.lang)) return { type: 'lang', n: n };
    if (n.split(' ').length <= 4 && hit(n, K.stop)) return { type: 'stop' };
    if (hit(n, K.back)) return { type: 'back' };
    var navs = ['read', 'see', 'go', 'identify', 'access', 'talk', 'home'];
    if (n.split(' ').length <= 6) for (var i = 0; i < navs.length; i++) if (hit(n, K[navs[i]])) return { type: 'nav', target: navs[i] };   // short commands only: a long sentence is a question, not a menu command
    if (hit(n, K.hello) || isWake(text)) return { type: 'greet' };
    return { type: 'unknown' };
  }
  function respond(intent, lang) {
    var T = function (k, v) { return t(k, v, lang); };
    switch (intent.type) {
      case 'greet': return { text: T('r_greet'), lang: lang };
      case 'repeat': return B.rt.lastSpoken ? { text: B.rt.lastSpoken, lang: B.rt.lastSpokenLang || lang } : { text: T('r_none_repeat'), lang: lang };
      case 'slower': { var r1 = S.get('rate'); if (r1 <= 0.5) return { text: T('r_slower_min'), lang: lang }; S.set('rate', Math.round((r1 - 0.2) * 10) / 10); return { text: T('r_slower'), lang: lang }; }
      case 'faster': { var r2 = S.get('rate'); if (r2 >= 1.6) return { text: T('r_faster_max'), lang: lang }; S.set('rate', Math.round((r2 + 0.2) * 10) / 10); return { text: T('r_faster'), lang: lang }; }
      case 'stop': B.speech.cancel(); return { text: T('r_stop'), lang: lang };
      case 'goodbye': return { text: T('r_goodbye'), lang: lang };
      case 'lang': {
        var target = null;
        LANGNAMES.forEach(function (p) { if (!target && hit(intent.n, p[1])) target = p[0]; });
        if (!target) { var order = B.langOrder; target = order[(order.indexOf(S.get('lang')) + 1) % order.length]; }
        S.set('lang', target);
        return { text: t('r_lang', null, target), lang: target };
      }
      case 'back': return { text: T('going_back'), lang: lang, after: function () { B.nav.back(true); } };
      case 'nav': return { text: T('r_nav', { x: T(intent.target) }), lang: lang, after: function () { B.nav.jump(intent.target); } };
      default: return { text: S.get('offline') ? T('r_unknown_off') : T('r_unknown'), lang: lang };
    }
  }

  /* ─────────────────────────── dialogue state machine ─────────────────────────── */
  var EARS = { WAKE_DETECTED: 'wake', LISTENING: 'listen', CONTINUE: 'done', GOODBYE: 'bye' };
  var chat = [];          // {who:'you'|'bot', text, lang}
  var idleTimer = null, hfToken = 0;

  function setDialog(s) { B.setRt('dialog', s); if (EARS[s]) B.speech.earcon(EARS[s]); }
  function armIdle() { clearTimeout(idleTimer); idleTimer = setTimeout(function () { if (B.rt.dialog === 'CONTINUE') setDialog('STANDBY'); }, 12000); }
  function addMsg(who, text, lang) {
    chat.push({ who: who, text: text, lang: lang });
    var ol = $('#chat'); if (ol) { ol.insertAdjacentHTML('beforeend', msgHtml(chat[chat.length - 1])); ol.lastElementChild.scrollIntoView({ block: 'nearest' }); }
  }
  function msgHtml(m) {
    var meta = B.langs[m.lang] || B.langs.en;
    return '<li class="msg ' + m.who + '"><span class="who">' + esc(m.who === 'you' ? t('you') : t('basira_who')) + '</span>' +
      '<span class="bubble" lang="' + meta.html + '" dir="' + meta.dir + '">' + esc(m.text) + '</span></li>';
  }

  var dialog = {
    /* Process one utterance (typed or recognised). Returns true if the user said goodbye. */
    handle: async function (text) {
      text = (text || '').trim(); if (!text) return false;
      clearTimeout(idleTimer);
      var lang = detectLang(text);
      addMsg('you', text, lang);
      setDialog('UNDERSTANDING'); await wait(300);
      var intent = parse(text);
      setDialog('PROCESSING'); await wait(400);
      var res = respond(intent, lang);
      if (intent.type === 'unknown' && B.api && B.api.enabled()) {   // open question → cloud AI (only when the user turned Cloud AI on)
        var reply = await B.api.chat(text, lang);
        if (reply) res = { text: reply, lang: lang };
      }
      addMsg('bot', res.text, res.lang);
      setDialog('SPEAKING');
      await say(res.text, { lang: res.lang });
      if (res.after) res.after();
      if (intent.type === 'goodbye') { setDialog('GOODBYE'); await wait(1200); setDialog('STANDBY'); return true; }
      setDialog('CONTINUE'); armIdle();
      return false;
    },
    /* Listen for one utterance by voice; falls back to typing. */
    micTurn: async function () {
      clearTimeout(idleTimer);
      B.speech.cancel();
      setDialog('LISTENING');
      var r = await B.speech.listenOnce();
      if (r.text) return dialog.handle(r.text);
      if (r.error === 'unsupported' || r.error === 'denied') {
        B.speech.earcon('err');
        var msg = t('r_nomic'); addMsg('bot', msg, S.get('lang')); await say(msg);
        var inp = $('#chatIn'); if (inp) inp.focus();
        setDialog('CONTINUE'); armIdle(); return false;
      }
      var m2 = t('r_nospeech'); addMsg('bot', m2, S.get('lang')); await say(m2);
      setDialog('CONTINUE'); armIdle(); return false;
    },
    /* "Hey BASIRA" detected (really or simulated). rest = any command spoken right after the wake word. */
    wake: async function (rest) {
      B.speech.cancel();
      setDialog('WAKE_DETECTED');
      if (rest && norm(rest)) return dialog.handle(rest);
      var y = t('r_yes'); addMsg('bot', y, S.get('lang')); await say(y);
      return dialog.micTurn();
    }
  };
  B.dialog = dialog;

  /* Hands-free loop: listens only while the toggle is ON, for the wake word. */
  async function hfLoop(tok) {
    setDialog('STANDBY');
    while (tok === hfToken && S.get('handsfree')) {
      if (B.rt.dialog !== 'STANDBY' || B.rt.speaking) { await wait(500); continue; }
      var r = await B.speech.listenOnce();
      if (tok !== hfToken) return;
      if (r.error === 'unsupported' || r.error === 'denied') {
        B.bus.emit('hf-unavailable', r.error);
        var m = t('r_nomic'); addMsg('bot', m, S.get('lang')); say(m);
        return;   // use the "Simulate Hey BASIRA" button instead
      }
      if (r.text && isWake(r.text)) { await dialog.wake(stripWake(r.text)); while (tok === hfToken && S.get('handsfree') && B.rt.dialog === 'CONTINUE') { var f = await B.speech.listenOnce(); if (f.text) { var bye = await dialog.handle(f.text); if (bye) break; } else { setDialog('STANDBY'); break; } } }
      else await wait(250);
    }
  }
  B.bus.on('state:handsfree', function (on) {
    hfToken++;
    B.speech.stopListening();
    if (on) { hfLoop(hfToken); } else { setDialog('STANDBY'); }
  });
  B.hf = { start: function () { hfToken++; hfLoop(hfToken); } };

  /* ─────────────────────────── exports for screens.js ─────────────────────────── */

  /* extra content for the six-tile layout: a 3rd scene and a 3rd route */
  CONTENT.en.scenes.room = { detected: [{ n: 'A sofa', c: 91 }, { n: 'A door', c: 86 }, { n: 'A window', c: 80 }],
    inferred: ['The door is probably on the far side of the room.', 'The window may be letting in daylight.'], unsure: ['I cannot tell how far away the door is.'],
    followups: [{ q: 'Where is the door?', a: 'The door looks to be straight ahead, on the far side of the room. I am fairly sure, but not certain of the distance.' }, { q: 'Is the floor clear?', a: 'I cannot see the floor well enough to say. Move slowly and check with your cane or foot.' }] };
  CONTENT.fr.scenes.room = { detected: [{ n: 'Un canapé', c: 91 }, { n: 'Une porte', c: 86 }, { n: 'Une fenêtre', c: 80 }],
    inferred: ['La porte est probablement de l’autre côté de la pièce.', 'La fenêtre laisse peut-être entrer la lumière du jour.'], unsure: ['Je ne peux pas dire à quelle distance se trouve la porte.'],
    followups: [{ q: 'Où est la porte ?', a: 'La porte semble droit devant, de l’autre côté de la pièce. J’en suis assez sûr, mais pas de la distance.' }, { q: 'Le sol est-il dégagé ?', a: 'Je ne vois pas assez bien le sol pour le dire. Avancez lentement et vérifiez avec votre canne ou votre pied.' }] };
  CONTENT.ar.scenes.room = { detected: [{ n: 'أريكة', c: 91 }, { n: 'باب', c: 86 }, { n: 'نافذة', c: 80 }],
    inferred: ['الأرجح أن الباب في الجهة البعيدة من الغرفة.', 'قد تُدخل النافذة ضوء النهار.'], unsure: ['لا أستطيع معرفة بعد الباب.'],
    followups: [{ q: 'أين الباب؟', a: 'يبدو أن الباب أمامك مباشرة في الجهة البعيدة من الغرفة. أنا متأكد إلى حدّ ما لكن ليس من المسافة.' }, { q: 'هل الأرضية خالية؟', a: 'لا أرى الأرضية جيداً لأجزم. تحرك ببطء وتحقق بعصاك أو بقدمك.' }] };
  CONTENT.en.route.home = ['Turn around to face the street.', 'Walk about fifteen steps forward along the wall.', 'The building entrance should be on your right. Check with your hand or cane.'];
  CONTENT.fr.route.home = ['Faites demi-tour face à la rue.', 'Marchez environ quinze pas le long du mur.', 'L’entrée de l’immeuble devrait être à votre droite. Vérifiez avec la main ou la canne.'];
  CONTENT.ar.route.home = ['استدر لتواجه الشارع.', 'امشِ نحو خمس عشرة خطوة بمحاذاة الجدار.', 'يفترض أن يكون مدخل البناية على يمينك. تحقق بيدك أو بعصاك.'];
  CONTENT.arq = Object.assign({}, CONTENT.ar, { quick: CONTENT.arq.quick });
  CONTENT.tzm = Object.assign({}, CONTENT.fr);
  B.content = CONTENT;
  B.HELLOS = HELLOS;
  B.chatApi = {
    html: function () {
      if (!chat.length) chat.push({ who: 'bot', text: t('r_greet'), lang: S.get('lang') });
      return chat.map(msgHtml).join('');
    }
  };
  B.esc = esc;
})();
