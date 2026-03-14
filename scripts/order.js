// variables for main functionality

// calc form elements
const fromInput = document.getElementById('from');
const toInput = document.getElementById('to');
const calcButton = document.getElementById('calc');
const submitButton = document.getElementById('submit');

// result elements
const distanceValue = document.getElementById('distanceValue');
const durationValue = document.getElementById('durationValue');
const rateValue = document.getElementById('rateValue');
const totalValue = document.getElementById('totalValue');

// order form elements
const orderForm = document.getElementById('orderForm');
const nameInput = document.getElementById('customerName');
const phoneInput = document.getElementById('customerPhone');
const commentInput = document.getElementById('comment');
const orderSuccessBlock = document.getElementById('orderSuccess');
const orderIdValue = document.getElementById('orderId');

// size cards elements
const sizes = document.querySelectorAll('.main-size-card');
const speedBlocks = document.querySelectorAll('.speed-block');

// variables for map, route and calculations
let map;
let mapRoute;
let calculation;

// cost per km by package size
const RATES = { xs: 9, s: 13, m: 20, l: 27, xl: 35, max: 70 };

// minimum cost by package size
const MIN_BY_SIZE = { xs: 149, s: 199, m: 249, l: 349, xl: 499, max: 999 };

function renderInfo(info = null) {
    distanceValue.textContent = info ? info['distanceText'] : '—';
    durationValue.textContent = info ? info['durationText'] : '—';
    rateValue.textContent = info ? info['rateText'] : '—';
    totalValue.textContent = info ? info['totalText'] : '—';
}

function failedCalculation() {
    calculation = null;
    renderInfo();
    alert('Не удалось построить маршрут. Проверьте адреса и выбранные параметры.');
    submitButton.disabled = true;
}

// map startup
ymaps.ready(() => {
    // create map with Moscow center
    map = new ymaps.Map('map', {
        center: [55.751244, 37.618423],
        zoom: 5,
        controls: ['zoomControl']
    });

    // connect Yandex address hints to inputs
    new ymaps.SuggestView('from');
    new ymaps.SuggestView('to');
    renderInfo();

    // package size selection logic
    sizes.forEach((element) => {
        element.addEventListener('click', () => {
            sizes.forEach((card) => card.classList.toggle('is-active', card.dataset.value === element.dataset.value));
            renderInfo();
        });
    });

    // delivery speed selection logic
    speedBlocks.forEach((block) => {
        block.addEventListener('click', () => {
            speedBlocks.forEach((item) => item.classList.toggle('is-active', item.dataset.value === block.dataset.value));
        });
    });

    // enable "Calculate" only when both addresses are filled
    [fromInput, toInput].forEach((input) => {
        input.addEventListener('change', () => {
            calcButton.disabled = !(fromInput.value && toInput.value);
            renderInfo();
        });
    });

    // main calculation: build route and calculate cost
    calcButton.addEventListener('click', () => {
        // remove old route from map
        if (mapRoute) {
            map.geoObjects.remove(mapRoute);
            mapRoute = null;
        }

        // create route from entered points
        mapRoute = new ymaps.multiRouter.MultiRoute(
            { referencePoints: [fromInput.value, toInput.value] },
            { boundsAutoApply: false }
        );

        // add new route to map
        map.geoObjects.add(mapRoute);

        // route loaded successfully: calculate metrics
        mapRoute.model.events.add('requestsuccess', () => {
            try {
                const activeRoute = mapRoute.getActiveRoute();
                if (!activeRoute) {
                    return failedCalculation();
                }

                const km = activeRoute.properties.get('distance').value / 1000;
                const size = document.querySelector('.main-size-card.is-active').dataset.value;
                const total = Math.max(MIN_BY_SIZE[size], Math.ceil(km * RATES[size]));
                const duration = Math.min(30, 1 + Math.ceil(km / 80));
                const speed = document.querySelector('.speed-block.is-active')?.dataset.value || 'normal';

                calculation = {
                    from: fromInput.value,
                    to: toInput.value,
                    size: size,
                    speed: speed,
                    distance: km.toFixed(1),
                    duration: duration,
                    rate: RATES[size],
                    total: total
                };

                renderInfo({
                    distanceText: `${calculation.distance} км`,
                    durationText: `${calculation.duration} дн.`,
                    rateText: `${calculation.rate} ₽/км`,
                    totalText: calculation.total
                });

                submitButton.disabled = false;
            } catch (err) {
                failedCalculation();
            }
        });

        // route request failed
        mapRoute.model.events.add('requestfail', (event) => {
            console.error('Route request failed:', event);
            failedCalculation();
        });
    });
});

// submit order (demo without backend)
submitButton.addEventListener('click', async () => {
    if (!calculation) {
        alert('Сначала рассчитайте стоимость, чтобы оформить заявку.');
        return;
    }

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const comment = commentInput.value.trim();

    if (!name) {
        alert('Введите имя');
        return;
    }

    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
        alert('Введите корректный телефон (минимум 10 цифр)');
        return;
    }

    const payload = {
        id: Math.floor(Math.random() * (100000 - 10000 + 1)) + 10000,
        customer: { name, phone, comment },
        calculation,
        createdAt: new Date().toISOString()
    };

    console.log('Заказ: ' + payload.id, payload);
    orderIdValue.textContent = payload.id;

    orderForm.style.display = 'none';
    orderSuccessBlock.classList.add('is-visible');
});