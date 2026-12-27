/* ================= auto rollback, the app's half =================
   This is the last part of the app, so it only runs if everything before it loaded. Once a screen has been drawn
   it tells the Android, Mac or Linux app "this version opened fine". If a new version never says that, the app
   puts it aside after two tries and goes back to the version it came with — then says so here. */
setTimeout(async () => {
  const N = window.AndroidBridge || window.ChanparaNative;
  if (!N || !N.updateOk) return;
  try {
    const r = +(await N.updateOk()) || 0;
    if (r > 0) toast(t('Version build {n} did not open properly, so Chanpara went back to the earlier version. Your records are safe.', { n: r }));
  } catch (e) {}
}, 2500);
