/* Единые разделы и поведение каталога на публичных страницах. */
(function () {
    var drawer = document.getElementById('catalogDrawer');
    var overlay = document.getElementById('catalogOverlay');
    if (!drawer || !overlay) return;
    var icons = {
        home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
        restaurants: '<path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4"/><path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01"/>',
        menu: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
        recipes: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8 7h8M8 11h6"/>',
        chefs: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 0 0 7.75"/>',
        reviews: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
        about: '<circle cx="12" cy="12" r="10"/><path d="M12 11v5"/><circle cx="12" cy="7" r="1" fill="currentColor" stroke="none"/>',
        login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
        cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
        calendar: '<path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>',
        cheap: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01M10 13l2 2 4-4"/>',
        store: '<path d="M3 10h18l-1.2-6H4.2L3 10zM5 10v10h14V10M9 20v-6h6v6"/><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>'
    };
    function svg(content) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' + content + '</svg>'; }
    var currentPagePath = window.location.pathname.replace(/\/+$/, '') || '/index.html';
    if (currentPagePath === '/') currentPagePath = '/index.html';
    var isMenuPage = /\/menu(?:\.html)?$/i.test(currentPagePath);
    var isRecipeDetailPage = /\/favorite-detail\.html$/i.test(currentPagePath) &&
        new URLSearchParams(window.location.search).get('type') === 'recipe';
    function hideCurrentPageLink() {
        drawer.querySelectorAll('a.catalog-link[href]').forEach(function (anchor) {
            try {
                var url = new URL(anchor.href, window.location.href);
                if (url.origin !== window.location.origin) {
                    anchor.style.display = '';
                    return;
                }
                var linkPath = url.pathname.replace(/\/+$/, '') || '/index.html';
                if (linkPath === '/') linkPath = '/index.html';
                anchor.style.display = linkPath === currentPagePath ? 'none' : '';
            } catch (error) {}
        });
    }
    var siteHeader = document.querySelector('header.site-header');
    var themeButton = document.querySelector('.bottom-bar .theme-btn');
    if (siteHeader && themeButton) {
        var headerTools = siteHeader.querySelector('.site-header-tools');
        if (!headerTools) {
            headerTools = document.createElement('div');
            headerTools.className = 'header-right site-header-tools';
            siteHeader.appendChild(headerTools);
        }
        headerTools.appendChild(themeButton);
    }
    if (!document.getElementById('bottomNavShortcutStyles')) {
        var shortcutStyles = document.createElement('style');
        shortcutStyles.id = 'bottomNavShortcutStyles';
        shortcutStyles.textContent = '.bottom-nav-recipes-popover{position:fixed;z-index:1100;display:flex;align-items:center;justify-content:center;width:40px;height:40px;padding:0;border:1px solid var(--border-color);border-radius:50%;background:var(--card-bg);color:var(--text-main);box-shadow:0 4px 16px var(--neon-glow);text-decoration:none;cursor:pointer;opacity:0;transform:translateY(6px) scale(.92);transition:opacity .16s ease,transform .16s ease}.bottom-nav-recipes-popover.is-visible{opacity:1;transform:translateY(0) scale(1)}.bottom-nav-recipes-popover svg{width:20px;height:20px}.bottom-nav-recipes-popover[hidden]{display:none!important}.bottom-nav-notifications-popover{color:#1e40af}.bottom-nav-notifications-popover svg{stroke:currentColor}html[data-theme=\"dark\"] .bottom-nav-notifications-popover{color:#e2e8f0}';
        document.head.appendChild(shortcutStyles);
    }
    document.querySelectorAll('.bottom-bar .header-right').forEach(function (bar) {
        if (bar.querySelector('[data-bottom-shortcut="menu"]')) return;
        var reference = bar.querySelector('a[href="index.html"]') || bar.querySelector('.catalog-btn');
        if (!reference) return;

        var menuShortcut = document.createElement('a');
        menuShortcut.className = 'icon-btn bottom-nav-shortcut';
        menuShortcut.href = isMenuPage ? 'recipes.html' : 'menu.html';
        menuShortcut.setAttribute('aria-label', isMenuPage ? 'Рецепты' : 'Меню');
        menuShortcut.title = isMenuPage ? 'Рецепты' : (isRecipeDetailPage ? 'Меню' : 'Меню · удерживайте для рецептов');
        menuShortcut.dataset.bottomShortcut = isMenuPage ? 'recipes' : 'menu';
        menuShortcut.style.flex = '0 0 40px';
        menuShortcut.innerHTML = svg(isMenuPage ? icons.recipes : icons.menu);
        reference.insertAdjacentElement('afterend', menuShortcut);

        if (!isMenuPage && !isRecipeDetailPage) {
        var recipesShortcut = document.createElement('a');
        recipesShortcut.className = 'bottom-nav-recipes-popover';
        recipesShortcut.href = 'recipes.html';
        recipesShortcut.setAttribute('aria-label', 'Рецепты');
        recipesShortcut.title = 'Рецепты';
        recipesShortcut.innerHTML = svg(icons.recipes);
        recipesShortcut.hidden = true;
        document.body.appendChild(recipesShortcut);

        var pressTimer = null;
        var longPress = false;
        function hideRecipesShortcut() {
            recipesShortcut.classList.remove('is-visible');
            recipesShortcut.hidden = true;
            menuShortcut.setAttribute('aria-expanded', 'false');
        }
        function showRecipesShortcut() {
            var rect = menuShortcut.getBoundingClientRect();
            recipesShortcut.style.left = Math.max(8, rect.left + (rect.width - 40) / 2) + 'px';
            recipesShortcut.style.top = Math.max(8, rect.top - 48) + 'px';
            recipesShortcut.hidden = false;
            menuShortcut.setAttribute('aria-expanded', 'true');
            requestAnimationFrame(function () { recipesShortcut.classList.add('is-visible'); });
        }

        menuShortcut.setAttribute('aria-haspopup', 'true');
        menuShortcut.setAttribute('aria-expanded', 'false');
        menuShortcut.addEventListener('pointerdown', function (event) {
            if (event.button !== undefined && event.button !== 0) return;
            event.preventDefault();
            if (menuShortcut.setPointerCapture) menuShortcut.setPointerCapture(event.pointerId);
            longPress = false;
            clearTimeout(pressTimer);
            pressTimer = window.setTimeout(function () {
                longPress = true;
                showRecipesShortcut();
            }, 300);
        });
        menuShortcut.addEventListener('pointerup', function (event) {
            event.preventDefault();
            clearTimeout(pressTimer);
            if (!longPress) window.location.href = menuShortcut.href;
        });
        menuShortcut.addEventListener('pointercancel', function () {
            clearTimeout(pressTimer);
        });
        menuShortcut.addEventListener('lostpointercapture', function () {
            clearTimeout(pressTimer);
        });
        menuShortcut.addEventListener('click', function (event) {
            event.preventDefault();
            if (event.detail === 0) window.location.href = menuShortcut.href;
        });
        document.addEventListener('pointerdown', function (event) {
            if (!recipesShortcut.hidden && !menuShortcut.contains(event.target) && !recipesShortcut.contains(event.target)) {
                hideRecipesShortcut();
            }
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !recipesShortcut.hidden) hideRecipesShortcut();
        });
        }

        var profileShortcut = bar.querySelector('#userNameBtn');
        if (profileShortcut && !bar.querySelector('[data-bottom-shortcut="notifications"]')) {
            var notificationsShortcut = document.createElement('button');
            notificationsShortcut.type = 'button';
            notificationsShortcut.className = 'bottom-nav-recipes-popover bottom-nav-notifications-popover';
            notificationsShortcut.id = 'notifBellBtn';
            notificationsShortcut.setAttribute('aria-label', 'Уведомления');
            notificationsShortcut.title = 'Уведомления';
            notificationsShortcut.dataset.bottomShortcut = 'notifications';
            notificationsShortcut.style.position = 'fixed';
            notificationsShortcut.style.display = 'none';
            notificationsShortcut.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg><span id="notifBadgeMain" style="position:absolute;top:-4px;right:-4px;background:#e74c3c;color:#fff;font-size:9px;font-weight:bold;border-radius:50%;width:16px;height:16px;display:none;align-items:center;justify-content:center;">0</span>';
            notificationsShortcut.hidden = true;
            document.body.appendChild(notificationsShortcut);
            var profilePressTimer = null;
            var profileLongPress = false;
            function hideNotificationsShortcut() {
                notificationsShortcut.classList.remove('is-visible');
                notificationsShortcut.hidden = true;
                profileShortcut.setAttribute('aria-expanded', 'false');
            }
            function showNotificationsShortcut() {
                var rect = profileShortcut.getBoundingClientRect();
                notificationsShortcut.style.left = Math.max(8, rect.left + (rect.width - 40) / 2) + 'px';
                notificationsShortcut.style.top = Math.max(8, rect.top - 48) + 'px';
                notificationsShortcut.hidden = false;
                profileShortcut.setAttribute('aria-expanded', 'true');
                requestAnimationFrame(function () { notificationsShortcut.classList.add('is-visible'); });
            }
            profileShortcut.setAttribute('aria-haspopup', 'true');
            profileShortcut.setAttribute('aria-expanded', 'false');
            profileShortcut.title = 'Профиль · удерживайте для уведомлений';
            profileShortcut.addEventListener('pointerdown', function (event) {
                if (event.button !== undefined && event.button !== 0) return;
                event.preventDefault();
                if (profileShortcut.setPointerCapture) profileShortcut.setPointerCapture(event.pointerId);
                profileLongPress = false;
                clearTimeout(profilePressTimer);
                profilePressTimer = window.setTimeout(function () {
                    profileLongPress = true;
                    showNotificationsShortcut();
                }, 300);
            });
            profileShortcut.addEventListener('pointerup', function (event) {
                event.preventDefault();
                clearTimeout(profilePressTimer);
                if (!profileLongPress) window.location.href = profileShortcut.href;
            });
            profileShortcut.addEventListener('pointercancel', function () { clearTimeout(profilePressTimer); });
            profileShortcut.addEventListener('lostpointercapture', function () { clearTimeout(profilePressTimer); });
            profileShortcut.addEventListener('click', function (event) {
                event.preventDefault();
                if (event.detail === 0) window.location.href = profileShortcut.href;
            });
            notificationsShortcut.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();
                hideNotificationsShortcut();
                if (typeof window.toggleNotifPanel === 'function') window.toggleNotifPanel();
            });
            document.addEventListener('pointerdown', function (event) {
                if (!notificationsShortcut.hidden && !profileShortcut.contains(event.target) && !notificationsShortcut.contains(event.target)) {
                    hideNotificationsShortcut();
                }
            });
            document.addEventListener('keydown', function (event) {
                if (event.key === 'Escape' && !notificationsShortcut.hidden) hideNotificationsShortcut();
            });
        }
    });
    function link(label, href, icon, secondary) {
        return '<a class="catalog-link' + (secondary ? ' secondary' : '') + '" href="' + href + '">' + svg(icons[icon]) + label + '</a>';
    }
    drawer.innerHTML = '<h3 id="catalogTitle">' + svg('<path d="M4 6h16M4 12h16M4 18h16"/>') + 'Каталог сайта</h3>' +
        link('Главная', 'index.html', 'home') +
        link('Рестораны/бары/кафе', 'restaurants.html', 'restaurants') +
        link('Меню', 'menu.html', 'menu') + link('Рецепты', 'recipes.html', 'recipes') +
        link('Повара', 'chefs.html', 'chefs') + link('Отзывы', 'reviews.html', 'reviews') + link('О нас', 'about.html', 'about') +
        '<div class="catalog-divider thick"></div>' +
        '<a class="catalog-link" href="#" data-catalog-auth>' + svg(icons.login) + 'Войти / Регистрация</a>' +
        link('Корзина', 'cart.html', 'cart') + '<div class="catalog-divider thick"></div>' +
        '<h3 class="catalog-subheader">Совместные проекты</h3>' +
        '<div id="catalogProjectLinks">' +
        link('Еду ем', 'sitoedu.html', 'calendar', true) + link('Дёшево! Честно!', 'cheap-honest.html', 'cheap', true) +
        '</div>' +
        '<h3 id="catalogOutletTitle" class="catalog-subheader" style="display:none;">Наши партнёры</h3>' +
        '<div id="catalogOutletLinks"></div>';
    hideCurrentPageLink();
    drawer.setAttribute('role', 'navigation');
    drawer.setAttribute('aria-labelledby', 'catalogTitle');
    var opener = null;
    function setOpen(open) {
        drawer.classList.toggle('active', open);
        overlay.classList.toggle('active', open);
        document.documentElement.classList.toggle('catalog-open', open);
        drawer.setAttribute('aria-hidden', String(!open));
        if (open) drawer.removeAttribute('inert');
        else drawer.setAttribute('inert', '');
        document.querySelectorAll('.catalog-btn').forEach(function (button) {
            button.setAttribute('aria-expanded', String(open));
            button.setAttribute('aria-controls', 'catalogDrawer');
        });
        if (open) { opener = document.activeElement; drawer.querySelector('a').focus({preventScroll:true}); }
        else if (opener && drawer.contains(document.activeElement)) opener.focus({preventScroll:true});
    }
    window.toggleCatalog = function () { setOpen(!drawer.classList.contains('active')); };
    window.updateCatalogVisibility = function () {
        var user = null;
        try { user = JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) {}
        drawer.querySelector('[data-catalog-auth]').style.display = user && user.name ? 'none' : '';
    };
    function renderProjectLinks(projects) {
        if (!Array.isArray(projects)) return;
        var target = drawer.querySelector('#catalogProjectLinks');
        if (!target) return;
        var fragment = document.createDocumentFragment();
        projects.forEach(function (project) {
            if (!project || typeof project.name !== 'string' || typeof project.project_url !== 'string') return;
            var anchor = document.createElement('a');
            anchor.className = 'catalog-link secondary';
            anchor.href = project.project_url;
            anchor.dataset.projectSlug = project.slug || '';
            if (project.label_image) {
                var image = document.createElement('img');
                image.src = project.label_image;
                image.alt = '';
                image.loading = 'lazy';
                image.width = 24;
                image.height = 24;
                image.style.cssText = 'width:24px;height:24px;object-fit:contain;border-radius:5px;flex:none;';
                anchor.appendChild(image);
            } else {
                var iconName = project.slug === 'cheap-honest' ? 'cheap' : 'calendar';
                anchor.insertAdjacentHTML('beforeend', svg(icons[iconName]));
            }
            anchor.appendChild(document.createTextNode(project.name));
            fragment.appendChild(anchor);
        });
        if (fragment.childNodes.length) {
            target.replaceChildren(fragment);
            hideCurrentPageLink();
        }
    }
    fetch('/api/joint_projects.php?action=public', {credentials:'same-origin', cache:'no-store'})
        .then(function (response) {
            if (!response.ok) throw new Error('Не удалось загрузить совместные проекты (' + response.status + ')');
            return response.json();
        })
        .then(function (data) {
            if (!data.success || !Array.isArray(data.projects)) throw new Error('Некорректный список совместных проектов');
            renderProjectLinks(data.projects);
        })
        .catch(function (error) { console.error(error); });
    fetch('/api/joint_projects.php?action=public_outlets', {credentials:'same-origin', cache:'no-store'})
        .then(function (response) {
            if (!response.ok) throw new Error('Не удалось загрузить торговые точки (' + response.status + ')');
            return response.json();
        })
        .then(function (data) {
            if (!data.success || !Array.isArray(data.outlets)) throw new Error('Некорректный список торговых точек');
            var target = drawer.querySelector('#catalogOutletLinks');
            var heading = drawer.querySelector('#catalogOutletTitle');
            var fragment = document.createDocumentFragment();
            data.outlets.forEach(function (outlet) {
                if (!outlet || typeof outlet.name !== 'string' || typeof outlet.website_url !== 'string') return;
                var anchor = document.createElement('a');
                anchor.className = 'catalog-link secondary';
                anchor.href = outlet.website_url;
                anchor.target = '_blank';
                anchor.rel = 'noopener noreferrer';
                if (outlet.label_image) {
                    var image = document.createElement('img');
                    image.src = outlet.label_image;
                    image.alt = '';
                    image.loading = 'lazy';
                    image.width = 28;
                    image.height = 28;
                    image.style.cssText = 'width:28px;height:28px;object-fit:cover;border-radius:8px;flex:none;';
                    anchor.appendChild(image);
                } else {
                    anchor.insertAdjacentHTML('beforeend', svg(icons.store));
                }
                anchor.appendChild(document.createTextNode(outlet.name));
                fragment.appendChild(anchor);
            });
            var hasOutlets = fragment.childNodes.length > 0;
            target.replaceChildren(fragment);
            heading.style.display = hasOutlets ? '' : 'none';
            hideCurrentPageLink();
        })
        .catch(function (error) { console.error(error); });
    drawer.addEventListener('click', function (event) {
        var anchor = event.target.closest('a.catalog-link');
        if (!anchor) return;
        setOpen(false);
        if (anchor.getAttribute('href') === '#') event.preventDefault();
        if (anchor.hasAttribute('data-catalog-auth')) window.openAuth();
    });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && drawer.classList.contains('active')) setOpen(false);
        if (event.key !== 'Tab' || !drawer.classList.contains('active')) return;
        var elements = Array.from(drawer.querySelectorAll('a,button,[tabindex="0"]')).filter(function (el) { return el.offsetParent !== null; });
        var first = elements[0], last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    window.addEventListener('storage', function (event) { if (event.key === 'user') window.updateCatalogVisibility(); });
    setOpen(false);
    window.updateCatalogVisibility();
    document.addEventListener('DOMContentLoaded', window.updateCatalogVisibility);
})();
