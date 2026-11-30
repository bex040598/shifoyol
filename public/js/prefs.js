// Sahifa chizilishidan oldin kontrast va shrift sozlamasini qoʻllash (miltillashsiz)
(function () {
  try {
    var c = localStorage.getItem("sy_contrast"), s = localStorage.getItem("sy_size");
    if (c === '"strong"') document.documentElement.dataset.contrast = "strong";
    if (s === '"1"' || s === '"2"') document.documentElement.dataset.size = JSON.parse(s);
  } catch (e) {}
})();
