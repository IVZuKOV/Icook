/* Один обработчик прокрутки для всех верхних хедеров. */
(function () {
    var header = document.querySelector('header.site-header');
    if (!header || header.dataset.scrollHeader === 'ready') return;
    header.dataset.scrollHeader = 'ready';
    header.classList.remove('hidden', 'is-scroll-hidden');
    function scrollPosition() {
        var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        return Math.max(0, Math.min(window.scrollY, max));
    }
    var lastY = scrollPosition();
    var queued = false;
    function update() {
        queued = false;
        var y = scrollPosition();
        if (y <= 60 || y < lastY) header.classList.remove('is-scroll-hidden');
        else if (y > lastY) header.classList.add('is-scroll-hidden');
        lastY = y;
    }
    window.addEventListener('scroll', function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(update);
    }, {passive: true});
    header.addEventListener('focusin', function () { header.classList.remove('is-scroll-hidden'); });
})();

/* Пустая корзина: сообщаем пользователю, не открывая переход/окно корзины. */
document.addEventListener('click', function (event) {
    var cartTrigger = event.target.closest('[aria-label="Корзина"]');
    if (!cartTrigger) return;

    var hasItems = false;
    try {
        var cart = JSON.parse(localStorage.getItem('cart') || '[]');
        hasItems = Array.isArray(cart) && cart.some(function (item) {
            return item && (Number(item.qty) || 1) > 0;
        });
    } catch (error) {}
    if (hasItems) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    if (typeof window.showToastMsg === 'function') {
        window.showToastMsg('Корзина уже пуста');
        return;
    }
    if (typeof window.showToast === 'function') {
        window.showToast('Корзина уже пуста');
        return;
    }

    var toast = document.getElementById('emptyCartHeaderToast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'emptyCartHeaderToast';
        toast.setAttribute('role', 'status');
        toast.style.cssText = 'position:fixed;left:50%;bottom:max(20px,env(safe-area-inset-bottom));z-index:20000;max-width:calc(100vw - 32px);padding:13px 18px;border:1px solid var(--border-color,rgba(30,64,175,.18));border-radius:14px;background:var(--card-bg,#fff);color:var(--text-main,#1e293b);box-shadow:0 12px 32px rgba(15,23,42,.2),0 0 18px var(--neon-glow,rgba(30,64,175,.12));font:600 14px Rubik, sans-serif;text-align:center;opacity:0;transform:translate(-50%,12px);transition:opacity .2s ease,transform .2s ease;pointer-events:none;';
        document.body.appendChild(toast);
    }
    toast.textContent = 'Корзина уже пуста';
    toast.style.opacity = '1';
    toast.style.transform = 'translate(-50%,0)';
    window.clearTimeout(toast._hideTimer);
    toast._hideTimer = window.setTimeout(function () {
        toast.style.opacity = '0';
        toast.style.transform = 'translate(-50%,12px)';
    }, 2600);
}, true);
