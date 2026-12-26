(() => {
  'use strict';

  function enhance(gallery) {
    const picture = gallery.querySelector('.fx-picture');
    const room = gallery.querySelector('.fx-room');
    const count = gallery.querySelector('.fx-count');
    const arrows = gallery.querySelector('.fx-arrows');
    const links = Array.from(gallery.querySelectorAll('.fx-strip a'));
    if (!links.length) return;
    let index = 0;
    const number = n => String(n).padStart(2, '0');
    const buttons = links.map((link, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', link.dataset.room);
      button.append(link.querySelector('img'));
      link.replaceWith(button);
      button.addEventListener('click', () => show(i));
      return button;
    });

    const missing = document.createElement('p');
    missing.className = 'fx-missing';
    missing.setAttribute('role', 'status');
    gallery.querySelector('.fx-stage').after(missing);
    function checkPicture() {
      missing.textContent = picture.complete && !picture.naturalWidth
        ? 'Image unavailable. ' + picture.alt : '';
    }
    picture.addEventListener('error', checkPicture);
    picture.addEventListener('load', checkPicture);

    function show(next) {
      index = (next + links.length) % links.length;
      const selected = links[index];
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      picture.alt = buttons[index].firstElementChild.alt;
      picture.src = selected.href;
      checkPicture();
      count.textContent = number(index + 1) + ' / ' + number(links.length);
      room.textContent = selected.dataset.room;
    }

    arrows.firstElementChild.addEventListener('click', () => show(index - 1));
    arrows.lastElementChild.addEventListener('click', () => show(index + 1));
    arrows.hidden = links.length < 2;
    gallery.querySelector('.fx-strip').hidden = links.length < 2;
    gallery.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey || !event.target.closest('.fx-strip, .fx-arrows')) return;
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      show(index + (event.key === 'ArrowRight' ? 1 : -1));
      if (event.target.closest('.fx-strip')) buttons[index].focus();
    });
    show(0);

    // No viewer or network activity for the illustrated demo.
    const model = gallery.dataset.model || '';
    if (/^[A-Za-z0-9]{11}$/.test(model)) offerViewer(gallery, model);
  }

  function offerViewer(gallery, model) {
    const panel = document.createElement('div');
    panel.className = 'fx-live';
    const note = document.createElement('p');
    note.setAttribute('role', 'status');
    note.id = gallery.id + '-disclosure';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.setAttribute('aria-describedby', note.id);
    toggle.setAttribute('aria-expanded', 'false');
    panel.append(note, toggle);
    gallery.append(panel);

    const disclosure = 'Loading the tour shares your IP address with Matterport and may allow cookies. You can keep browsing the stills here instead.';
    let frame, timer;
    function close(message = '') {
      clearTimeout(timer);
      frame?.remove();
      frame = null;
      toggle.textContent = 'Load Matterport tour';
      toggle.setAttribute('aria-expanded', 'false');
      note.textContent = message + disclosure;
    }
    function open() {
      const viewer = document.createElement('iframe');
      frame = viewer;
      viewer.title = gallery.getAttribute('aria-label') + ' · Matterport walkthrough';
      viewer.referrerPolicy = 'no-referrer';
      viewer.allowFullscreen = true;
      viewer.src = 'https://my.matterport.com/show/?m=' + model;
      toggle.textContent = 'Close tour';
      toggle.setAttribute('aria-expanded', 'true');
      note.textContent = 'Loading Matterport…';
      const failed = () => {
        if (frame === viewer) close('Viewer unavailable. Try again or use the stills. ');
      };
      timer = setTimeout(failed, 20000);
      viewer.addEventListener('error', failed);
      viewer.addEventListener('load', () => {
        if (frame !== viewer) return;
        clearTimeout(timer);
        note.textContent = 'If the viewer is blank or access is restricted, close it and use the stills above.';
      });
      panel.append(viewer);
    }
    toggle.addEventListener('click', () => frame ? close() : open());
    window.addEventListener('pagehide', () => close());
    close();
  }

  document.querySelectorAll('.fx-tour').forEach(enhance);
})();
