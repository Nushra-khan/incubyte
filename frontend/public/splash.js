// Each flap spins through letters, then settles on its letter of DEPARTURES, left to right.
(function () {
  window.__splashStart = Date.now();
  var word = 'DEPARTURES';
  var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  var box = document.getElementById('splash-flaps');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var flaps = word.split('').map(function (letter) {
    var el = document.createElement('span');
    el.className = 'splash-flap' + (still ? ' settled' : '');
    el.textContent = still ? letter : ' ';
    box.appendChild(el);
    return el;
  });
  if (still) return;
  var ticks = 0;
  var timer = setInterval(function () {
    ticks++;
    flaps.forEach(function (el, i) {
      if (el.className.indexOf('settled') > -1) return;
      if (ticks > 6 + i * 2) {
        el.textContent = word[i];
        el.className += ' settled';
      } else {
        el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
      }
    });
    if (ticks > 6 + word.length * 2) clearInterval(timer);
  }, 55);
})();
