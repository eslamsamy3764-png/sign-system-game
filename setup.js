const status = document.querySelector('#offline');
const install = document.querySelector('#install');
let available = null;
window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    available = event;
    install.hidden = false;
});
install.addEventListener('click', async () => {
    const prompt = available;
    available = null;
    install.hidden = true;
    if (prompt) await prompt.prompt();
});
window.addEventListener('appinstalled', () => { available = null; install.hidden = true; });
if ('serviceWorker' in navigator) {
    const refresh = () => {
        if (navigator.serviceWorker.controller) status.textContent = 'جاهزة للّعب من غير نت';
    };
    navigator.serviceWorker.addEventListener('controllerchange', refresh);
    refresh();
    navigator.serviceWorker.register('./sw.js', {scope:'./'}).then(reg => {
        const watch = worker => worker?.addEventListener('statechange', () => {
            if (worker.state === 'redundant' && !navigator.serviceWorker.controller) status.textContent = 'التحميل ماكملش. افتح اللعبة تاني وأنت متصل بالنت.';
        });
        watch(reg.installing);
        reg.addEventListener('updatefound', () => watch(reg.installing));
        void navigator.serviceWorker.ready.then(refresh);
    }).catch(() => { if (!navigator.serviceWorker.controller) status.textContent = 'التشغيل من غير نت مش متاح في المتصفح ده.'; });
} else {
    status.textContent = 'التشغيل من غير نت محتاج متصفح بيدعمه.';
}
