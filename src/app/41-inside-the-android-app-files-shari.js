/* ================= inside the Android, Mac or Linux app: files, sharing, links and printing go to the device =================
   Android answers at once (window.AndroidBridge). The Mac and Linux apps answer a moment later (window.ChanparaNative), so every call is awaited. */
if (window.AndroidBridge || window.ChanparaNative) (() => {
  const B = window.AndroidBridge || window.ChanparaNative, desk = !window.AndroidBridge;
  const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
  saveFile = async file => { try { const ok = await B.saveFile(file.name, file.type || 'application/octet-stream', await b64(file)); toast(ok ? t('Saved to Downloads: {f}', { f: file.name }) : t('Could not save the file')); } catch (e) { toast(t('Could not save the file')); } };
  openLink = href => B.openUrl(String(href));
  if (desk) { try { navigator.canShare = () => false; } catch (e) {} } else try { navigator.canShare = d => !!(d && ((d.files && d.files.length) || d.text)); navigator.share = async d => { const f = d.files && d.files[0]; if (f) B.shareFile(f.name, f.type || 'application/octet-stream', await b64(f), d.text || d.title || ''); else B.shareText(d.text || d.url || ''); }; } catch (e) {}
  try { if (navigator.clipboard) navigator.clipboard.writeText = async s => { B.copy(String(s)); }; } catch (e) {}
  window.print = () => B.print(document.title || 'Chanpara');
  window.appBack = () => { // the phone's back button
    if (!$('#ov2').hidden || !$('#ov').hidden) { closeTop(); return true; }
    if (S.billOpen) { S.billOpen = false; $('#bill') && $('#bill').classList.remove('open'); return true; }
    if (S.view !== 'home') { location.hash = 'home'; return true; }
    return false;
  };
  document.documentElement.classList.add('in-app'); if (desk) document.documentElement.classList.add('in-desktop');
})();
