(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const state = byId('state');
  const permission = byId('permission');
  const picker = byId('file');
  const drop = byId('drop');
  const problem = byId('problem');
  const feedback = byId('feedback');
  const advice = {
    waiting: 'First check permissions and the private destination. Upload your phone project in Matterport Capture when ready.',
    transferring: 'Keep the original on your phone and check the transfer in Capture. If progress stops, check the connection and workspace before retrying.',
    processing: 'The transfer has finished. Wait until the tour opens, then check its coverage and private reviewer access.',
    error: 'Pause and keep the original. Check the connection and destination. Report the project code, time zone and general error in the private thread. Omit screenshots and account details.',
    available: ''
  };
  let selection = '';

  function clearMessages() {
    problem.textContent = '';
    feedback.textContent = '';
  }

  function selectItem(description) {
    clearMessages();
    selection = description;
    permission.checked = false;
    byId('item').textContent = description;
    drop.hidden = Boolean(selection);
    byId('selected').hidden = !selection;
    if (selection) {
      feedback.textContent = 'Selected ' + description + '. Only the label and size are used for this exercise.';
      byId('remove').focus();
    }
  }

  function accept(files) {
    clearMessages();
    if (files.length !== 1) {
      problem.textContent = 'Choose one JPG or PNG at a time.';
      return;
    }
    // Keep no file reference, filename or content. This is a metadata check only.
    const { name, type, size } = files[0];
    const expected = /\.jpe?g$/i.test(name) ? 'image/jpeg' : /\.png$/i.test(name) ? 'image/png' : '';
    if (!expected || (type && type !== expected)) {
      problem.textContent = 'Use a JPG or PNG with a matching file type.';
    } else if (!size || size > 10000000) {
      problem.textContent = 'Choose a nonempty image no larger than 10 MB.';
    } else {
      selectItem((expected === 'image/jpeg' ? 'JPG' : 'PNG') + ' test image · ' + Math.ceil(size / 1000) + ' kB');
    }
  }

  function updateStatus() {
    selectItem('');
    picker.value = '';
    byId('advice').textContent = advice[state.value];
    byId('ready').hidden = state.value !== 'available';
  }

  function view(id, focusTarget) {
    clearMessages();
    for (const step of ['setup', 'confirm', 'result']) byId(step).hidden = id !== step;
    const target = focusTarget || byId(id).querySelector('h3');
    if (target) target.focus();
  }

  function reset() {
    state.value = 'available';
    byId('summary').textContent = '';
    updateStatus();
    view('setup');
  }

  state.addEventListener('change', updateStatus);
  byId('sample').addEventListener('click', () => selectItem('Example courtyard · JPG · 420 kB'));
  byId('browse').addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => {
    if (picker.files.length) accept(picker.files);
    picker.value = '';
  });

  // Prevent a missed drop from navigating away from this page.
  for (const eventName of ['dragover', 'drop']) {
    document.addEventListener(eventName, event => event.preventDefault());
  }
  drop.addEventListener('dragover', () => drop.classList.add('over'));
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', event => {
    drop.classList.remove('over');
    accept(event.dataTransfer.files);
  });
  byId('remove').addEventListener('click', () => {
    selectItem('');
    byId('sample').focus();
  });
  byId('review').addEventListener('click', () => {
    if (!selection) {
      problem.textContent = 'Use the example or choose one test image first.';
      byId('sample').focus();
    } else if (!permission.checked) {
      problem.textContent = 'Check the practice permissions box before review.';
      permission.focus();
    } else {
      byId('summary').textContent = selection;
      view('confirm');
    }
  });
  permission.addEventListener('change', clearMessages);
  byId('edit').addEventListener('click', () => view('setup', state));
  byId('finish').addEventListener('click', () => {
    selectItem('');
    byId('summary').textContent = '';
    view('result');
  });
  byId('reset').addEventListener('click', () => {
    reset();
    state.focus();
  });
  window.addEventListener('pagehide', reset);
  reset();
  byId('practice').hidden = false;
})();
