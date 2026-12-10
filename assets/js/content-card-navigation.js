(function () {
    'use strict';

    var LONG_PRESS_MS = 1500;
    var HIDDEN_KEY = 'icook:hidden-dishes:v1';
    var COLLECTIONS_KEY = 'icook:dish-collections:v1';
    var activePress = null;
    var pressTimer = 0;
    var suppressClickCard = null;
    var suppressTimer = 0;
    var activeCard = null;
    var spotlight = null;
    var backdrop = null;
    var actionPanel = null;
    var hideDialog = null;
    var currentCardItem = null;
    var stylesheetAdded = false;

    function isProfilePage() {
        return /(?:^|\/)profile\.html$/i.test(window.location.pathname);
    }

    function isInteractiveTarget(target) {
        return !!(target && target.closest('a,button,input,select,textarea,[data-detail-ignore],.edit-pencil-icon'));
    }

    function detailUrl(card) {
        return 'favorite-detail.html?type=' + encodeURIComponent(card.dataset.detailType) +
            '&id=' + encodeURIComponent(card.dataset.detailId);
    }

    function openCard(card) {
        var type = card.dataset.detailType;
        var id = card.dataset.detailId;
        if (!type || !id) return;
        if (type === 'place' && card._detailItem) {
            try { sessionStorage.setItem('icook-place-detail-' + id, JSON.stringify(card._detailItem)); } catch (error) {}
        }
        window.location.assign(detailUrl(card));
    }

    function readJson(key, fallback) {
        try {
            var value = JSON.parse(localStorage.getItem(key) || 'null');
            return Array.isArray(value) ? value : fallback;
        } catch (error) {
            return fallback;
        }
    }

    function normalize(value) {
        return String(value || '').trim().toLocaleLowerCase('ru-RU').replace(/\s+/g, ' ');
    }

    function cardCategory(card) {
        var element = card.querySelector('[data-category-name],.dish-category,.category-name,.category,.card-content>span:first-child');
        return element ? (element.dataset.categoryName || element.textContent || '').trim() : '';
    }

    function hiddenPreferences() {
        return readJson(HIDDEN_KEY, []);
    }

    function hideReasonFor(card) {
        var id = String(card.dataset.detailId || '');
        var category = normalize(cardCategory(card));
        return hiddenPreferences().find(function (entry) {
            if (!entry || entry.type !== 'dish') return false;
            if (String(entry.id) === id) return true;
            return entry.reason === 'category' && category && normalize(entry.category) === category;
        });
    }

    function applyHiddenPreference(card) {
        if (!card || !card.matches || !card.matches('.content-detail-card[data-detail-type="dish"][data-detail-id]')) return;
        if (hideReasonFor(card)) {
            card.hidden = true;
            card.classList.add('cc-user-hidden');
            card.dataset.hiddenByPreference = 'true';
        }
    }

    function addStylesheet() {
        if (stylesheetAdded || !document.head) return;
        stylesheetAdded = true;
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'assets/css/content-card-actions.css?v=2026121001';
        document.head.appendChild(link);
    }

    function ensureActionUi() {
        if (backdrop) return;
        addStylesheet();

        backdrop = document.createElement('div');
        backdrop.id = 'contentCardActionBackdrop';
        backdrop.className = 'cc-action-backdrop';
        backdrop.setAttribute('aria-hidden', 'true');
        backdrop.addEventListener('click', closeActionMenu);

        spotlight = document.createElement('div');
        spotlight.id = 'contentCardActionSpotlight';
        spotlight.className = 'cc-action-spotlight';
        spotlight.setAttribute('aria-hidden', 'true');

        actionPanel = document.createElement('section');
        actionPanel.id = 'contentCardActionPanel';
        actionPanel.className = 'cc-action-panel';
        actionPanel.setAttribute('aria-label', 'Действия с блюдом');
        actionPanel.innerHTML =
            '<div class="cc-action-heading"><span class="cc-action-drag" aria-hidden="true"></span><strong class="cc-action-title">Действия с блюдом</strong><button class="cc-action-close" type="button" aria-label="Закрыть">×</button></div>' +
            '<div class="cc-action-list">' +
                '<button type="button" data-card-action="favorite"><span class="cc-action-icon" aria-hidden="true">♡</span><span>В избранное</span></button>' +
                '<button type="button" data-card-action="collection"><span class="cc-action-icon" aria-hidden="true">▤</span><span>В подборку</span></button>' +
                '<button type="button" data-card-action="share"><span class="cc-action-icon" aria-hidden="true">↗</span><span>Поделиться</span></button>' +
                '<button type="button" data-card-action="similar"><span class="cc-action-icon" aria-hidden="true">⌕</span><span>Похожие</span></button>' +
                '<button type="button" data-card-action="chef"><span class="cc-action-icon" aria-hidden="true">♨</span><span>Блюда повара</span></button>' +
                '<button type="button" data-card-action="hide"><span class="cc-action-icon" aria-hidden="true">⊘</span><span>Скрыть</span></button>' +
            '</div>' +
            '<div class="cc-collection-picker" hidden></div>';

        hideDialog = document.createElement('div');
        hideDialog.id = 'contentCardHideDialog';
        hideDialog.className = 'cc-hide-overlay';
        hideDialog.setAttribute('aria-hidden', 'true');
        hideDialog.innerHTML =
            '<section class="cc-hide-dialog" role="dialog" aria-modal="true" aria-labelledby="ccHideTitle">' +
                '<button class="cc-hide-close" type="button" aria-label="Закрыть">×</button>' +
                '<div class="cc-hide-mark" aria-hidden="true">−</div>' +
                '<h2 id="ccHideTitle">Скрыть блюдо</h2>' +
                '<p class="cc-hide-description">Будем показывать меньше таких блюд</p>' +
                '<form class="cc-hide-reasons">' +
                    '<label><input type="radio" name="ccHideReason" value="taste"><span>Блюдо не в моем вкусе</span></label>' +
                    '<label><input type="radio" name="ccHideReason" value="category"><span>Не интересует категория блюда</span></label>' +
                    '<label><input type="radio" name="ccHideReason" value="content"><span>Не приемлемый контент</span></label>' +
                    '<label><input type="radio" name="ccHideReason" value="other"><span>Другой повод</span></label>' +
                    '<div class="cc-hide-error" role="status" aria-live="polite"></div>' +
                    '<div class="cc-hide-actions"><button type="button" class="cc-hide-cancel">Отмена</button><button type="submit" class="cc-hide-confirm" disabled>Скрыть блюдо</button></div>' +
                '</form>' +
            '</section>';

        actionPanel.querySelector('.cc-action-close').addEventListener('click', closeActionMenu);
        actionPanel.addEventListener('click', onActionClick);
        hideDialog.querySelector('.cc-hide-close').addEventListener('click', closeHideDialog);
        hideDialog.querySelector('.cc-hide-cancel').addEventListener('click', closeHideDialog);
        hideDialog.addEventListener('click', function (event) {
            if (event.target === hideDialog) closeHideDialog();
        });
        hideDialog.querySelectorAll('input[name="ccHideReason"]').forEach(function (radio) {
            radio.addEventListener('change', function () {
                hideDialog.querySelector('.cc-hide-confirm').disabled = false;
                hideDialog.querySelector('.cc-hide-error').textContent = '';
            });
        });
        hideDialog.querySelector('.cc-hide-reasons').addEventListener('submit', function (event) {
            event.preventDefault();
            saveHiddenDish();
        });

        document.body.append(backdrop, spotlight, actionPanel, hideDialog);
    }

    function getCardItem(card) {
        var titleElement = card.querySelector('.dish,.favorite-content-title,.cart-item-name,[data-dish-title],h3');
        var imageElement = card.querySelector('.dish-card-photo img,.favorite-content-image,img');
        var sellerElement = card.querySelector('.chef,.favorite-content-author,.cart-item-chef');
        var priceElement = card.querySelector('.price,.dish-price,.card-purchase-info');
        var priceMatch = priceElement && priceElement.textContent.match(/[\d\s.,]+/);
        return {
            title: titleElement ? titleElement.textContent.trim() : 'Блюдо',
            image: imageElement ? imageElement.currentSrc || imageElement.src : '',
            seller_name: sellerElement ? sellerElement.textContent.trim() : '',
            user_id: String(card.dataset.sellerId || card.dataset.userId || ''),
            category_name: cardCategory(card),
            price: priceMatch ? Number(priceMatch[0].replace(/\s/g, '').replace(',', '.')) || 0 : 0,
            weight: ''
        };
    }

    function getCollections() {
        return readJson(COLLECTIONS_KEY, []);
    }

    function dispatchCollectionsChange() {
        document.dispatchEvent(new CustomEvent('icookcollectionschange'));
    }

    function createCollection(name) {
        var cleanName = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 60);
        if (!cleanName) return null;
        var collections = getCollections();
        var existing = collections.find(function (collection) {
            return normalize(collection.name) === normalize(cleanName);
        });
        if (existing) return existing;
        var collection = { id: 'collection-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), name: cleanName, createdAt: Date.now(), items: [] };
        collections.push(collection);
        localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(collections));
        dispatchCollectionsChange();
        return collection;
    }

    function addCardToCollection(collectionId, card) {
        var collections = getCollections();
        var collection = collections.find(function (entry) { return entry.id === collectionId; });
        if (!collection) return false;
        collection.items = Array.isArray(collection.items) ? collection.items : [];
        var id = String(card.dataset.detailId);
        if (collection.items.some(function (entry) { return entry.type === 'dish' && String(entry.id) === id; })) {
            notify('Это блюдо уже есть в подборке');
            return false;
        }
        var item = getCardItem(card);
        item.id = id;
        collection.items.push({ type: 'dish', id: id, item: item });
        localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(collections));
        dispatchCollectionsChange();
        notify('Добавлено в подборку «' + collection.name + '»');
        return true;
    }

    function showCollectionPicker() {
        var picker = actionPanel.querySelector('.cc-collection-picker');
        var list = getCollections();
        picker.replaceChildren();
        var header = document.createElement('div');
        header.className = 'cc-picker-heading';
        var back = document.createElement('button');
        back.type = 'button';
        back.className = 'cc-picker-back';
        back.textContent = '‹';
        back.setAttribute('aria-label', 'Назад к действиям');
        back.addEventListener('click', function () {
            picker.hidden = true;
            actionPanel.querySelector('.cc-action-list').hidden = false;
        });
        header.append(back, document.createTextNode('Добавить в подборку'));
        picker.appendChild(header);

        if (list.length) {
            var collectionList = document.createElement('div');
            collectionList.className = 'cc-collection-list';
            list.forEach(function (collection) {
                var button = document.createElement('button');
                button.type = 'button';
                button.className = 'cc-collection-choice';
                button.textContent = collection.name + ' · ' + (Array.isArray(collection.items) ? collection.items.length : 0);
                button.addEventListener('click', function () {
                    if (activeCard) addCardToCollection(collection.id, activeCard);
                    closeActionMenu();
                });
                collectionList.appendChild(button);
            });
            picker.appendChild(collectionList);
        } else {
            var empty = document.createElement('p');
            empty.className = 'cc-collection-empty';
            empty.textContent = 'Создайте первую подборку';
            picker.appendChild(empty);
        }

        var form = document.createElement('form');
        form.className = 'cc-create-collection';
        form.innerHTML = '<input name="name" maxlength="60" required placeholder="Название подборки" aria-label="Название подборки"><button type="submit">Создать</button>';
        form.addEventListener('submit', function (event) {
            event.preventDefault();
            var collection = createCollection(form.elements.name.value);
            if (!collection) return;
            if (activeCard) addCardToCollection(collection.id, activeCard);
            closeActionMenu();
        });
        picker.appendChild(form);
        actionPanel.querySelector('.cc-action-list').hidden = true;
        picker.hidden = false;
        form.elements.name.focus();
    }

    function isFavorite(id) {
        if (typeof window.isContentFavorite === 'function') return window.isContentFavorite('dish', id);
        return readJson('favoriteContent', []).some(function (entry) { return entry.type === 'dish' && String(entry.id) === String(id); }) ||
            readJson('favorites', []).some(function (entry) { return String(entry) === String(id); });
    }

    function addToFavorites(card) {
        var id = String(card.dataset.detailId);
        if (isFavorite(id)) {
            notify('Блюдо уже в избранном');
            closeActionMenu();
            return;
        }
        var item = getCardItem(card);
        if (typeof window.toggleContentFavorite === 'function') {
            window.toggleContentFavorite('dish', id, item);
        } else {
            var entries = readJson('favoriteContent', []);
            entries.push({ type: 'dish', id: id, addedAt: Date.now(), item: item });
            localStorage.setItem('favoriteContent', JSON.stringify(entries));
            var legacy = readJson('favorites', []);
            if (!legacy.some(function (entry) { return String(entry) === id; })) legacy.push(Number(id) || id);
            localStorage.setItem('favorites', JSON.stringify(legacy));
            document.dispatchEvent(new CustomEvent('favoritecontentchange', { detail: { type: 'dish', id: id, added: true } }));
        }
        notify('Добавлено в избранное');
        closeActionMenu();
    }

    function shareCard(card) {
        var url = new URL(detailUrl(card), window.location.href).href;
        var data = { title: getCardItem(card).title, text: 'Посмотри это блюдо в «Я готовлю — ты ешь!»', url: url };
        if (navigator.share) {
            navigator.share(data).catch(function (error) {
                if (error && error.name !== 'AbortError') notify('Не удалось открыть меню «Поделиться»');
            });
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () { notify('Ссылка скопирована'); }, function () { notify('Не удалось скопировать ссылку'); });
        } else {
            var input = document.createElement('textarea');
            input.value = url;
            input.style.position = 'fixed';
            input.style.opacity = '0';
            document.body.appendChild(input);
            input.select();
            try { document.execCommand('copy'); notify('Ссылка скопирована'); } catch (error) { notify('Не удалось скопировать ссылку'); }
            input.remove();
        }
        closeActionMenu();
    }

    function openHideDialog() {
        actionPanel.classList.remove('is-active');
        hideDialog.classList.add('is-active');
        hideDialog.setAttribute('aria-hidden', 'false');
        hideDialog.querySelectorAll('input[name="ccHideReason"]').forEach(function (input) { input.checked = false; });
        hideDialog.querySelector('.cc-hide-confirm').disabled = true;
        hideDialog.querySelector('.cc-hide-error').textContent = '';
        hideDialog.querySelector('.cc-hide-close').focus();
    }

    function closeHideDialog() {
        if (!hideDialog) return;
        hideDialog.classList.remove('is-active');
        hideDialog.setAttribute('aria-hidden', 'true');
        closeActionMenu();
    }

    function saveHiddenDish() {
        if (!activeCard) return;
        var chosen = hideDialog.querySelector('input[name="ccHideReason"]:checked');
        if (!chosen) {
            hideDialog.querySelector('.cc-hide-error').textContent = 'Выберите причину';
            return;
        }
        var id = String(activeCard.dataset.detailId);
        var hidden = hiddenPreferences().filter(function (entry) { return String(entry.id) !== id; });
        hidden.push({ type: 'dish', id: id, reason: chosen.value, category: chosen.value === 'category' ? cardCategory(activeCard) : '' });
        localStorage.setItem(HIDDEN_KEY, JSON.stringify(hidden));
        applyHiddenPreference(activeCard);
        notify('Понял. Будем показывать меньше таких блюд');
        closeHideDialog();
    }

    function onActionClick(event) {
        var button = event.target.closest('[data-card-action]');
        if (!button || !activeCard) return;
        var action = button.dataset.cardAction;
        if (action === 'favorite') addToFavorites(activeCard);
        else if (action === 'collection') showCollectionPicker();
        else if (action === 'share') shareCard(activeCard);
        else if (action === 'similar') {
            var url = detailUrl(activeCard) + '#similar-dishes';
            closeActionMenu();
            window.location.assign(url);
        } else if (action === 'chef') {
            var sellerId = activeCard.dataset.sellerId || activeCard.dataset.userId;
            if (!sellerId) {
                var dishId = activeCard.dataset.detailId;
                fetch('/api/dish_detail.php?id=' + encodeURIComponent(dishId), { cache: 'no-store' })
                    .then(function (response) {
                        if (!response.ok) throw new Error('Dish lookup failed');
                        return response.json();
                    })
                    .then(function (data) {
                        var dish = data && data.dish;
                        if (!data.success || !dish || !dish.user_id) throw new Error('Chef unavailable');
                        closeActionMenu();
                        window.location.assign('menu.html?seller_id=' + encodeURIComponent(dish.user_id));
                    })
                    .catch(function () { notify('Не удалось определить повара для этого блюда'); });
                return;
            }
            closeActionMenu();
            window.location.assign('menu.html?seller_id=' + encodeURIComponent(sellerId));
        } else if (action === 'hide') openHideDialog();
    }

    function notify(message) {
        if (typeof window.showToast === 'function') {
            window.showToast(message);
            return;
        }
        var toast = document.getElementById('ccActionToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'ccActionToast';
            toast.className = 'cc-action-toast';
            toast.setAttribute('role', 'status');
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add('is-visible');
        window.clearTimeout(toast._hideTimer);
        toast._hideTimer = window.setTimeout(function () { toast.classList.remove('is-visible'); }, 2600);
    }

    function openActionMenu(card) {
        if (!card || isProfilePage() || card.dataset.detailType !== 'dish' || !card.dataset.detailId) return;
        ensureActionUi();
        activeCard = card;
        currentCardItem = getCardItem(card);
        var rect = card.getBoundingClientRect();
        spotlight.replaceChildren(card.cloneNode(true));
        var clone = spotlight.firstElementChild;
        clone.removeAttribute('id');
        clone.removeAttribute('role');
        clone.removeAttribute('tabindex');
        clone.setAttribute('aria-hidden', 'true');
        clone.querySelectorAll('[id]').forEach(function (element) { element.removeAttribute('id'); });
        clone.querySelectorAll('[tabindex]').forEach(function (element) { element.removeAttribute('tabindex'); });
        spotlight.style.left = rect.left + 'px';
        spotlight.style.top = rect.top + 'px';
        spotlight.style.width = rect.width + 'px';
        spotlight.style.height = rect.height + 'px';
        spotlight.style.setProperty('--target-width', Math.min(rect.width * 1.05, window.innerWidth - 32, Math.max(rect.width, window.innerWidth * .48)) + 'px');
        spotlight.style.setProperty('--target-height', Math.min(rect.height * 1.05, window.innerHeight * .56) + 'px');
        spotlight.classList.add('is-visible');
        backdrop.classList.add('is-visible');
        actionPanel.querySelector('.cc-action-title').textContent = currentCardItem.title || 'Действия с блюдом';
        actionPanel.querySelector('.cc-action-list').hidden = false;
        actionPanel.querySelector('.cc-collection-picker').hidden = true;
        actionPanel.classList.add('is-active');
        actionPanel.setAttribute('aria-hidden', 'false');
        hideDialog.classList.remove('is-active');
        hideDialog.setAttribute('aria-hidden', 'true');
        window.requestAnimationFrame(function () {
            spotlight.classList.add('is-moving');
            spotlight.style.left = Math.max(16, window.innerWidth - parseFloat(spotlight.style.getPropertyValue('--target-width')) - 16) + 'px';
            spotlight.style.top = '16px';
            spotlight.style.width = 'var(--target-width)';
            spotlight.style.height = 'var(--target-height)';
        });
    }

    function closeActionMenu() {
        if (actionPanel) {
            actionPanel.classList.remove('is-active');
            actionPanel.setAttribute('aria-hidden', 'true');
        }
        if (backdrop) backdrop.classList.remove('is-visible');
        if (spotlight) {
            spotlight.classList.remove('is-visible', 'is-moving');
            spotlight.replaceChildren();
            spotlight.removeAttribute('style');
        }
        if (hideDialog) {
            hideDialog.classList.remove('is-active');
            hideDialog.setAttribute('aria-hidden', 'true');
        }
        activeCard = null;
        currentCardItem = null;
    }

    function cancelPress() {
        window.clearTimeout(pressTimer);
        pressTimer = 0;
        activePress = null;
    }

    function prepare(root) {
        if (root.nodeType === 1 && (root.classList.contains('cc-action-spotlight') || root.closest('.cc-action-spotlight'))) return;
        if (root.matches && root.matches('.content-detail-card[data-detail-type][data-detail-id]')) {
            root.setAttribute('role', 'link');
            root.setAttribute('tabindex', '0');
            root.style.cursor = 'pointer';
            if (!isProfilePage()) applyHiddenPreference(root);
        }
        if (root.querySelectorAll) {
            root.querySelectorAll('.content-detail-card[data-detail-type][data-detail-id]').forEach(function (card) {
                card.setAttribute('role', 'link');
                card.setAttribute('tabindex', '0');
                card.style.cursor = 'pointer';
                if (!isProfilePage()) applyHiddenPreference(card);
            });
        }
    }

    document.addEventListener('pointerdown', function (event) {
        if (isProfilePage() || event.button !== 0 || !event.isPrimary || isInteractiveTarget(event.target)) return;
        var card = event.target.closest('.content-detail-card[data-detail-type="dish"][data-detail-id]');
        if (!card) return;
        cancelPress();
        activePress = { card: card, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
        pressTimer = window.setTimeout(function () {
            if (!activePress || activePress.card !== card) return;
            openActionMenu(card);
            suppressClickCard = card;
            window.clearTimeout(suppressTimer);
            suppressTimer = window.setTimeout(function () { suppressClickCard = null; }, 1200);
        }, LONG_PRESS_MS);
    }, true);

    document.addEventListener('pointermove', function (event) {
        if (!activePress || event.pointerId !== activePress.pointerId) return;
        if (Math.abs(event.clientX - activePress.x) > 12 || Math.abs(event.clientY - activePress.y) > 12) cancelPress();
    }, true);

    document.addEventListener('pointerup', function (event) {
        if (activePress && event.pointerId === activePress.pointerId) cancelPress();
    }, true);
    document.addEventListener('pointercancel', function (event) {
        if (activePress && event.pointerId === activePress.pointerId) cancelPress();
    }, true);

    document.addEventListener('click', function (event) {
        var card = event.target.closest('.content-detail-card[data-detail-type][data-detail-id]');
        if (suppressClickCard && card === suppressClickCard) {
            event.preventDefault();
            event.stopImmediatePropagation();
            suppressClickCard = null;
            window.clearTimeout(suppressTimer);
        }
    }, true);

    document.addEventListener('click', function (event) {
        var card = event.target.closest('.content-detail-card[data-detail-type][data-detail-id]');
        if (!card || isInteractiveTarget(event.target)) return;
        openCard(card);
    });

    document.addEventListener('contextmenu', function (event) {
        if (event.target.closest('.content-detail-card[data-detail-type="dish"]')) event.preventDefault();
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            closeActionMenu();
            return;
        }
        if (event.key !== 'Enter' && event.key !== ' ') return;
        var card = event.target.closest('.content-detail-card[data-detail-type][data-detail-id]');
        if (!card || event.target !== card || isInteractiveTarget(event.target)) return;
        event.preventDefault();
        openCard(card);
    });

    if (!isProfilePage()) addStylesheet();
    prepare(document);
    new MutationObserver(function (records) {
        records.forEach(function (record) {
            record.addedNodes.forEach(function (node) {
                if (node.nodeType === 1) prepare(node);
            });
        });
    }).observe(document.documentElement, { childList: true, subtree: true });

    window.IcookCardActions = {
        getCollections: getCollections,
        createCollection: createCollection,
        deleteCollection: function (id) {
            localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(getCollections().filter(function (entry) { return entry.id !== id; })));
            dispatchCollectionsChange();
        }
    };
})();
