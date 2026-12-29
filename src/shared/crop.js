// «ظبط الصورة»: يحرّكها بصباعه ويكبّرها بصباعين أو بالشريط، واللي جوه الدايرة هو اللي هيظهر
const SIZE = 320;
const MAX_ZOOM = 4;

async function load(file) {
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    return image;
  } finally {
    setTimeout(() => URL.revokeObjectURL(image.src), 60000);
  }
}

// بترجع canvas مربع، أو null لو رجع في كلامه. بترمي خطأ لو الملف مش صورة
export async function cropPhoto(file) {
  const image = await load(file);
  const dialog = document.createElement('dialog');
  dialog.className = 'crop';
  dialog.innerHTML = `
    <h2>ظبط الصورة</h2>
    <p>حرّكها لحد ما وشك يبقى في النص</p>
    <canvas width="${SIZE}" height="${SIZE}"></canvas>
    <input type="range" min="1" max="${MAX_ZOOM}" step="0.01" value="1" aria-label="كبّر الصورة">
    <div class="pair"><button class="btn plain" value="">رجوع</button><button class="btn" value="ok">تمام</button></div>`;
  const canvas = dialog.querySelector('canvas');
  const slider = dialog.querySelector('input');
  const context = canvas.getContext('2d');
  const fit = SIZE / Math.min(image.naturalWidth, image.naturalHeight);
  let zoom = 1;
  // السيلفي وشه بيبقى فوق النص شوية
  let x = image.naturalWidth / 2;
  let y = image.naturalHeight * (image.naturalHeight > image.naturalWidth ? 0.44 : 0.5);

  function draw() {
    const half = SIZE / 2 / (fit * zoom);
    x = Math.min(Math.max(x, half), image.naturalWidth - half);
    y = Math.min(Math.max(y, half), image.naturalHeight - half);
    context.drawImage(image, x - half, y - half, half * 2, half * 2, 0, 0, SIZE, SIZE);
  }
  function setZoom(value) {
    zoom = Math.min(Math.max(value, 1), MAX_ZOOM);
    slider.value = zoom;
    draw();
  }

  const fingers = new Map();
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  canvas.addEventListener('pointermove', (event) => {
    const last = fingers.get(event.pointerId);
    if (!last) return;
    const before = fingers.size > 1 ? spread() : 0;
    const scale = (canvas.clientWidth / SIZE) * fit * zoom * fingers.size;
    x -= (event.clientX - last.x) / scale;
    y -= (event.clientY - last.y) / scale;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (before) setZoom((zoom * spread()) / before);
    else draw();
  });
  for (const name of ['pointerup', 'pointercancel'])
    canvas.addEventListener(name, (event) => fingers.delete(event.pointerId));
  slider.addEventListener('input', () => setZoom(Number(slider.value)));

  return new Promise((resolve) => {
    dialog.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (button) dialog.close(button.value);
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'ok' ? canvas : null);
    });
    draw();
    document.body.append(dialog);
    dialog.showModal();
  });
}
