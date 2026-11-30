/* Hududlar: tumanlar boʻyicha anonim kuzatuv va yaqin muassasalarni koʻrsatish uchun. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SY_REGIONS = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const REGIONS = [
    { id: "qashqadaryo", name: "Qashqadaryo viloyati", districts: ["Qarshi shahri", "Shahrisabz shahri", "Qarshi tumani", "Shahrisabz tumani", "Kitob tumani", "Yakkabogʻ tumani", "Gʻuzor tumani", "Dehqonobod tumani", "Qamashi tumani", "Kasbi tumani", "Koson tumani", "Mirishkor tumani", "Muborak tumani", "Nishon tumani", "Chiroqchi tumani", "Koʻkdala tumani"] },
    { id: "toshkent_sh", name: "Toshkent shahri", districts: [] },
    { id: "toshkent", name: "Toshkent viloyati", districts: [] },
    { id: "andijon", name: "Andijon viloyati", districts: [] },
    { id: "buxoro", name: "Buxoro viloyati", districts: [] },
    { id: "fargona", name: "Fargʻona viloyati", districts: [] },
    { id: "jizzax", name: "Jizzax viloyati", districts: [] },
    { id: "xorazm", name: "Xorazm viloyati", districts: [] },
    { id: "namangan", name: "Namangan viloyati", districts: [] },
    { id: "navoiy", name: "Navoiy viloyati", districts: [] },
    { id: "samarqand", name: "Samarqand viloyati", districts: [] },
    { id: "surxondaryo", name: "Surxondaryo viloyati", districts: [] },
    { id: "sirdaryo", name: "Sirdaryo viloyati", districts: [] },
    { id: "qoraqalpogiston", name: "Qoraqalpogʻiston Respublikasi", districts: [] }
  ];
  const valid = (region, district) => {
    const r = REGIONS.find(x => x.id === region);
    if (!r) return false;
    return !district || !r.districts.length || r.districts.includes(district);
  };
  return { REGIONS, valid };
});
