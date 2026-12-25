/* Populate the fixed media sections when original files are available.
   Update media.json and place the originals in assets/sleep-study/. */
(() => {
  const assetRoot = new URL('../../assets/sleep-study/', location.href);
  const allowed = {
    graphs: /\.(png|jpe?g|webp)$/i,
    reports: /\.pdf$/i,
    videos: /\.(mp4|webm)$/i,
  };
  const fileUrl = (name, extension) => {
    if (typeof name !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._ -]*$/.test(name) || !extension.test(name)) return null;
    return new URL(encodeURIComponent(name), assetRoot).href;
  };
  const make = (tag, text) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    return element;
  };
  const build = (type, item) => {
    if (!item || typeof item !== 'object' || typeof item.title !== 'string' || !item.title.trim()) return null;
    const url = fileUrl(item.file, allowed[type]);
    if (!url) return null;
    const figure = make('figure');
    figure.className = 'sleep-media-item';
    const title = make('strong', item.title);
    if (type === 'graphs') {
      if (typeof item.alt !== 'string' || !item.alt.trim()) return null;
      const link = make('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const img = make('img');
      img.src = url;
      img.alt = item.alt;
      img.loading = 'lazy';
      img.addEventListener('error', () => link.replaceChildren(make('span', 'Open original graph ↗')));
      link.append(img);
      figure.append(link);
    } else if (type === 'reports') {
      const link = make('a', `${item.title} (PDF) ↗`);
      link.className = 'project-link';
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      figure.append(link);
    } else {
      const video = make('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'none';
      video.setAttribute('aria-label', item.title);
      const poster = fileUrl(item.poster, allowed.graphs);
      if (poster) video.poster = poster;
      const source = make('source');
      source.src = url;
      source.type = /\.webm$/i.test(item.file) ? 'video/webm' : 'video/mp4';
      video.append(source);
      const captions = fileUrl(item.captions, /\.vtt$/i);
      if (captions) {
        const track = make('track');
        track.kind = 'captions';
        track.src = captions;
        track.srclang = 'en';
        track.label = 'English';
        video.append(track);
      }
      const fallback = make('a', 'Open original video');
      fallback.href = url;
      video.append(fallback);
      figure.append(video);
    }
    const caption = make('figcaption');
    if (type !== 'reports') caption.append(title);
    if (typeof item.caption === 'string' && item.caption.trim()) caption.append(make('p', item.caption));
    if (caption.childNodes.length) figure.append(caption);
    return figure;
  };
  fetch(new URL('media.json', location.href))
    .then(response => {
      if (!response.ok) throw new Error('Media manifest unavailable');
      return response.json();
    })
    .then(manifest => {
      for (const type of Object.keys(allowed)) {
        const list = document.querySelector(`[data-media-list="${type}"]`);
        const empty = document.querySelector(`[data-media-empty="${type}"]`);
        if (!list || !empty || !Array.isArray(manifest[type])) continue;
        const items = manifest[type].map(item => build(type, item)).filter(Boolean);
        if (!items.length) continue;
        list.replaceChildren(...items);
        empty.hidden = true;
      }
    })
    .catch(() => { /* Keep the honest, readable static placeholders. */ });
})();
