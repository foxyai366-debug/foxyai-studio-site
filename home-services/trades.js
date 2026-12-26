// Only the selected, static brief goes to the clipboard. Both drafts remain readable offline.
for (const card of document.querySelectorAll('.choices article')) {
  const button = card.querySelector('button');
  const status = card.querySelector('[role=status]');
  const draft = card.querySelector('.draft');
  if (!navigator.clipboard?.writeText) continue;

  button.hidden = false;
  button.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(draft.textContent.trim());
      status.textContent = 'Copied. Personalize the example before using it. Nothing was sent.';
    } catch {
      status.textContent = 'Copy unavailable. Select the draft above and copy it manually.';
    }
  });
}
