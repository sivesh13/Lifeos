UI.page('settings', 'Settings', () => {
  const { el, card } = UI, s = Store.data.settings;
  const field = (key, label) => el('input', { type: 'text', value: s[key], placeholder: label, 'aria-label': label, maxlength: 100,
    onchange: e => { s[key] = e.target.value.trim(); Store.save(); } });

  const file = el('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Import backup', onchange: async e => {
    try {
      const obj = JSON.parse(await e.target.files[0].text());
      if (confirm('Replace all current data with this backup?')) { Store.replace(obj); UI.render(); }
    } catch (err) { alert('Import failed: ' + err.message); }
    e.target.value = '';
  } });
  const exportData = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(Store.data, null, 2)], { type: 'application/json' }));
    el('a', { href: url, download: 'life-os-' + Store.today() + '.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return [
    el('header', {}, el('h1', {}, 'Settings')),
    el('div', { class: 'grid' },
      card('Preferences', 'wide', el('div', { class: 'row' }, field('name', 'Your name'), field('vision', 'Your vision line'),
        el('button', { onclick: () => { s.theme = s.theme === 'light' ? 'dark' : 'light'; Store.save(); UI.render(); } },
          s.theme === 'light' ? 'Use dark mode' : 'Use light mode'))),
      card('Backup', '', el('div', { class: 'row' }, el('button', { class: 'primary', disabled: !!Store.error, onclick: exportData }, 'Export backup'), file)),
      card('Reset', 'full', el('button', { onclick: () => { if (confirm('Delete all Life OS data in this browser?')) { Store.reset(); UI.render(); } } }, 'Reset all data')))
  ];
});
