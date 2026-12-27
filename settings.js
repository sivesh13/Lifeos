UI.page('settings', 'Settings', () => {
  const { el, card } = UI, s = Store.data.settings;
  const field = (key, label) => el('input', { 'data-field':key, type: 'text', value: s[key], placeholder: label, 'aria-label': label, maxlength: 100,
    onchange: e => { s[key] = e.target.value.trim(); if (!Store.save()) UI.render(); else e.target.dirty=false; } });

  const file = el('input', { 'data-recovery':true, type: 'file', accept: '.json,application/json', 'aria-label': 'Import backup', onchange: async e => {
    try {
      const file=e.target.files[0];
      if (!file) return;
      const parsed=JSON.parse(await file.text());
      const {missing,empty,counts}=Store.inspect(parsed);
      if(missing.length) throw Error('Incomplete backup. Missing '+missing.join(', '));
      const note=empty.length ? '\nWill clear: '+empty.join(', ') : '';
      if (confirm('Replace all current data? Current -> backup\n'+counts.join('\n')+note)) {
        if (Store.original != null) {
          exportData('before-import-');
          if (!confirm('Check Downloads for the before-import backup. Continue only if you have saved it.')) return;
        }
        if (Store.replace(parsed)) { window.LifeSync?.pause(); UI.clearDrafts(); document.querySelectorAll('[data-field]').forEach(n=>n.dirty=false); alert('Backup restored.'); }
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
      card('Backup', 'backup-panel', el('p',{},'Save a separate JSON copy outside this browser, even when sync is on.'),el('div', { class: 'row' }, el('button', { class: 'primary', 'data-recovery':true, disabled: Store.original == null && !!Store.error, onclick: ()=>exportData() }, 'Export backup'), el('label',{},'Import a JSON backup',file))),
      card('Local recovery','full',el('p',{},'Keep a downloaded backup somewhere safe. This browser also keeps one copy before a reset, restore or incoming sync.'),
        el('button',{'data-recovery':true,onclick:()=>{
          try{
            const copy=Store.recovery();
            if(!copy) return alert('No recovery copy on this browser yet.');
            const backup=JSON.parse(copy), report=Store.inspect(backup);
            if(confirm('Restore the previous copy? Sync will pause.\n'+report.counts.join('\n'))){
              if(Store.replace(backup)){window.LifeSync?.pause(); UI.clearDrafts();}
              UI.render();
            }
          }catch(e){alert('Restore stopped. '+e.message);}
        }},'Restore previous copy')),
      window.LifeSync?.panel()||[],
      window.LifeInstall?.panel()||[],
      card('Reset', 'full reset-panel', el('p',{},'Reset clears the current local dashboard and pauses sync. The cloud copy and one local recovery copy remain. Export first.'),el('button', { 'data-recovery':true, onclick: () => { if (confirm('Delete all Life OS data in this browser?')) { if(Store.reset()){window.LifeSync?.pause(); UI.clearDrafts();} UI.render(); } } }, 'Reset all data')))
  ];
});
