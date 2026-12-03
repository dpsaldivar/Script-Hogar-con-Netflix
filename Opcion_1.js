//variante 1.0 SIN CONTROLES DE REPRODUCTOR (DESPAUSAR CON TECLADO, ADELANTAR O RETRASAR CON FLECHAS)

(function () {
    // 1. Ocultar únicamente OneTrust y los modales molestos
    const selectores = [
        '#onetrust-consent-sdk, .onetrust-pc-container, #optanon-popup-bg',
        'div[role="dialog"].default-ltr-yhcdbf-cache-1bezb6l.e1ih54e40',
        '[component="div"].nf-modal, .PlayerControlsNeoBackdrop'
    ];

    const style = document.documentElement.appendChild(document.createElement('style'));
    style.textContent = `
        ${selectores.join(', ')} { 
            display: none !important; 
            opacity: 0 !important; 
            pointer-events: none !important; 
            z-index: -9999 !important; 
        }
    `;
})();

_________________________________________________________________________________________

// VARIANTE 1.2 Botones PAUSA/REANUDAR adelantar y regresar 30s

(function () {
    // 1. Ocultar únicamente OneTrust y los modales molestos de forma discreta por CSS
    const selectores = [
        '#onetrust-consent-sdk, .onetrust-pc-container, #optanon-popup-bg',
        'div[role="dialog"].default-ltr-yhcdbf-cache-1bezb6l.e1ih54e40',
        '[component="div"].nf-modal, .PlayerControlsNeoBackdrop'
    ];

    const style = document.documentElement.appendChild(document.createElement('style'));
    style.textContent = `
        ${selectores.join(', ')} { 
            display: none !important; 
            opacity: 0 !important; 
            pointer-events: none !important; 
            z-index: -9999 !important; 
        }

        /* Estilos del panel de control flotante inyectado de forma segura */
        .nx-custom-nav-panel {
            position: fixed;
            bottom: 120px;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            align-items: center;
            gap: 24px;
            z-index: 2147483647;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.3s ease, visibility 0.3s ease;
            pointer-events: auto;
        }
        /* Clase para mostrar los botones cuando hay movimiento */
        .nx-custom-nav-panel.show {
            opacity: 1;
            visibility: visible;
        }
        
        /* DISEÑO REQUERIDO: Forma redonda, negra transparentada al 80% (20% de opacidad) */
        .nx-nav-btn {
            background: rgba(0, 0, 0, 0.20) !important;
            border: 1px solid rgba(255, 255, 255, 0.2) !important;
            color: #ffffff !important;
            border-radius: 50% !important;
            width: 55px !important;
            height: 55px !important;
            font-size: 13px !important;
            font-weight: bold !important;
            cursor: pointer !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
            transition: background 0.2s, transform 0.1s, border-color 0.2s;
        }
        /* Botón central de Play/Pausa */
        .nx-nav-btn-main {
            width: 65px !important;
            height: 65px !important;
            font-size: 16px !important;
            background: rgba(0, 0, 0, 0.25) !important;
        }
        
        /* Al pasar el mouse NO se vuelve rojo. Solo se aclara sutilmente el fondo */
        .nx-nav-btn:hover {
            background: rgba(255, 255, 255, 0.15) !important;
            border-color: rgba(255, 255, 255, 0.4) !important;
            transform: scale(1.06);
            color: #ffffff !important;
        }
        .nx-nav-btn:active {
            transform: scale(0.94);
        }
    `;

    // 2. Inyección segura de la barra flotante controlada por la API de Netflix
    function crearBotonesFlotantes() {
        let panel = document.querySelector('.nx-custom-nav-panel');
        if (!panel && document.body) {
            panel = document.createElement('div');
            panel.className = 'nx-custom-nav-panel';

            // Botón Retroceder 30 segundos
            const btnBack = document.createElement('button');
            btnBack.className = 'nx-nav-btn';
            btnBack.textContent = '-30s';
            btnBack.addEventListener('click', (e) => {
                e.stopPropagation();
                try {
                    const vP = netflix.appContext.state.playerApp.getAPI().videoPlayer;
                    const api = vP.getVideoPlayerBySessionId(vP.getAllPlayerSessionIds());
                    if (api) api.seek(Math.max(0, api.getCurrentTime() - 30000));
                } catch (err) {}
            });

            // Botón Central: PLAY / PAUSA
            const btnPlayPause = document.createElement('button');
            btnPlayPause.className = 'nx-nav-btn nx-nav-btn-main';
            
            const videoNat = document.querySelector('video');
            btnPlayPause.textContent = (videoNat && videoNat.paused) ? '▶' : '❚❚';

            btnPlayPause.addEventListener('click', (e) => {
                e.stopPropagation();
                try {
                    const vP = netflix.appContext.state.playerApp.getAPI().videoPlayer;
                    const api = vP.getVideoPlayerBySessionId(vP.getAllPlayerSessionIds());
                    if (api) {
                        if (api.isPaused()) {
                            api.play();
                            btnPlayPause.textContent = '❚❚';
                        } else {
                            api.pause();
                            btnPlayPause.textContent = '▶';
                        }
                    }
                } catch (err) {}
            });

            // Botón Adelantar 30 segundos
            const btnForward = document.createElement('button');
            btnForward.className = 'nx-nav-btn';
            btnForward.textContent = '+30s';
            btnForward.addEventListener('click', (e) => {
                e.stopPropagation();
                try {
                    const vP = netflix.appContext.state.playerApp.getAPI().videoPlayer;
                    const api = vP.getVideoPlayerBySessionId(vP.getAllPlayerSessionIds());
                    if (api) api.seek(api.getCurrentTime() + 30000);
                } catch (err) {}
            });

            // Vincular los cambios si el usuario usa la barra espaciadora del teclado
            if (videoNat) {
                videoNat.addEventListener('play', () => { btnPlayPause.textContent = '❚❚'; }, { passive: true });
                videoNat.addEventListener('pause', () => { btnPlayPause.textContent = '▶'; }, { passive: true });
            }

            panel.appendChild(btnBack);
            panel.appendChild(btnPlayPause);
            panel.appendChild(btnForward);
            document.body.appendChild(panel);
        }
    }

    // 3. Temporizador inteligente para el desvanecimiento automático (Fade out)
    let timeoutMouse;
    function manejarMovimientoMouse() {
        const panel = document.querySelector('.nx-custom-nav-panel');
        if (panel) {
            panel.classList.add('show');
            clearTimeout(timeoutMouse);
            timeoutMouse = setTimeout(() => {
                panel.classList.remove('show');
            }, 2000); // Se oculta tras 2 segundos sin movimiento
        }
    }

    // Inicializar inyección de botones
    crearBotonesFlotantes();

    // El MutationObserver solo asegura que los botones sigan en el body si cambia la página
    new MutationObserver(crearBotonesFlotantes).observe(document.documentElement, { 
        childList: true, 
        subtree: true 
    });

    // Escuchar la actividad del mouse para alternar la visibilidad
    document.addEventListener('mousemove', manejarMovimientoMouse, { passive: true });
    document.addEventListener('click', manejarMovimientoMouse, { passive: true });
})();

___________________________________________________________________________________________________________

// VARIANTE 1.3 barra de tiempo, botón de pausa y adelantar/retrasar 30s

(function () {
    // 1. Ocultar únicamente OneTrust y los modales molestos de forma discreta por CSS
    const selectores = [
        '#onetrust-consent-sdk, .onetrust-pc-container, #optanon-popup-bg',
        'div[role="dialog"].default-ltr-yhcdbf-cache-1bezb6l.e1ih54e40',
        '[component="div"].nf-modal, .PlayerControlsNeoBackdrop',
        '.watch-video--controls-container, [data-uia="controls-container"]' 
    ];

    const style = document.documentElement.appendChild(document.createElement('style'));
    style.textContent = `
        ${selectores.join(', ')} { 
            display: none !important; 
            opacity: 0 !important; 
            pointer-events: none !important; 
            z-index: -9999 !important; 
        }

        /* OBLIGA AL NAVEGADOR A ENCENDER EL REPRODUCTOR NATIVO CON EL MOVIMIENTO */
        video::-webkit-media-controls { 
            display: flex !important; 
        }

        /* BLOQUEO CRÍTICO: La barra nativa se muestra real en pantalla, pero ignora clics y arrastres */
        video::-webkit-media-controls-panel {
            pointer-events: none !important;
        }

        /* El video mantiene eventos activos para que el navegador capte el mouse y pinte su barra nativa */
        video { 
            pointer-events: auto !important; 
            cursor: default !important; 
        }

        /* Estilos del panel de control flotante inyectado de forma segura */
        .nx-custom-nav-panel {
            position: fixed;
            bottom: 120px; 
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            align-items: center;
            gap: 24px;
            z-index: 2147483647;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.3s ease, visibility 0.3s ease;
            pointer-events: auto;
        }
        /* Clase para mostrar los botones cuando hay movimiento */
        .nx-custom-nav-panel.show {
            opacity: 1;
            visibility: visible;
        }
        
        /* DISEÑO REQUERIDO: Forma redonda, negra transparentada al 80% (20% de opacidad) */
        .nx-nav-btn {
            background: rgba(0, 0, 0, 0.20) !important;
            border: 1px solid rgba(255, 255, 255, 0.2) !important;
            color: #ffffff !important;
            border-radius: 50% !important;
            width: 55px !important;
            height: 55px !important;
            font-size: 13px !important;
            font-weight: bold !important;
            cursor: pointer !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
            transition: background 0.2s, transform 0.1s, border-color 0.2s;
        }
        /* Botón central de Play/Pausa */
        .nx-nav-btn-main {
            width: 65px !important;
            height: 65px !important;
            font-size: 16px !important;
            background: rgba(0, 0, 0, 0.25) !important;
        }
        
        /* Al pasar el mouse NO se vuelve rojo. Solo se aclara sutilmente el fondo */
        .nx-nav-btn:hover {
            background: rgba(255, 255, 255, 0.15) !important;
            border-color: rgba(255, 255, 255, 0.4) !important;
            transform: scale(1.06);
            color: #ffffff !important;
        }
        .nx-nav-btn:active {
            transform: scale(0.94);
        }
    `;

    // 2. Inyección segura condicionada a la URL del reproductor
    function crearBotonesFlotantes() {
        // VALIDACIÓN DE PRIVACIDAD: Si no estamos viendo un video (/watch/), eliminamos el panel existente y salimos
        if (!window.location.pathname.includes('/watch/')) {
            const panelExistente = document.querySelector('.nx-custom-nav-panel');
            if (panelExistente) panelExistente.remove();
            return;
        }

        const videoNat = document.querySelector('video');
        if (videoNat) {
            if (!videoNat.hasAttribute('controls')) {
                videoNat.setAttribute('controls', 'true');
            }
            videoNat.removeAttribute('disablepictureinpicture');
        }

        let panel = document.querySelector('.nx-custom-nav-panel');
        if (!panel && document.body) {
            panel = document.createElement('div');
            panel.className = 'nx-custom-nav-panel';

            // Botón Retroceder 30 segundos
            const btnBack = document.createElement('button');
            btnBack.className = 'nx-nav-btn';
            btnBack.textContent = '-30s';
            btnBack.addEventListener('click', (e) => {
                e.stopPropagation();
                try {
                    const vP = netflix.appContext.state.playerApp.getAPI().videoPlayer;
                    const api = vP.getVideoPlayerBySessionId(vP.getAllPlayerSessionIds());
                    if (api) api.seek(Math.max(0, api.getCurrentTime() - 30000));
                } catch (err) {}
            });

            // Botón Central: PLAY / PAUSA
            const btnPlayPause = document.createElement('button');
            btnPlayPause.className = 'nx-nav-btn nx-nav-btn-main';
            btnPlayPause.textContent = (videoNat && videoNat.paused) ? '▶' : '❚❚';

            btnPlayPause.addEventListener('click', (e) => {
                e.stopPropagation();
                try {
                    const vP = netflix.appContext.state.playerApp.getAPI().videoPlayer;
                    const api = vP.getVideoPlayerBySessionId(vP.getAllPlayerSessionIds());
                    if (api) {
                        if (api.isPaused()) {
                            api.play();
                            btnPlayPause.textContent = '❚❚';
                        } else {
                            api.pause();
                            btnPlayPause.textContent = '▶';
                        }
                    }
                } catch (err) {}
            });

            // Botón Adelantar 30 segundos
            const btnForward = document.createElement('button');
            btnForward.className = 'nx-nav-btn';
            btnForward.textContent = '+30s';
            btnForward.addEventListener('click', (e) => {
                e.stopPropagation();
                try {
                    const vP = netflix.appContext.state.playerApp.getAPI().videoPlayer;
                    const api = vP.getVideoPlayerBySessionId(vP.getAllPlayerSessionIds());
                    if (api) api.seek(api.getCurrentTime() + 30000);
                } catch (err) {}
            });

            if (videoNat) {
                videoNat.addEventListener('play', () => { btnPlayPause.textContent = '❚❚'; }, { passive: true });
                videoNat.addEventListener('pause', () => { btnPlayPause.textContent = '▶'; }, { passive: true });
            }

            panel.appendChild(btnBack);
            panel.appendChild(btnPlayPause);
            panel.appendChild(btnForward);
            document.body.appendChild(panel);
        }
    }

    // 3. Temporizador inteligente para el desvanecimiento de tus botones redondos
    let timeoutMouse;
    function manejarMovimientoMouse() {
        // Si no estamos en el reproductor de video, ignoramos el movimiento del mouse completamente
        if (!window.location.pathname.includes('/watch/')) return;

        const panel = document.querySelector('.nx-custom-nav-panel');
        if (panel) {
            panel.classList.add('show');
            clearTimeout(timeoutMouse);
            timeoutMouse = setTimeout(() => {
                panel.classList.remove('show');
            }, 1000); 
        }
    }

    // Inicializar inyección de botones y configuración de video
    crearBotonesFlotantes();

    // El MutationObserver vigila la estabilidad del DOM, los controles nativos y los cambios de URL
    new MutationObserver(crearBotonesFlotantes).observe(document.documentElement, { 
        childList: true, 
        subtree: true,
        attributes: true,
        attributeFilter: ['controls']
    });

    // Escuchar la actividad del mouse para alternar la visibilidad
    document.addEventListener('mousemove', manejarMovimientoMouse, { passive: true });
    document.addEventListener('click', manejarMovimientoMouse, { passive: true });
})();


_________________________________________________________________________________________________________________
//Variante 1.4  Barra de tiempo custom y botones completamente funcionales.

(() => {
    const ocultos = '#onetrust-consent-sdk,.onetrust-pc-container,#optanon-popup-bg,div[role="dialog"].default-ltr-yhcdbf-cache-1bezb6l.e1ih54e40,[component="div"].nf-modal,.PlayerControlsNeoBackdrop,.watch-video--controls-container,[data-uia="controls-container"]';
    const svg = (d, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const el = (t, p = {}) => Object.assign(document.createElement(t), p);

    // 1. Estilos CSS (inyección única)
    if (!document.getElementById('nx-opt-css')) {
        document.documentElement.append(el('style', { id: 'nx-opt-css', textContent: `
            ${ocultos},video::-webkit-media-controls{display:none!important;opacity:0!important;pointer-events:none!important;z-index:-9999!important}
            video{pointer-events:auto!important;cursor:default!important}
            .nx-ui{opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s;pointer-events:auto;z-index:2147483647}
            .nx-ui.show{opacity:1;visibility:visible}
            .nx-panel{position:fixed;bottom:70px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:18px}
            .nx-btn{background:rgba(0,0,0,.2)!important;border:1px solid rgba(255,255,255,.2)!important;color:#fff!important;border-radius:50%!important;width:55px!important;height:55px!important;font:700 13px sans-serif!important;cursor:pointer!important;display:flex!important;align-items:center!important;justify-content:center!important;box-shadow:0 4px 15px rgba(0,0,0,.4);transition:.2s;padding:0!important}
            .nx-btn-main{width:65px!important;height:65px!important;font-size:16px!important;background:rgba(0,0,0,.25)!important}
            .nx-btn-sm{width:41px!important;height:41px!important;font-size:11px!important}
            .nx-btn:hover{background:rgba(255,255,255,.15)!important;border-color:rgba(255,255,255,.4)!important;transform:scale(1.06)}
            .nx-btn:active{transform:scale(.94)}
            .nx-next{position:fixed!important;right:24px!important;top:50%!important;transform:translateY(-50%)!important}
            .nx-next:hover{transform:translateY(-50%) scale(1.06)!important}
            .nx-next:active{transform:translateY(-50%) scale(.94)!important}
            .nx-home{position:fixed!important;left:24px!important;top:24px!important}
            .nx-tip{position:absolute;top:50%;background:rgba(0,0,0,.75);border:1px solid rgba(255,255,255,.2);color:#fff;padding:6px 12px;border-radius:6px;font:500 13px Netflix Sans,Helvetica Neue,Segoe UI,sans-serif;white-space:nowrap;pointer-events:none;opacity:0;transition:.2s;box-shadow:0 4px 15px rgba(0,0,0,.4)}
            .nx-next .nx-tip{right:68px;transform:translateY(-50%) translateX(6px)}
            .nx-home .nx-tip{left:68px;transform:translateY(-50%) translateX(-6px)}
            .nx-btn:hover .nx-tip{opacity:1;transform:translateY(-50%) translateX(0)}
            .nx-bar{position:fixed;bottom:36px;left:50%;transform:translateX(-50%);width:82%;max-width:1100px;display:flex;align-items:center;gap:14px;font:600 13px Netflix Sans,Helvetica Neue,Segoe UI,sans-serif;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.8);user-select:none}
            .nx-track{flex:1;height:6px;background:rgba(255,255,255,.25);border-radius:99px;cursor:pointer;transition:height .15s}
            .nx-track:hover{height:10px}
            .nx-fill{height:100%;width:0%;background:#e50914;border-radius:99px;pointer-events:none;position:relative}
            .nx-fill::after{content:'';position:absolute;right:-6px;top:50%;transform:translateY(-50%);width:14px;height:14px;border-radius:50%;background:#e50914;opacity:0;transition:opacity .15s}
            .nx-track:hover .nx-fill::after{opacity:1}
            .nx-fs{background:none;border:none;color:#fff;cursor:pointer;padding:4px;display:flex;opacity:.85;transition:.15s}
            .nx-fs:hover{opacity:1;transform:scale(1.12)}
        `}));
    }

    // 2. Estado y caché de nodos DOM
    let hideTimer = null, autoTimer = null, hover = false, url = '', ui = null, obsTick = false;

    const getApi = () => {
        try {
            const vp = window.netflix?.appContext?.state?.playerApp?.getAPI()?.videoPlayer;
            return vp?.getVideoPlayerBySessionId(vp.getAllPlayerSessionIds()[0]) || null;
        } catch { return null; }
    };

    const fmt = ms => {
        const s = Math.max(0, ms / 1000 | 0), h = s / 3600 | 0, m = (s % 3600) / 60 | 0;
        return (h ? `${h}:` : '') + `${String(m).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
    };

    // Control de visibilidad sincronizada
    const setVis = show => { if (ui) { ui.nodes.forEach(n => n.classList.toggle('show', show)); if (show) syncBar(); } };
    const toggleUI = (ms = 1000) => {
        if (!ui) return;
        setVis(true);
        clearTimeout(hideTimer);
        if (!hover) hideTimer = setTimeout(() => !hover && setVis(false), ms);
    };

    const bindHover = node => Object.assign(node, {
        onmouseenter: () => { hover = true; clearTimeout(hideTimer); setVis(true); },
        onmouseleave: () => { hover = false; toggleUI(1000); }
    });

    const btn = (html, cls, fn, lbl = '', reqApi = true) => {
        const b = el('button', { className: `nx-btn ${cls}`, innerHTML: html });
        if (lbl) b.ariaLabel = lbl;
        b.onclick = e => { e.stopPropagation(); toggleUI(2000); const a = getApi(); if (!reqApi || a) fn(a, b); };
        return b;
    };

    const salto = seg => a => a.seek(Math.max(0, a.getCurrentTime() + seg * 1000));

    // Actualiza la barra de tiempo solo cuando es visible
    const syncBar = () => {
        const a = ui?.bar.classList.contains('show') ? getApi() : null, dur = a?.getDuration();
        if (dur > 0) {
            const cur = a.getCurrentTime();
            ui.fill.style.width = `${(cur / dur) * 100}%`;
            ui.tCur.textContent = fmt(cur);
            ui.tDur.textContent = fmt(dur);
        }
    };

    // Despausa automáticamente en los primeros 10s y se autodestruye
    const startAutoPlay = () => {
        clearInterval(autoTimer);
        const end = Date.now() + 10000;
        autoTimer = setInterval(() => {
            if (!ui || Date.now() > end) return clearInterval(autoTimer);
            const a = getApi(), v = document.querySelector('video');
            a?.isPaused() && a.play();
            v?.paused && v.play().catch(() => {});
            if (v && !v.paused) { ui.bPlay.textContent = '❚❚'; clearInterval(autoTimer); }
        }, 400);
    };

    // Limpia nodos y temporizadores al salir de /watch/
    const destruir = () => {
        if (!ui) return;
        ui.nodes.forEach(n => n.remove());
        clearTimeout(hideTimer);
        clearInterval(autoTimer);
        ui = null; url = ''; hover = false;
    };

    // 3. Delegación global de eventos (evita fugas entre episodios)
    document.addEventListener('play', e => ui && e.target.tagName === 'VIDEO' && (ui.bPlay.textContent = '❚❚'), true);
    document.addEventListener('pause', e => ui && e.target.tagName === 'VIDEO' && (ui.bPlay.textContent = '▶'), true);
    document.addEventListener('timeupdate', e => ui && e.target.tagName === 'VIDEO' && syncBar(), true);
    document.addEventListener('mousemove', () => ui && toggleUI(1000), { passive: true });

    // 4. Construcción de la interfaz
    const init = () => {
        const path = location.pathname;
        if (!path.includes('/watch/')) return destruir();
        if (path !== url) { url = path; if (ui) startAutoPlay(); }
        if (ui || !document.body) return;

        const vid = document.querySelector('video');
        vid?.removeAttribute('controls');

        const panel = bindHover(el('div', { className: 'nx-ui nx-panel' }));
        const bPlay = btn(vid?.paused ? '▶' : '❚❚', 'nx-btn-main', (a, b) => {
            clearInterval(autoTimer);
            a.isPaused() ? (a.play(), b.textContent = '❚❚') : (a.pause(), b.textContent = '▶');
        });
        panel.append(btn('-10s', 'sm', salto(-10)), btn('-30s', '', salto(-30)), bPlay, btn('+30s', '', salto(30)), btn('+10s', 'sm', salto(10)));

        const bNext = bindHover(btn(`${svg('<polyline points="9 18 15 12 9 6"/>')}<span class="nx-tip">Siguiente episodio</span>`, 'nx-ui nx-next', a => {
            a.seek(a.getDuration() - 15000);
            setTimeout(() => a.playNextEpisode().catch(() => document.querySelector('[data-uia*="next-episode"]')?.click()), 1000);
        }, 'Siguiente episodio'));

        const bHome = bindHover(btn(`${svg('<polyline points="15 18 9 12 15 6"/>')}<span class="nx-tip">Volver al inicio</span>`, 'nx-ui nx-home', () => {
            document.fullscreenElement && document.exitFullscreen().catch(() => {});
            location.href = 'https://netflix.com';
        }, 'Volver al inicio', false));

        const bar = bindHover(el('div', {
            className: 'nx-ui nx-bar',
            innerHTML: `<span>0:00</span><div class="nx-track"><div class="nx-fill"></div></div><span>0:00</span><button class="nx-fs" aria-label="Pantalla completa">${svg('<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>', 18)}</button>`
        }));
        const [tCur, track, fill, tDur, bFs] = [bar.children[0], bar.children[1], bar.children[1].firstChild, bar.children[2], bar.children[3]];

        track.onclick = e => {
            e.stopPropagation(); toggleUI(2000);
            const a = getApi(), r = track.getBoundingClientRect();
            if (a) a.seek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * a.getDuration());
        };
        bFs.onclick = e => { e.stopPropagation(); toggleUI(2000); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); };

        document.body.append(panel, bNext, bHome, bar);
        ui = { nodes: [panel, bNext, bHome, bar], bPlay, bar, fill, tCur, tDur };
        startAutoPlay();
    };

    // 5. Observador con debounce por fotograma
    new MutationObserver(() => {
        if (!obsTick) { obsTick = true; requestAnimationFrame(() => { obsTick = false; init(); }); }
    }).observe(document.documentElement, { childList: true, subtree: true });

    init();
})();

_________________________________________________________________________________________
// Variante 1.5 Botones funcionales y selector de idioma-subtitulos

(() => {
    const ocultos = '#onetrust-consent-sdk,.onetrust-pc-container,#optanon-popup-bg,div[role="dialog"].default-ltr-yhcdbf-cache-1bezb6l.e1ih54e40,[component="div"].nf-modal,.PlayerControlsNeoBackdrop,.watch-video--controls-container,[data-uia="controls-container"]';
    const svg = (d, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const el = (t, p = {}) => Object.assign(document.createElement(t), p);

    // 1. Estilos CSS (inyección única)
    if (!document.getElementById('nx-opt-css')) {
        document.documentElement.append(el('style', { id: 'nx-opt-css', textContent: `
            ${ocultos},video::-webkit-media-controls{display:none!important;opacity:0!important;pointer-events:none!important;z-index:-9999!important}
            video{pointer-events:auto!important;cursor:default!important}
            .nx-ui{opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s;pointer-events:auto;z-index:2147483647}
            .nx-ui.show{opacity:1;visibility:visible}
            .nx-panel,.nx-bar{position:fixed;left:50%;transform:translateX(-50%);display:flex;align-items:center}
            .nx-panel{bottom:70px;gap:18px}
            .nx-btn{background:rgba(0,0,0,.2)!important;border:1px solid rgba(255,255,255,.2)!important;color:#fff!important;border-radius:50%!important;width:55px!important;height:55px!important;font:700 13px sans-serif!important;cursor:pointer!important;display:flex!important;align-items:center!important;justify-content:center!important;box-shadow:0 4px 15px rgba(0,0,0,.4);transition:.2s;padding:0!important}
            .nx-btn-main{width:65px!important;height:65px!important;font-size:16px!important;background:rgba(0,0,0,.25)!important}
            .nx-btn-sm{width:41px!important;height:41px!important;font-size:11px!important}
            .nx-btn:hover{background:rgba(255,255,255,.15)!important;border-color:rgba(255,255,255,.4)!important;transform:scale(1.06)}
            .nx-btn:active{transform:scale(.94)}
            .nx-next{position:fixed!important;right:24px!important;top:50%!important;transform:translateY(-50%)!important}
            .nx-next:hover{transform:translateY(-50%) scale(1.06)!important}
            .nx-next:active{transform:translateY(-50%) scale(.94)!important}
            .nx-home{position:fixed!important;left:24px!important;top:24px!important}
            .nx-tip,.nx-bar,.nx-menu{font:500 13px Netflix Sans,Helvetica Neue,Segoe UI,sans-serif;color:#fff}
            .nx-tip{position:absolute;top:50%;background:rgba(0,0,0,.75);border:1px solid rgba(255,255,255,.2);padding:6px 12px;border-radius:6px;white-space:nowrap;pointer-events:none;opacity:0;transition:.2s;box-shadow:0 4px 15px rgba(0,0,0,.4)}
            .nx-next .nx-tip{right:68px;transform:translateY(-50%) translateX(6px)}
            .nx-home .nx-tip{left:68px;transform:translateY(-50%) translateX(-6px)}
            .nx-btn:hover .nx-tip{opacity:1;transform:translateY(-50%) translateX(0)}
            .nx-bar{bottom:36px;width:82%;max-width:1100px;gap:14px;font-weight:600;text-shadow:0 1px 4px rgba(0,0,0,.8);user-select:none}
            .nx-track{flex:1;height:6px;background:rgba(255,255,255,.25);border-radius:99px;cursor:pointer;transition:height .15s}
            .nx-track:hover{height:10px}
            .nx-fill{height:100%;width:0%;background:#e50914;border-radius:99px;pointer-events:none;position:relative}
            .nx-fill::after{content:'';position:absolute;right:-6px;top:50%;transform:translateY(-50%);width:14px;height:14px;border-radius:50%;background:#e50914;opacity:0;transition:opacity .15s}
            .nx-track:hover .nx-fill::after{opacity:1}
            .nx-ico{background:none;border:none;color:#fff;cursor:pointer;padding:4px;display:flex;opacity:.85;transition:.15s}
            .nx-ico:hover{opacity:1;transform:scale(1.12)}
            .nx-menu{position:fixed;bottom:78px;right:9%;background:rgba(15,15,15,.96);border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:14px;display:none;gap:18px;z-index:2147483647;box-shadow:0 8px 30px rgba(0,0,0,.75)}
            .nx-menu.open{display:flex}
            .nx-col{min-width:155px;max-height:230px;overflow-y:auto;display:flex;flex-direction:column;gap:4px}
            .nx-col::-webkit-scrollbar{width:5px}
            .nx-col::-webkit-scrollbar-thumb{background:rgba(255,255,255,.25);border-radius:99px}
            .nx-col h4{margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.5px;color:rgba(255,255,255,.55);padding:0 8px}
            .nx-opt{background:none;border:none;color:#ddd;text-align:left;padding:6px 10px;border-radius:6px;cursor:pointer;font:inherit;white-space:nowrap}
            .nx-opt:hover{background:rgba(255,255,255,.12);color:#fff}
            .nx-opt.act{color:#e50914;font-weight:700}
        `}));
    }

    // 2. Estado y helpers principales
    let hideTimer = null, autoTimer = null, bootTimer = null, hover = false, url = '', ui = null;

    const getApi = () => {
        try {
            const vp = window.netflix?.appContext?.state?.playerApp?.getAPI()?.videoPlayer;
            return vp?.getVideoPlayerBySessionId(vp.getAllPlayerSessionIds()[0]) || null;
        } catch { return null; }
    };

    const fmt = ms => {
        const s = Math.max(0, ms / 1000 | 0), h = s / 3600 | 0, m = (s % 3600) / 60 | 0;
        return (h ? `${h}:` : '') + `${String(m).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
    };

    const setVis = show => {
        if (!ui) return;
        ui.vis.forEach(n => n.classList.toggle('show', show));
        show ? syncBar() : ui.menu.classList.remove('open');
    };

    const toggleUI = (ms = 1000) => {
        if (!ui) return;
        setVis(true);
        clearTimeout(hideTimer);
        if (!hover && !ui.menu.classList.contains('open')) hideTimer = setTimeout(() => !hover && setVis(false), ms);
    };

    const bindHover = node => Object.assign(node, {
        onmouseenter: () => { hover = true; clearTimeout(hideTimer); setVis(true); },
        onmouseleave: () => { hover = false; toggleUI(1000); }
    });

    const btn = (html, cls, fn, lbl = '', reqApi = true) => {
        const b = el('button', { className: `nx-btn ${cls}`, innerHTML: html });
        if (lbl) b.ariaLabel = lbl;
        b.onclick = e => { e.stopPropagation(); toggleUI(2000); const a = getApi(); if (!reqApi || a) fn(a, b); };
        return b;
    };

    const salto = seg => a => a.seek(Math.max(0, a.getCurrentTime() + seg * 1000));
    // Renderiza listas de Audio y Subtítulos en lote
    const renderMenu = () => {
        const a = getApi();
        if (!a || !ui) return;
        const armarCol = (titulo, lista, activaId, aplicar) => {
            const col = el('div', { className: 'nx-col', innerHTML: `<h4>${titulo}</h4>` });
            col.append(...(lista || []).map(tr => el('button', {
                className: `nx-opt ${tr.trackId === activaId ? 'act' : ''}`,
                textContent: tr.displayName,
                onclick: e => { e.stopPropagation(); aplicar(tr); renderMenu(); }
            })));
            return col;
        };
        ui.menu.replaceChildren(
            armarCol('Audio', a.getAudioTrackList(), a.getAudioTrack()?.trackId, tr => a.setAudioTrack(tr)),
            armarCol('Subtítulos', a.getTimedTextTrackList(), a.getTimedTextTrack()?.trackId, tr => {
                a.setTimedTextTrack(tr);
                a.setTimedTextVisibility(tr.displayName !== 'Desactivados');
            })
        );
    };

    const syncBar = () => {
        const a = ui?.bar.classList.contains('show') ? getApi() : null, dur = a?.getDuration();
        if (dur > 0) {
            const cur = a.getCurrentTime();
            ui.fill.style.width = `${(cur / dur) * 100}%`;
            ui.tCur.textContent = fmt(cur);
            ui.tDur.textContent = fmt(dur);
        }
    };

    // Despausa en los primeros 10s con respaldo anti-bloqueo
    const startAutoPlay = () => {
        clearInterval(autoTimer);
        const end = Date.now() + 10000;
        autoTimer = setInterval(() => {
            if (!ui || Date.now() > end) return clearInterval(autoTimer);
            const a = getApi(), v = document.querySelector('video');
            a?.isPaused() && a.play();
            if (v?.paused) v.play().catch(() => { v.muted = true; v.play().then(() => setTimeout(() => v.muted = false, 300)).catch(() => {}); });
            if (v && !v.paused) ui.bPlay.textContent = '❚❚';
        }, 400);
    };

    const destruir = () => {
        if (!ui) return;
        ui.all.forEach(n => n.remove());
        clearTimeout(hideTimer);
        clearInterval(autoTimer);
        ui = null; url = ''; hover = false;
    };

    // 3. Delegación global de eventos
    document.addEventListener('play', e => ui && e.target.tagName === 'VIDEO' && (ui.bPlay.textContent = '❚❚'), true);
    document.addEventListener('pause', e => ui && e.target.tagName === 'VIDEO' && (ui.bPlay.textContent = '▶'), true);
    document.addEventListener('timeupdate', e => ui && e.target.tagName === 'VIDEO' && syncBar(), true);
    document.addEventListener('mousemove', () => ui && toggleUI(1000), { passive: true });
    document.addEventListener('click', () => ui?.menu.classList.contains('open') && ui.menu.classList.remove('open'));

    // 4. Construcción de la interfaz
    const init = () => {
        const path = location.pathname;
        if (!path.includes('/watch/')) return destruir();
        if (path !== url) { url = path; if (ui) startAutoPlay(); }
        if (ui || !document.body) return;

        const vid = document.querySelector('video');
        vid?.removeAttribute('controls');

        const panel = bindHover(el('div', { className: 'nx-ui nx-panel' }));
        const bPlay = btn(vid?.paused ? '▶' : '❚❚', 'nx-btn-main', (a, b) => {
            clearInterval(autoTimer);
            a.isPaused() ? (a.play(), b.textContent = '❚❚') : (a.pause(), b.textContent = '▶');
        });
        panel.append(btn('-10s', 'sm', salto(-10)), btn('-30s', '', salto(-30)), bPlay, btn('+30s', '', salto(30)), btn('+10s', 'sm', salto(10)));

        const bNext = bindHover(btn(`${svg('<polyline points="9 18 15 12 9 6"/>')}<span class="nx-tip">Siguiente episodio</span>`, 'nx-ui nx-next', a => {
            a.seek(a.getDuration() - 15000);
            setTimeout(() => a.playNextEpisode().catch(() => document.querySelector('[data-uia*="next-episode"]')?.click()), 1000);
        }, 'Siguiente episodio'));

        const bHome = bindHover(btn(`${svg('<polyline points="15 18 9 12 15 6"/>')}<span class="nx-tip">Volver al inicio</span>`, 'nx-ui nx-home', () => {
            document.fullscreenElement?.exitFullscreen?.().catch(() => {});
            location.href = 'https://netflix.com';
        }, 'Volver al inicio', false));

        const menu = bindHover(el('div', { className: 'nx-menu', onclick: e => e.stopPropagation() }));
        const bar = bindHover(el('div', {
            className: 'nx-ui nx-bar',
            innerHTML: `<span>0:00</span><div class="nx-track"><div class="nx-fill"></div></div><span>0:00</span><button class="nx-ico" aria-label="Audio y subtítulos">${svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', 18)}</button><button class="nx-ico" aria-label="Pantalla completa">${svg('<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>', 18)}</button>`
        }));
        const [tCur, track, tDur, bSub, bFs] = bar.children;

        track.onclick = e => {
            e.stopPropagation(); toggleUI(2000);
            const a = getApi(), r = track.getBoundingClientRect();
            if (a) a.seek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * a.getDuration());
        };
        bSub.onclick = e => {
            e.stopPropagation();
            const abrir = !menu.classList.contains('open');
            if (abrir) renderMenu();
            menu.classList.toggle('open', abrir);
            toggleUI(2000);
        };
        bFs.onclick = e => { e.stopPropagation(); toggleUI(2000); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); };

        document.body.append(panel, bNext, bHome, menu, bar);
        ui = { vis: [panel, bNext, bHome, bar], all: [panel, bNext, bHome, menu, bar], bPlay, bar, fill: track.firstChild, tCur, tDur, menu };
        startAutoPlay();
    };

    // 5. Detector ligero de rutas (cero escaneo de DOM e intervalos ociosos)
    const checkRoute = () => {
        init();
        if (location.pathname.includes('/watch/') && !ui) {
            if (!bootTimer) bootTimer = setInterval(() => { init(); if (ui || !location.pathname.includes('/watch/')) { clearInterval(bootTimer); bootTimer = null; } }, 500);
        } else if (bootTimer) { clearInterval(bootTimer); bootTimer = null; }
    };

    ['pushState', 'replaceState'].forEach(fn => {
        const orig = history[fn];
        history[fn] = function () { const r = orig.apply(this, arguments); checkRoute(); return r; };
    });
    window.addEventListener('popstate', checkRoute);
    checkRoute();
})();

