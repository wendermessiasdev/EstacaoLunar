// Visualização independente da consulta às fases do USNO.
(() => {
  const disc = document.getElementById("moon-visual");
  const size = 384;
  const radians = Math.PI / 180;
  const imageUrls = new Map();
  // Quadros anuais publicados pela NASA, úteis se o navegador bloquear a API por CORS.
  const annualFrames = { 2026: 5587, 2027: 5691 };
  let texture;
  let currentLayer = null;
  let requestId = 0;
  let controller = null;

  // Textura determinística usada apenas quando a imagem da NASA não está disponível.
  function getTexture() {
    if (texture) return texture;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    const pixels = ctx.createImageData(size, size);
    let seed = 1637;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const i = (y * size + x) * 4;
        const value = 155 + 12 * Math.sin(x / 19 + Math.sin(y / 27))
          + 9 * Math.cos(y / 13 + x / 31) + (random() - .5) * 22;
        pixels.data.set([value, value, value, 255], i);
      }
    }
    ctx.putImageData(pixels, 0, 0);
    // Regiões escuras e crateras de tamanhos variados.
    for (let i = 0; i < 28; i += 1) {
      const x = random() * size;
      const y = random() * size;
      const radius = 10 + random() * 36;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, "rgba(45,45,45,.35)");
      gradient.addColorStop(1, "rgba(45,45,45,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (let i = 0; i < 200; i += 1) {
      const x = random() * size;
      const y = random() * size;
      const radius = 1 + Math.pow(random(), 3) * 14;
      const distance = Math.hypot(x - size / 2, y - size / 2) / (size / 2);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, Math.sqrt(Math.max(.18, 1 - distance * distance)));
      const gradient = ctx.createRadialGradient(-radius * .18, -radius * .18, 0, 0, 0, radius);
      gradient.addColorStop(0, "rgba(65,65,65,.38)");
      gradient.addColorStop(.65, "rgba(95,95,95,.24)");
      gradient.addColorStop(.82, "rgba(235,235,235,.38)");
      gradient.addColorStop(1, "rgba(180,180,180,0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    texture = ctx.getImageData(0, 0, size, size).data;
    return texture;
  }

  // Aproxima a elongação lunar a partir das longitudes eclípticas.
  function lunarElongation(date) {
    const d = date.getTime() / 86400000 - 10957.5;
    const sin = (degrees) => Math.sin(degrees * radians);
    const solarAnomaly = 357.5291 + .98560028 * d;
    const sun = 280.46646 + .98564736 * d + 1.9146 * sin(solarAnomaly) + .02 * sin(2 * solarAnomaly);
    const anomaly = 134.963 + 13.064993 * d;
    const elongation = 297.8501921 + 12.19074912 * d;
    const latitudeArgument = 93.272095 + 13.22935024 * d;
    const moon = 218.316 + 13.176396 * d + 6.289 * sin(anomaly)
      + 1.274 * sin(2 * elongation - anomaly) + .658 * sin(2 * elongation)
      + .214 * sin(2 * anomaly) - .186 * sin(solarAnomaly) - .114 * sin(2 * latitudeArgument);
    return (moon - sun) * radians;
  }

  function drawFallback(date) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    canvas.className = "moon-surface";
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(size, size);
    const surface = getTexture();
    const angle = lunarElongation(date);
    const lightX = Math.sin(angle);
    const lightZ = -Math.cos(angle);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const nx = (x + .5 - size / 2) / (size / 2);
        const ny = (y + .5 - size / 2) / (size / 2);
        const r2 = nx * nx + ny * ny;
        if (r2 >= 1) continue;
        const nz = Math.sqrt(1 - r2);
        const light = nx * lightX + nz * lightZ;
        const brightness = .025 + .975 * Math.pow(Math.max(0, light), .55);
        const i = (y * size + x) * 4;
        const value = Math.min(255, surface[i] * 1.28 * brightness);
        image.data[i] = value * 1.02;
        image.data[i + 1] = value;
        image.data[i + 2] = value * .95;
        image.data[i + 3] = Math.min(255, (1 - Math.sqrt(r2)) * size * 128);
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }

  function show(node) {
    const layer = document.createElement("div");
    layer.className = "moon-layer";
    layer.appendChild(node);
    disc.appendChild(layer);
    const previous = currentLayer;
    currentLayer = layer;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (currentLayer !== layer) return;
      layer.classList.add("is-visible");
      if (previous) {
        previous.classList.remove("is-visible");
        setTimeout(() => previous.remove(), 900);
      }
    }));
  }

  function loadImage(url, signal) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.className = "moon-surface";
      image.alt = "";
      const cleanup = () => {
        image.onload = image.onerror = null;
        signal.removeEventListener("abort", abort);
      };
      const abort = () => {
        cleanup();
        image.src = "";
        reject(new Error("Consulta cancelada"));
      };
      image.onload = () => { cleanup(); resolve(image); };
      image.onerror = () => { cleanup(); reject(new Error("Imagem indisponível")); };
      if (signal.aborted) { abort(); return; }
      signal.addEventListener("abort", abort, { once: true });
      image.src = url;
    });
  }

  function annualFrameUrl(date) {
    const hour = new Date(Math.round(date.getTime() / 3600000) * 3600000);
    const year = hour.getUTCFullYear();
    const page = annualFrames[year];
    if (!page) return null;
    const frame = Math.round((hour.getTime() - Date.UTC(year, 0, 1)) / 3600000) + 1;
    const group = Math.floor(page / 100) * 100;
    return `https://svs.gsfc.nasa.gov/vis/a000000/a${String(group).padStart(6, "0")}/a${String(page).padStart(6, "0")}/frames/730x730_1x1_30p/moon.${String(frame).padStart(4, "0")}.jpg`;
  }

  async function update(selectedDate) {
    const id = ++requestId;
    if (controller) controller.abort();
    controller = new AbortController();
    const signal = controller.signal;
    // Hoje usa o instante atual. Outras datas usam o meio-dia local.
    const now = new Date();
    const date = selectedDate.toDateString() === now.toDateString()
      ? now : new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 12);
    if (!currentLayer) showFallback(date, id);
    const year = date.getUTCFullYear();
    if (year < 2011 || year > now.getUTCFullYear() + 1) {
      if (id === requestId && currentLayer?.dataset.fallback !== String(id)) showFallback(date, id);
      return;
    }
    const stamp = date.toISOString().slice(0, 16);
    const controllerForRequest = controller;
    const timeout = setTimeout(() => controllerForRequest.abort(), 8000);
    const preview = setTimeout(() => {
      if (id === requestId && currentLayer?.dataset.fallback !== String(id)) showFallback(date, id);
    }, 350);
    try {
      let url = imageUrls.get(stamp);
      if (!url) {
        const response = await fetch(`https://svs.gsfc.nasa.gov/api/dialamoon/${stamp}`, { signal });
        if (!response.ok) throw new Error("NASA indisponível");
        const data = await response.json();
        url = data.image?.url;
        if (!url || !url.startsWith("https://svs.gsfc.nasa.gov/")) throw new Error("Imagem inválida");
        if (imageUrls.size >= 24) imageUrls.delete(imageUrls.keys().next().value);
        imageUrls.set(stamp, url);
      }
      const image = await loadImage(url, signal);
      if (id === requestId) show(image);
    } catch (error) {
      if (id !== requestId) return;
      const directUrl = annualFrameUrl(date);
      if (directUrl) {
        const directController = new AbortController();
        controller = directController;
        const directTimeout = setTimeout(() => directController.abort(), 6000);
        try {
          const image = await loadImage(directUrl, directController.signal);
          if (id === requestId) show(image);
          return;
        } catch (directError) {
          // Sem o quadro publicado, mantém a ilustração local.
        } finally {
          clearTimeout(directTimeout);
        }
      }
      if (id === requestId && currentLayer?.dataset.fallback !== String(id)) showFallback(date, id);
    } finally {
      clearTimeout(timeout);
      clearTimeout(preview);
    }
  }

  function showFallback(date, id) {
    show(drawFallback(date));
    currentLayer.dataset.fallback = String(id);
  }

  window.MoonVisual = { update };
})();
