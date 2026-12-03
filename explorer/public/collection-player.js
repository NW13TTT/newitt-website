const collection = document.querySelector('.cinema');
const dialog = collection?.querySelector('dialog');
const slot = dialog?.querySelector('.cinema-player-slot');
let trigger;

if (typeof dialog?.showModal === 'function') {
  collection.addEventListener('click', event => {
    const link = event.target.closest('a[data-film]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const id = new URL(link.href).searchParams.get('v');
    if (!/^[\w-]{11}$/.test(id || '')) return;
    event.preventDefault();
    trigger = link;
    dialog.querySelector('h3').textContent = link.dataset.film;
    dialog.querySelector('.cinema-youtube').href = link.href;
    const frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1';
    frame.title = link.dataset.film;
    frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    slot.replaceChildren(frame);
    for (const video of document.querySelectorAll('video')) video.pause();
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    slot.replaceChildren();
    trigger?.focus();
  });
}
