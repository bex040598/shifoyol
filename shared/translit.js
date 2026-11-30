/* Oʻzbek lotin -> kirill transliteratsiyasi (interfeys uchun). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SY_TRANSLIT = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const APO = "[ʻʼ'‘’`]";
  const RULES = [
    [new RegExp("o" + APO, "g"), "ў"], [new RegExp("O" + APO, "g"), "Ў"],
    [new RegExp("g" + APO, "g"), "ғ"], [new RegExp("G" + APO, "g"), "Ғ"],
    [/sh/g, "ш"], [/Sh|SH/g, "Ш"], [/ch/g, "ч"], [/Ch|CH/g, "Ч"],
    [/yo/g, "ё"], [/Yo|YO/g, "Ё"], [/yu/g, "ю"], [/Yu|YU/g, "Ю"], [/ya/g, "я"], [/Ya|YA/g, "Я"],
    [/ye/g, "е"], [/Ye|YE/g, "Е"],
    [/(^|[^a-zA-Zа-яА-ЯўғқҳЎҒҚҲ])e/g, "$1э"], [/(^|[^a-zA-Zа-яА-ЯўғқҳЎҒҚҲ])E/g, "$1Э"],
    [new RegExp(APO, "g"), "ъ"]
  ];
  const MAP = { a:"а",b:"б",d:"д",e:"е",f:"ф",g:"г",h:"ҳ",i:"и",j:"ж",k:"к",l:"л",m:"м",n:"н",o:"о",p:"п",q:"қ",r:"р",s:"с",t:"т",u:"у",v:"в",x:"х",y:"й",z:"з" };
  function toCyr(s) {
    // URL, email, raqamli belgilar va lotincha atamalar (MVP, PWA) oʻzgarmaydi
    return String(s).split(/(\bhttps?:\/\/\S+|\S+@\S+|\b[A-Z]{2,}\b)/).map((part, i) => {
      if (i % 2) return part;
      let t = part;
      for (const [re, to] of RULES) t = t.replace(re, to);
      return t.replace(/[a-zA-Z]/g, ch => { const c = MAP[ch.toLowerCase()]; return c ? (ch === ch.toLowerCase() ? c : c.toUpperCase()) : ch; });
    }).join("");
  }
  return { toCyr };
});
