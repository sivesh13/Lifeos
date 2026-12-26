UI.page('settings', 'Settings', () => {
  const { el, card } = UI, s = Store.data.settings;
  const field = (key, label) => el('input', { 'data-field':key, type: 'text', value: s[key], placeholder: label, 'aria-label': label, maxlength: 100,
    onchange: e => { s[key] = e.target.value.trim(); if (!Store.save()) UI.render(); else e.target.dirty=false; } });

  const file = el('input', { 'data-recovery':true, type: 'file', accept: '.json,application/json', 'aria-label': 'Import backup', onchange: async e => {
    try {
      const file=e.target.files[0];
      if (!file) return;
      const {next,missing,empty,counts}=Store.inspect(JSON.parse(await file.text()));
      if (missing.length && !confirm('Incomplete backup. Missing sections will reset to defaults: '+missing.join(', ')+'. Continue to review?')) return;
      const note=empty.length ? '\nWill clear: '+empty.join(', ') : '';
      if (confirm('Replace all current data? Current -> backup\n'+counts.join('\n')+note)) {
        if (Store.original != null) {
          exportData('before-import-');
          if (!confirm('Check Downloads for the before-import backup. Continue only if you have saved it.')) return;
        }
        if (Store.replace(next)) { document.querySelectorAll('[data-field]').forEach(n=>n.dirty=false); alert('Backup restored.'); }
        UI.render();
      }
    } catch (err) { alert('Import failed: ' + err.message); }
    finally { e.target.value = ''; }
  } });
  const exportData = (prefix = "") => {
    const url = URL.createObjectURL(new Blob([Store.error ? Store.original : JSON.stringify(Store.data, null, 2)], { type: 'application/json' }));
    el('a', { href: url, download: 'life-os-' + prefix + Store.today() + '.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return [
    el('header', {}, el('h1', {}, 'Settings')),
    el('div', { class: 'grid' },
      card('Preferences', 'prefs', el('div', { class: 'row' },
        el('label',{},'Your name',field('name','Your name')),
        el('label',{},'Your vision line',field('vision','Your vision line')),
        el('button', { onclick: () => { s.theme = s.theme === 'light' ? 'dark' : 'light'; Store.save(); UI.render(); } },
          s.theme === 'light' ? 'Use dark mode' : 'Use light mode'))),
      card('Backup', 'backup-panel', el('p',{},'Your data lives in this browser. Export a copy before switching devices.'),el('div', { class: 'row' }, el('button', { class: 'primary', 'data-recovery':true, disabled: Store.original == null && !!Store.error, onclick: ()=>exportData() }, 'Export backup'), el('label',{},'Import a JSON backup',file))),
      card('Reset', 'full reset-panel', el('p',{},'Reset removes all Life OS data from this browser. Save a backup first.'),el('button', { 'data-recovery':true, onclick: () => { if (confirm('Delete all Life OS data in this browser?')) { Store.reset(); UI.render(); } } }, 'Reset all data')))
  ];
});
