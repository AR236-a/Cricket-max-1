import {
  CommentaryEntry,
  CommentaryLanguage,
  DeliveryLength,
  DeliveryType,
  PitchCondition,
  ShotElevation,
  ShotType,
  WeatherCondition,
  WicketKind,
} from './types';

const DELIVERY_FLAVOR: Record<DeliveryType, Record<DeliveryLength, string>> = {
  fast: {
    full: 'thunderbolt pitched right up at the toes',
    good: 'rapid hard-length fast ball hitting the deck',
    short: 'sharp fast delivery rising briskly off the turf',
  },
  spin: {
    full: 'flighted spinning delivery dipping late onto the bat',
    good: 'tossed-up spinner gripping and turning past the edge',
    short: 'dragged-down spin ball kicking up with sharp turn',
  },
  off_spin: {
    full: 'looped off-break drifting in and dipping late',
    good: 'classic off-spin biting sharply back into the batter',
    short: 'short off-break turning square off the deck',
  },
  leg_spin: {
    full: 'flighted leg-break tempting the drive outside off',
    good: 'ripped leg-spinner pitching on middle and spinning past the edge',
    short: 'long-hop leg-break spitting away from the crease',
  },
  googly: {
    full: 'disguised full googly dipping and darting back in unexpectedly',
    good: 'deceptive wrong’un turning sharply against the spin',
    short: 'back-of-the-hand googly hurrying through onto the pads',
  },
  doosra: {
    full: 'full doosra sliding away from the inside half of the bat',
    good: 'clever doosra breaking away the other way off a tight length',
    short: 'quick doosra jumping off the pitch away from the arc',
  },
  arm_ball: {
    full: 'darted-in full arm ball skidding straight with the angle',
    good: 'flat, fast arm ball refusing to turn and attacking the stumps',
    short: 'skiddy arm ball hurrying low off the surface',
  },
  carrom: {
    full: 'flicked carrom ball dipping abruptly with mystery spin',
    good: 'zippy carrom ball fizzing off the seam with sharp bounce',
    short: 'short mystery carrom ball spinning unpredictably',
  },
  swing: {
    full: 'pitching-up outswinger curving gracefully in the air',
    good: 'classic late-swinging delivery probing the off-stump channel',
    short: 'back-of-a-length swinger shaping away late',
  },
  seam: {
    full: 'full seam-up delivery nibbling off the pitch',
    good: 'nippy seam-up ball jagging off the deck on a tight line',
    short: 'heavy seam delivery hitting the splice off a short length',
  },
  yorker: {
    full: 'pinpoint toe-crushing yorker right in the blockhole',
    good: 'spearing low full-toss/yorker targeting the base of middle stump',
    short: 'skiddy yorker-length attempt that stays low',
  },
  bouncer: {
    full: 'surprise slower-bouncer variation climbing toward the ribs',
    good: 'steeply rising bouncer whistling past the shoulder',
    short: 'ferocious chin-music bouncer rearing up at the helmet',
  },
};

const DELIVERY_FLAVOR_HI: Record<
  DeliveryType,
  Record<DeliveryLength, { hi: string; hinglish: string }>
> = {
  fast: {
    full: { hi: 'पैरों के पास तेज़ फुल लेंथ गेंद', hinglish: 'pairon ke paas tez full length gend' },
    good: { hi: 'तेज़ रफ़्तार गुड लेंथ गेंद', hinglish: 'tez raftaar good length gend' },
    short: { hi: 'पिच से उछलती हुई शॉर्ट गेंद', hinglish: 'pitch se uchhalti hui short gend' },
  },
  spin: {
    full: { hi: 'फ्लाइटेड स्पिन गेंद', hinglish: 'flighted spin gend' },
    good: { hi: 'घूमती हुई स्पिन गेंद', hinglish: 'ghoomti hui spin gend' },
    short: { hi: 'ज़ोरदार टर्न लेती शॉर्ट स्पिन गेंद', hinglish: 'zordaar turn leti short spin gend' },
  },
  off_spin: {
    full: { hi: 'अंदर आती हुई फ्लाइटेड ऑफ-स्पिन', hinglish: 'andar aati hui flighted off-spin' },
    good: { hi: 'काँटे की तरह घूमती ऑफ-ब्रेक', hinglish: 'kaante ki tarah ghoomti off-break' },
    short: { hi: 'तेज़ी से टर्न लेती शॉर्ट ऑफ-स्पिन', hinglish: 'tezi se turn leti short off-spin' },
  },
  leg_spin: {
    full: { hi: 'ऑफ के बाहर ललचाती लेग-ब्रेक', hinglish: 'off ke baahar lalchaati leg-break' },
    good: { hi: 'ज़बरदस्त टर्न लेती लेग-स्पिन', hinglish: 'zabardast turn leti leg-spin' },
    short: { hi: 'क्रीज़ से बाहर भागती शॉर्ट लेग-स्पिन', hinglish: 'crease se baahar bhaagti short leg-spin' },
  },
  googly: {
    full: { hi: 'चालाकी भरी फुल गुगली', hinglish: 'chaalaaki bhari full googly' },
    good: { hi: 'बल्लेबाज़ को चकमा देती गुगली', hinglish: 'ballebaaz ko chakma deti googly' },
    short: { hi: 'पैड की तरफ़ तेज़ शॉर्ट गुगली', hinglish: 'pad ki taraf tez short googly' },
  },
  doosra: {
    full: { hi: 'बल्ले से दूर फिसलता हुआ दूसरा', hinglish: 'balle se door phisalta hua doosra' },
    good: { hi: 'दूसरी दिशा में घूमता हुआ दूसरा', hinglish: 'doosri disha mein ghoomta hua doosra' },
    short: { hi: 'उछाल लेता हुआ शॉर्ट दूसरा', hinglish: 'uchhaal leta hua short doosra' },
  },
  arm_ball: {
    full: { hi: 'सीधी तेज़ आर्म बॉल', hinglish: 'seedhi tez arm ball' },
    good: { hi: 'स्टंप्स की लाइन में सीधी आर्म बॉल', hinglish: 'stumps ki line mein seedhi arm ball' },
    short: { hi: 'नीची रहती हुई तेज़ आर्म बॉल', hinglish: 'neechi rehti hui tez arm ball' },
  },
  carrom: {
    full: { hi: 'रहस्यमयी कैरम बॉल', hinglish: 'rahasyamayi carrom ball' },
    good: { hi: 'चमचमाती तेज़ कैरम बॉल', hinglish: 'chamchamaati tez carrom ball' },
    short: { hi: 'अचानक उछलती शॉर्ट कैरम बॉल', hinglish: 'achaanak uchhalti short carrom ball' },
  },
  swing: {
    full: { hi: 'हवा में लहराती आउटस्विंगर', hinglish: 'hawa mein lehraati outswinger' },
    good: { hi: 'ऑफ स्टंप के पास लेट स्विंग गेंद', hinglish: 'off stump ke paas late swing gend' },
    short: { hi: 'देर से बाहर निकलती स्विंग गेंद', hinglish: 'der se baahar nikalti swing gend' },
  },
  seam: {
    full: { hi: 'पिच से हरकत करती सीम गेंद', hinglish: 'pitch se harkat karti seam gend' },
    good: { hi: 'टप्पे के बाद काँटा बदलती सीम गेंद', hinglish: 'tappe ke baad kaanta badalti seam gend' },
    short: { hi: 'दस्तानों की ओर उठती भारी सीम गेंद', hinglish: 'dastaanon ki oar uthti bhaari seam gend' },
  },
  yorker: {
    full: { hi: 'बिल्कुल जड़ में सटीक यॉर्कर', hinglish: 'bilkul jad mein sateek yorker' },
    good: { hi: 'मिडल स्टंप की जड़ पर तेज़ यॉर्कर', hinglish: 'middle stump ki jad par tez yorker' },
    short: { hi: 'नीची रहती हुई यॉर्कर लेंथ गेंद', hinglish: 'neechi rehti hui yorker length gend' },
  },
  bouncer: {
    full: { hi: 'चौकाने वाली धीमी बाउंसर', hinglish: 'chaukaane waali dheemi bouncer' },
    good: { hi: 'कंधे की ऊँचाई तक उठती बाउंसर', hinglish: 'kandhe ki oonchaai tak uthti bouncer' },
    short: { hi: 'हेलमेट के पास गरजती तीखी बाउंसर', hinglish: 'helmet ke paas garajti teekhi bouncer' },
  },
};

const SHOT_VERB_SIX: Record<ShotType, string> = {
  drive: 'threads an effortless lofted drive straight over long-off for SIX!',
  pull: 'swivels and hammers a monstrous pull shot deep into the stands for SIX!',
  sweep: 'drops to one knee and slog-sweeps it cleanly over cow corner for SIX!',
  cut: 'slashes a fierce upper-cut flying over deep third for SIX!',
  loft: 'clears the front leg and launches a towering lofted strike into orbit for SIX!',
  defend: 'checks the swing yet the pure timing sends it sailing over the rope for SIX!',
  flick: 'whips a wristy flick off the pads high over deep square leg for SIX!',
  hook: 'takes on the short ball with a fearless hook soaring over fine leg for SIX!',
};

const SHOT_VERB_SIX_HI: Record<ShotType, { hi: string; hinglish: string }> = {
  drive: {
    hi: 'ने लॉन्ग-ऑफ के ऊपर से गगनचुंबी छक्का जड़ दिया — छह रन!',
    hinglish: 'ne long-off ke upar se gaganchumbi chhakka jad diya — chheh run!',
  },
  pull: {
    hi: 'ने घूमकर ज़बरदस्त पुल शॉट लगाया, गेंद सीधे दर्शकों के बीच छह रन!',
    hinglish: 'ne ghoomkar zabardast pull shot lagaaya, gend seedhe darshakon ke beech chheh run!',
  },
  sweep: {
    hi: 'ने घुटने पर आकर करारा स्लॉग स्वीप खेला, शानदार छक्का!',
    hinglish: 'ne ghutne par aakar karaara slog sweep khela, shaandaar chhakka!',
  },
  cut: {
    hi: 'ने थर्ड मैन के ऊपर से धमाकेदार अपर-कट खेला — छह रन!',
    hinglish: 'ne third man ke upar se dhamaakedaar upper-cut khela — chheh run!',
  },
  loft: {
    hi: 'ने फ्रंट फुट हटाकर आसमानी छक्का ठोक दिया — कमाल का प्रहार!',
    hinglish: 'ne front foot hataakar aasmaani chhakka thok diya — kamaal ka prahaar!',
  },
  defend: {
    hi: 'ने कमाल की टाइमिंग से गेंद को सीधे बाउंड्री पार पहुँचाया — छह रन!',
    hinglish: 'ne kamaal ki timing se gend ko seedhe boundary paar pahunchaaya — chheh run!',
  },
  flick: {
    hi: 'ने कलाई के जादू से डीप स्क्वेयर लेग के ऊपर छक्का जड़ दिया!',
    hinglish: 'ne kalaai ke jaadu se deep square leg ke upar chhakka jad diya!',
  },
  hook: {
    hi: 'ने बाउंसर पर निडर हुक शॉट लगाया और फाइन लेग के ऊपर छह रन बटोरे!',
    hinglish: 'ne bouncer par nidar hook shot lagaaya aur fine leg ke upar chheh run batore!',
  },
};

const SHOT_VERB_FOUR: Record<ShotType, string> = {
  drive: 'leans into a silky cover drive racing across the turf for FOUR!',
  pull: 'rocks back and cracks a commanding pull between mid-wicket and square leg for FOUR!',
  sweep: 'sweeps fine behind square with surgical precision for FOUR!',
  cut: 'opens the face and slashes a blazing square cut past point for FOUR!',
  loft: 'chips cleanly over the infield on one bounce into the boundary boards for FOUR!',
  defend: 'guides a late defensive push through the slips into the third-man fence for FOUR!',
  flick: 'clips a velvet flick through mid-wicket that speeds to the rope for FOUR!',
  hook: 'swats an audacious hook behind square for a blistering FOUR!',
};

const SHOT_VERB_FOUR_HI: Record<ShotType, { hi: string; hinglish: string }> = {
  drive: {
    hi: 'ने शानदार कवर ड्राइव जड़ा, गेंद गोली की रफ़्तार से बाउंड्री पार — चार रन!',
    hinglish: 'ne shaandaar cover drive jada, gend goli ki raftaar se boundary paar — chaar run!',
  },
  pull: {
    hi: 'ने मिड-विकेट और स्क्वेयर लेग के बीच करारा पुल शॉट मारा — चार रन!',
    hinglish: 'ne mid-wicket aur square leg ke beech karaara pull shot maara — chaar run!',
  },
  sweep: {
    hi: 'ने सटीक स्वीप शॉट खेलकर चार रन बटोर लिए!',
    hinglish: 'ne sateek sweep shot khelkar chaar run bator liye!',
  },
  cut: {
    hi: 'ने प्वॉइंट के पास से तेज़ स्क्वेयर कट लगाया — शानदार चौका!',
    hinglish: 'ne point ke paas se tez square cut lagaaya — shaandaar chauka!',
  },
  loft: {
    hi: 'ने इनफील्ड के ऊपर से गेंद को बाउंड्री की राह दिखाई — चार रन!',
    hinglish: 'ne infield ke upar se gend ko boundary ki raah dikhaayi — chaar run!',
  },
  defend: {
    hi: 'ने स्लिप के पास से चतुराई से गेंद को थर्ड मैन बाउंड्री पार भेजा — चार रन!',
    hinglish: 'ne slip ke paas se chaturaai se gend ko third man boundary paar bheja — chaar run!',
  },
  flick: {
    hi: 'ने पैरों से खूबसूरत फ्लिक खेला और गेंद चार रन के लिए पार!',
    hinglish: 'ne pairon se khoobsurat flick khela aur gend chaar run ke liye paar!',
  },
  hook: {
    hi: 'ने दमदार हुक शॉट से गेंद को बाउंड्री लाइन के पार भेजा — चार रन!',
    hinglish: 'ne damdaar hook shot se gend ko boundary line ke paar bheja — chaar run!',
  },
};

const SHOT_VERB_DOT: Record<ShotType, string> = {
  drive: 'punches the drive straight to cover — no run.',
  pull: 'swings hard at the pull but finds mid-wicket on the circle.',
  sweep: 'misses the sweep and wears it on the pad — dot ball.',
  cut: 'chops the cut straight to backward point — tight fielding.',
  loft: 'mistimes the lofted swing, beaten by the change of pace.',
  defend: 'presents the full face of the bat in a textbook forward defence.',
  flick: 'works the flick straight to short mid-wicket — dot ball.',
  hook: 'ducks late after shaping for the hook as the ball sails through.',
};

const SHOT_VERB_DOT_HI: Record<ShotType, { hi: string; hinglish: string }> = {
  drive: {
    hi: 'ने कवर की दिशा में ड्राइव खेला लेकिन सीधे फील्डर के हाथ — कोई रन नहीं।',
    hinglish: 'ne cover ki disha mein drive khela lekin seedhe fielder ke haath — koi run nahin.',
  },
  pull: {
    hi: 'ने ज़ोर से पुल किया पर मिड-विकेट पर फील्डर तैनात — डॉट बॉल।',
    hinglish: 'ne zor se pull kiya par mid-wicket par fielder tainaat — dot ball.',
  },
  sweep: {
    hi: 'स्वीप से चूके और गेंद पैड पर लगी — कोई रन नहीं।',
    hinglish: 'sweep se chooke aur gend pad par lagi — koi run nahin.',
  },
  cut: {
    hi: 'ने बैकवर्ड प्वॉइंट की ओर कट किया, चुस्त फील्डिंग — कोई रन नहीं।',
    hinglish: 'ne backward point ki oar cut kiya, chust fielding — koi run nahin.',
  },
  loft: {
    hi: 'बड़ा शॉट लगाने की कोशिश में चूक गए — डॉट बॉल।',
    hinglish: 'bada shot lagaane ki koshish mein chook gaye — dot ball.',
  },
  defend: {
    hi: 'ने पूरे बल्ले से सधा हुआ डिफेंस किया — कोई रन नहीं।',
    hinglish: 'ne poore balle se sadha hua defense kiya — koi run nahin.',
  },
  flick: {
    hi: 'ने फ्लिक किया लेकिन शॉर्ट मिड-विकेट पर गेंद रुक गई — डॉट बॉल।',
    hinglish: 'ne flick kiya lekin short mid-wicket par gend ruk gayi — dot ball.',
  },
  hook: {
    hi: 'बाउंसर के नीचे से झुके, गेंद सीधे कीपर के दस्तानों में — कोई रन नहीं।',
    hinglish: 'bouncer ke neeche se jhuke, gend seedhe keeper ke dastaanon mein — koi run nahin.',
  },
};

const SHOT_VERB_RUNS: Record<ShotType, string> = {
  drive: 'caresses a crisp drive into the deep',
  pull: 'controls a sharp pull into the gap on the leg side',
  sweep: 'rolls the wrists on a tidy sweep toward deep backward square',
  cut: 'steers a late cut down toward deep third',
  loft: 'elevates a controlled loft into vacant outfield grass',
  defend: 'drops it softly into the gap with soft hands',
  flick: 'tucks a neat flick past square leg',
  hook: 'glances an assertive hook down to fine leg',
};

const SHOT_VERB_RUNS_HI: Record<ShotType, { hi: string; hinglish: string }> = {
  drive: { hi: 'ने डीप में खूबसूरत ड्राइव खेलकर', hinglish: 'ne deep mein khoobsurat drive khelkar' },
  pull: { hi: 'ने लेग साइड के गैप में पुल करके', hinglish: 'ne leg side ke gap mein pull karke' },
  sweep: { hi: 'ने डीप स्क्वेयर की ओर स्वीप खेलकर', hinglish: 'ne deep square ki oar sweep khelkar' },
  cut: { hi: 'ने डीप थर्ड की तरफ़ लेट कट खेलकर', hinglish: 'ne deep third ki taraf late cut khelkar' },
  loft: { hi: 'ने खाली आउटफील्ड में नियंत्रित शॉट खेलकर', hinglish: 'ne khaali outfield mein niyantrit shot khelkar' },
  defend: { hi: 'ने हल्के हाथों से गैप में गेंद को धकेलकर', hinglish: 'ne halke haathon se gap mein gend ko dhakelkar' },
  flick: { hi: 'ने स्क्वेयर लेग के पार फ्लिक खेलकर', hinglish: 'ne square leg ke paar flick khelkar' },
  hook: { hi: 'ने फाइन लेग की ओर हुक शॉट खेलकर', hinglish: 'ne fine leg ki oar hook shot khelkar' },
};

const SHOT_LABEL_HI: Record<ShotType, { hi: string; hinglish: string }> = {
  drive: { hi: 'ड्राइव', hinglish: 'drive' },
  pull: { hi: 'पुल शॉट', hinglish: 'pull shot' },
  sweep: { hi: 'स्वीप', hinglish: 'sweep' },
  cut: { hi: 'कट शॉट', hinglish: 'cut shot' },
  loft: { hi: 'लॉफ्ट शॉट', hinglish: 'loft shot' },
  defend: { hi: 'डिफेंस', hinglish: 'defense' },
  flick: { hi: 'फ्लिक', hinglish: 'flick' },
  hook: { hi: 'हुक शॉट', hinglish: 'hook shot' },
};

const WICKET_FLAVOR: Record<
  WicketKind,
  (bowler: string, striker: string, shot: ShotType, deliveryDesc: string) => string
> = {
  Bowled: (bowler, striker, shot, deliveryDesc) =>
    `CLEAN BOWLED! ${bowler} sends down a ${deliveryDesc} — ${striker} swings for a ${shot.toUpperCase()} and the timber is shattered!`,
  Caught: (bowler, striker, shot, deliveryDesc) =>
    `OUT! CAUGHT! ${striker} tries a ${shot.toUpperCase()} against ${bowler}'s ${deliveryDesc}, slices it high, and the fielder pouches it safely!`,
  LBW: (bowler, striker, shot, deliveryDesc) =>
    `PLUMB LBW! ${bowler} spears in a ${deliveryDesc}; ${striker} misses the ${shot.toUpperCase()} and the finger goes straight up!`,
  Stumped: (bowler, striker, shot, deliveryDesc) =>
    `STUMPED IN A FLASH! ${striker} charges down for a ${shot.toUpperCase()}, beaten by ${bowler}'s ${deliveryDesc}, and the keeper whips the bails off!`,
};

const WICKET_FLAVOR_HI: Record<
  WicketKind,
  (
    bowler: string,
    striker: string,
    shot: ShotType,
    deliveryHi: string,
    deliveryHinglish: string
  ) => { hi: string; hinglish: string }
> = {
  Bowled: (bowler, striker, shot, deliveryHi, deliveryHinglish) => ({
    hi: `क्लीन बोल्ड! ${bowler} की ${deliveryHi} पर ${striker} ने ${SHOT_LABEL_HI[shot].hi} खेलना चाहा और स्टंप्स बिखर गए!`,
    hinglish: `Clean bowled! ${bowler} ki ${deliveryHinglish} par ${striker} ne ${SHOT_LABEL_HI[shot].hinglish} khelna chaaha aur stumps bikhar gaye!`,
  }),
  Caught: (bowler, striker, shot, deliveryHi, deliveryHinglish) => ({
    hi: `आउट! कैच! ${bowler} की ${deliveryHi} पर ${striker} ने ${SHOT_LABEL_HI[shot].hi} हवा में खेला और फील्डर ने शानदार कैच लपका!`,
    hinglish: `Out! Catch! ${bowler} ki ${deliveryHinglish} par ${striker} ne ${SHOT_LABEL_HI[shot].hinglish} hawa mein khela aur fielder ne shaandaar catch lapka!`,
  }),
  LBW: (bowler, striker, shot, deliveryHi, deliveryHinglish) => ({
    hi: `सटीक एलबीडब्ल्यू! ${bowler} की ${deliveryHi} पर ${striker} ${SHOT_LABEL_HI[shot].hi} से चूक गए और अंपायर की उंगली तुरंत ऊपर!`,
    hinglish: `Sateek LBW! ${bowler} ki ${deliveryHinglish} par ${striker} ${SHOT_LABEL_HI[shot].hinglish} se chook gaye aur umpire ki ungli turant upar!`,
  }),
  Stumped: (bowler, striker, shot, deliveryHi, deliveryHinglish) => ({
    hi: `बिजली की रफ़्तार से स्टंपिंग! ${bowler} की ${deliveryHi} से ${striker} चकमा खाए और विकेटकीपर ने गिल्लियाँ बिखेर दीं!`,
    hinglish: `Bijli ki raftaar se stumping! ${bowler} ki ${deliveryHinglish} se ${striker} chakma khaaye aur wicketkeeper ne gilliyaan bikher deen!`,
  }),
};

export interface BilingualCommentary {
  en: string;
  hi: string;
  hinglish: string;
}

export function buildBilingualDeliveryCommentary(params: {
  bowlerName: string;
  strikerName: string;
  deliveryType: DeliveryType;
  deliveryLength: DeliveryLength;
  shot: ShotType;
  runs: number;
  isWicket: boolean;
  wicketKind?: WicketKind;
  pitchCondition?: PitchCondition;
  weatherCondition?: WeatherCondition;
  bowlingSide?: 'over' | 'round';
  paceSpeedKph?: number;
  spinDegree?: number;
  shotPowerPct?: number;
  shotElevation?: ShotElevation;
}): BilingualCommentary {
  const {
    bowlerName,
    strikerName,
    deliveryType,
    deliveryLength,
    shot,
    runs,
    isWicket,
    wicketKind,
    pitchCondition,
    weatherCondition,
    bowlingSide,
    paceSpeedKph,
    spinDegree,
    shotPowerPct,
    shotElevation,
  } = params;

  const sideTag = bowlingSide === 'round' ? ' from around the wicket' : '';
  const sideTagHi = bowlingSide === 'round' ? ' राउंड द विकेट से' : '';
  const sideTagHinglish = bowlingSide === 'round' ? ' round the wicket se' : '';

  const deliveryMetricTag =
    typeof spinDegree === 'number'
      ? ` (${spinDegree}° spin)`
      : typeof paceSpeedKph === 'number'
      ? ` (${paceSpeedKph} kph)`
      : '';
  const deliveryMetricTagHi =
    typeof spinDegree === 'number'
      ? ` (${spinDegree}° स्पिन)`
      : typeof paceSpeedKph === 'number'
      ? ` (${paceSpeedKph} किमी/घंटा)`
      : '';
  const deliveryMetricTagHinglish =
    typeof spinDegree === 'number'
      ? ` (${spinDegree} degree spin)`
      : typeof paceSpeedKph === 'number'
      ? ` (${paceSpeedKph} kph)`
      : '';

  const deliveryDesc = `${DELIVERY_FLAVOR[deliveryType][deliveryLength]}${deliveryMetricTag}${sideTag}`;
  const hiFlavor = DELIVERY_FLAVOR_HI[deliveryType][deliveryLength];
  const deliveryHi = `${hiFlavor.hi}${deliveryMetricTagHi}${sideTagHi}`;
  const deliveryHinglish = `${hiFlavor.hinglish}${deliveryMetricTagHinglish}${sideTagHinglish}`;

  const pitchTag =
    pitchCondition === 'green'
      ? ' off the green seamers deck'
      : pitchCondition === 'dry'
      ? ' off the dry turning surface'
      : pitchCondition === 'hard'
      ? ' off the hard true surface'
      : '';
  const pitchTagHi =
    pitchCondition === 'green'
      ? ' हरी पिच पर'
      : pitchCondition === 'dry'
      ? ' सूखी स्पिन पिच पर'
      : '';
  const pitchTagHinglish =
    pitchCondition === 'green'
      ? ' hari pitch par'
      : pitchCondition === 'dry'
      ? ' sookhi spin pitch par'
      : '';

  const weatherTag =
    weatherCondition === 'overcast' &&
    (deliveryType === 'swing' || deliveryType === 'seam' || deliveryType === 'fast')
      ? ' under heavy overcast skies'
      : weatherCondition === 'drizzle'
      ? ' through passing drizzle'
      : weatherCondition === 'windy' && (shot === 'loft' || shot === 'hook')
      ? ' against the gusting crosswind'
      : '';

  if (isWicket) {
    const kind = wicketKind ?? 'Bowled';
    const wHi = WICKET_FLAVOR_HI[kind](
      bowlerName,
      strikerName,
      shot,
      `${deliveryHi}${pitchTagHi}`,
      `${deliveryHinglish}${pitchTagHinglish}`
    );
    return {
      en: `${WICKET_FLAVOR[kind](bowlerName, strikerName, shot, deliveryDesc)}${pitchTag ? ` (${pitchTag.trim()})` : ''}${weatherTag ? ` — ${weatherTag.trim()}` : ''}`,
      hi: wHi.hi,
      hinglish: wHi.hinglish,
    };
  }

  const isAerial = shotElevation === 'lofted';
  const isCarpet = shotElevation === 'grounded';
  const powerTagEn =
    typeof shotPowerPct === 'number'
      ? shotPowerPct <= 35
        ? ' with soft hands'
        : shotPowerPct >= 90
        ? ' with full power'
        : ''
      : '';

  if (runs === 6) {
    const s6 = SHOT_VERB_SIX_HI[shot];
    return {
      en: `${bowlerName} bowls a ${deliveryDesc}${pitchTag}${weatherTag}. ${strikerName} ${SHOT_VERB_SIX[shot]}`,
      hi: `${bowlerName} की ${deliveryHi}${pitchTagHi} पर ${strikerName} ${s6.hi}`,
      hinglish: `${bowlerName} ki ${deliveryHinglish}${pitchTagHinglish} par ${strikerName} ${s6.hinglish}`,
    };
  }

  if (runs === 4) {
    const s4 = SHOT_VERB_FOUR_HI[shot];
    const fourStyleEn = isAerial
      ? ' (lofted cleanly over the ring!)'
      : isCarpet
      ? ' — crisp along the ground!'
      : '';
    const fourStyleHi = isAerial
      ? ' हवा में बेहतरीन लॉफ्टेड शॉट!'
      : isCarpet
      ? ' ज़मीन के सहारे शानदार चौका!'
      : '';
    return {
      en: `${bowlerName} fires a ${deliveryDesc}. ${strikerName} ${SHOT_VERB_FOUR[shot]}${fourStyleEn}`,
      hi: `${bowlerName} ने डाली ${deliveryHi}${pitchTagHi}। ${strikerName} ${s4.hi}${fourStyleHi}`,
      hinglish: `${bowlerName} ne daali ${deliveryHinglish}${pitchTagHinglish}. ${strikerName} ${s4.hinglish}`,
    };
  }

  if (runs === 0) {
    const s0 = SHOT_VERB_DOT_HI[shot];
    return {
      en: `${bowlerName} delivers a ${deliveryDesc}; ${strikerName} ${SHOT_VERB_DOT[shot]}`,
      hi: `${bowlerName} की ${deliveryHi}; ${strikerName} ${s0.hi}`,
      hinglish: `${bowlerName} ki ${deliveryHinglish}; ${strikerName} ${s0.hinglish}`,
    };
  }

  const runLabel = runs === 1 ? '1 quick run' : `${runs} well-ran runs`;
  const runLabelHi = runs === 1 ? '1 तेज़ रन लिया।' : `${runs} बेहतरीन रन दौड़े।`;
  const runLabelHinglish = runs === 1 ? '1 tez run liya.' : `${runs} behtareen run daude.`;
  const elevRunEn = isAerial ? ' in the air over the inner ring' : isCarpet ? ' along the turf' : '';
  const sRuns = SHOT_VERB_RUNS_HI[shot];
  return {
    en: `${bowlerName} sends down a ${deliveryDesc}. ${strikerName} ${SHOT_VERB_RUNS[shot]}${elevRunEn}${powerTagEn} for ${runLabel}.`,
    hi: `${bowlerName} की ${deliveryHi} पर ${strikerName} ${sRuns.hi} ${runLabelHi}`,
    hinglish: `${bowlerName} ki ${deliveryHinglish} par ${strikerName} ${sRuns.hinglish} ${runLabelHinglish}`,
  };
}

export function buildDeliveryCommentary(params: {
  bowlerName: string;
  strikerName: string;
  deliveryType: DeliveryType;
  deliveryLength: DeliveryLength;
  shot: ShotType;
  runs: number;
  isWicket: boolean;
  wicketKind?: WicketKind;
  pitchCondition?: PitchCondition;
  weatherCondition?: WeatherCondition;
  bowlingSide?: 'over' | 'round';
  paceSpeedKph?: number;
  spinDegree?: number;
  shotPowerPct?: number;
  shotElevation?: ShotElevation;
}): string {
  return buildBilingualDeliveryCommentary(params).en;
}

export function buildMatchIntroBilingual(params: {
  stadiumName: string;
  stadiumCity: string;
  openingPair: string;
  bowlerName: string;
  formatTag: string;
  userBatsFirst: boolean;
  isPvp: boolean;
}): BilingualCommentary {
  const { stadiumName, stadiumCity, openingPair, bowlerName, formatTag, userBatsFirst, isPvp } =
    params;
  const venueEn = `${stadiumName}, ${stadiumCity}`;
  const en = isPvp
    ? `${formatTag} at ${venueEn} (PvP) underway! ${bowlerName} to bowl to ${openingPair}.`
    : userBatsFirst
    ? `${formatTag} at ${venueEn} underway! ${openingPair} walk out to face ${bowlerName}. Choose your shot!`
    : `${formatTag} at ${venueEn} underway! ${bowlerName} has the new ball against ${openingPair}. Choose your delivery!`;

  const hi = `${stadiumName}, ${stadiumCity} में मुकाबला शुरू! ${openingPair} के सामने ${bowlerName} गेंदबाज़ी की शुरुआत कर रहे हैं।`;
  const hinglish = `${stadiumName}, ${stadiumCity} mein muqaabla shuru! ${openingPair} ke saamne ${bowlerName} gendbaazi ki shuruat kar rahe hain.`;
  return { en, hi, hinglish };
}

export function buildFollowOnCommentaryBilingual(params: {
  enforced: boolean;
  enforcingTeamCode: string;
  followingTeamCode: string;
  deficit: number;
  openingPair: string;
  bowlerName: string;
}): BilingualCommentary {
  const { enforced, enforcingTeamCode, followingTeamCode, deficit, openingPair, bowlerName } =
    params;
  if (enforced) {
    return {
      en: `FOLLOW-ON ENFORCED! Leading by ${deficit} runs, ${enforcingTeamCode} ask ${followingTeamCode} to bat again in the 3rd innings — ${openingPair} face ${bowlerName}.`,
      hi: `फॉलो-ऑन लागू! ${deficit} रनों की बढ़त के बाद ${enforcingTeamCode} ने ${followingTeamCode} को फिर से बल्लेबाज़ी के लिए बुलाया — ${openingPair} के सामने ${bowlerName}।`,
      hinglish: `Follow-on laagu! ${deficit} runon ki badhat ke baad ${enforcingTeamCode} ne ${followingTeamCode} ko phir se ballebaazi ke liye bulaaya — ${openingPair} ke saamne ${bowlerName}.`,
    };
  }
  return {
    en: `FOLLOW-ON DECLINED! Leading by ${deficit} runs, ${enforcingTeamCode} opt to bat their 2nd innings — ${openingPair} walk out against ${bowlerName}.`,
    hi: `फॉलो-ऑन अस्वीकार! ${deficit} रनों की बढ़त के बावजूद ${enforcingTeamCode} ने खुद बल्लेबाज़ी चुनी — ${openingPair} के सामने ${bowlerName}।`,
    hinglish: `Follow-on asweekaar! ${deficit} runon ki badhat ke baawajood ${enforcingTeamCode} ne khud ballebaazi chuni — ${openingPair} ke saamne ${bowlerName}.`,
  };
}

export function translateEventCommentaryToHindi(enText: string): {
  hi: string;
  hinglish: string;
} {
  if (!enText) return { hi: '', hinglish: '' };
  const lower = enText.toLowerCase();

  if (lower.includes('follow-on enforced')) {
    return {
      hi: `फॉलो-ऑन लागू किया गया! विपक्षी टीम फिर से बल्लेबाज़ी करने उतर रही है।`,
      hinglish: `Follow-on laagu kiya gaya! Vipakshi team phir se ballebaazi karne utar rahi hai.`,
    };
  }
  if (lower.includes('follow-on declined')) {
    return {
      hi: `कप्तान ने फॉलो-ऑन नहीं दिया — अपनी दूसरी पारी खेलने का फैसला!`,
      hinglish: `Kaptaan ne follow-on nahi diya — apni doosri paari khelne ka faisla!`,
    };
  }
  if (lower.includes('drs verdict:') && lower.includes('not out')) {
    return {
      hi: `डीआरएस फैसला: बल्लेबाज़ सुरक्षित — नॉट आउट! ${enText.replace(/^DRS VERDICT:\s*/i, '')}`,
      hinglish: `DRS faisla: Ballebaaz surakshit — NOT OUT!`,
    };
  }
  if (lower.includes('drs verdict:') && lower.includes('out')) {
    return {
      hi: `डीआरएस फैसला: थर्ड अंपायर ने दिया आउट!`,
      hinglish: `DRS faisla: Third umpire ne diya OUT!`,
    };
  }
  if (lower.includes('3rd umpire') || lower.includes('third umpire') || lower.includes('drs')) {
    return {
      hi: `थर्ड अंपायर रिव्यू जारी — डीआरएस पर बड़ा फैसला आने वाला है!`,
      hinglish: `Third umpire review jaari — DRS par bada faisla aane waala hai!`,
    };
  }
  if (lower.includes('end of over')) {
    return {
      hi: `ओवर समाप्त! अब अगले गेंदबाज़ मोर्चे पर आ रहे हैं।`,
      hinglish: `Over samaapt! Ab agle gendbaaz morche par aa rahe hain.`,
    };
  }
  if (lower.includes('2nd innings underway') || lower.includes('chase ') || lower.includes('defend ')) {
    return {
      hi: `दूसरी पारी की शुरुआत! लक्ष्य का पीछा करने उतरे सलामी बल्लेबाज़।`,
      hinglish: `Doosri paari ki shuruat! Lakshya ka peechha karne utre salaami ballebaaz.`,
    };
  }
  if (lower.includes('rain delay') || lower.includes('dls')) {
    return {
      hi: `बारिश के कारण खेल रुका — डकवर्थ-लुईस (DLS) नियम से ओवर और लक्ष्य संशोधित।`,
      hinglish: `Baarish ke kaaran khel ruka — DLS niyam se overs aur lakshya sanshodhit.`,
    };
  }
  if (lower.includes('stumps on day')) {
    return {
      hi: `आज के दिन का खेल समाप्त (स्टंप्स)! कल फिर होगा रोमांचक मुकाबला।`,
      hinglish: `Aaj ke din ka khel samaapt! Kal phir hoga romaanchak muqaabla.`,
    };
  }
  if (lower.includes('declared')) {
    return {
      hi: `कप्तान ने पारी घोषित की! अब विरोधी टीम बल्लेबाज़ी के लिए उतरेगी।`,
      hinglish: `Kaptaan ne paari ghoshit ki! Ab virodhi team ballebaazi ke liye utregi.`,
    };
  }
  if (lower.includes('walks out to join')) {
    const parts = enText.split(' walks out to join ');
    const batter = parts[0] ?? 'नए बल्लेबाज़';
    return {
      hi: `${batter} अब क्रीज़ पर आ चुके हैं — पारी को संभालने की ज़िम्मेदारी!`,
      hinglish: `${batter} ab crease par aa chuke hain — paari ko sambhaalne ki zimmedaari!`,
    };
  }
  if (lower.includes('match complete') || lower.includes('won by') || lower.includes('match tied') || lower.includes('match drawn')) {
    return {
      hi: `मैच समाप्त! शानदार मुकाबले का रोमांचक नतीजा: ${enText}`,
      hinglish: `Match samaapt! Shaandaar muqaable ka romaanchak nateeja.`,
    };
  }

  return {
    hi: enText,
    hinglish: enText,
  };
}

export function getCommentaryEntryText(
  entry: Pick<CommentaryEntry, 'text' | 'textHi'>,
  language: CommentaryLanguage
): string {
  if (language === 'hi') {
    if (entry.textHi && entry.textHi.trim().length > 0) return entry.textHi;
    return translateEventCommentaryToHindi(entry.text).hi;
  }
  return entry.text;
}
