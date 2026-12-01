// Rolling drum counter, like a car's odometer (idea from tactile-ui-free, MIT).
export function digitsFor(value, width) {
  const n = Math.max(0, Math.floor(Number(value) || 0));
  const max = 10 ** width - 1;
  return String(Math.min(n, max)).padStart(width, '0').split('').map(Number);
}

export function createOdometer(el, width = 4) {
  el.classList.add('odometer');
  el.setAttribute('role', 'img');
  el.replaceChildren();
  const strips = [];
  for (let i = 0; i < width; i++) {
    const drum = document.createElement('span');
    drum.className = 'drum';
    const win = document.createElement('span');
    win.className = 'win';
    const strip = document.createElement('span');
    strip.className = 'strip';
    strip.textContent = '0123456789';
    win.append(strip);
    drum.append(win);
    el.append(drum);
    strips.push(strip);
  }
  function set(value) {
    const ds = digitsFor(value, width);
    ds.forEach((d, i) => { strips[i].style.transform = `translateY(${-d}em)`; });
    el.setAttribute('aria-label', String(Number(ds.join(''))));
    el.dataset.value = String(Number(ds.join('')));
  }
  set(0);
  return { set };
}
