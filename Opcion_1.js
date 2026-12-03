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
    // 1. Selectores de elementos nativos de Netflix y cookies que se ocultarán por CSS
    const ocultos = '#onetrust-consent-sdk,.onetrust-pc-container,#optanon-popup-bg,div[role="dialog"].default-ltr-yhcdbf-cache-1bezb6l.e1ih54e40,[component="div"].nf-modal,.PlayerControlsNeoBackdrop,.watch-video--controls-container,[data-uia="controls-container"]';

    // Helpers rápidos para crear íconos SVG y elementos HTML con propiedades
    const svg = (d, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const el = (t, p = {}) => Object.assign(document.createElement(t), p);

    // 2. Inyección de estilos CSS (oculta controles originales y define nuestra interfaz flotante)
    document.documentElement.append(el('style', { textContent: `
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

    // Variables de estado: temporizador de ocultado, cursor sobre controles, ruta actual y límite de auto-play
    let timer, hover = false, url = '', autoPlayEnd = 0;

    // 3. Acceso seguro a la sesión activa de la API interna del reproductor de Netflix
    const getApi = () => {
        try {
            const vp = netflix.appContext.state.playerApp.getAPI().videoPlayer;
            return vp.getVideoPlayerBySessionId(vp.getAllPlayerSessionIds()[0]);
        } catch { return null; }
    };

    // Convierte milisegundos a formato legible (M:SS o H:MM:SS)
    const fmt = ms => {
        const s = Math.max(0, ms / 1000 | 0), h = s / 3600 | 0, m = (s % 3600) / 60 | 0;
        return (h ? `${h}:` : '') + `${String(m).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
    };

    // 4. Control sincronizado de visibilidad (1s al mover ratón, 2s al hacer clic, fijo en hover)
    const toggleUI = (ms = 1000) => {
        if (!location.pathname.includes('/watch/')) return;
        const els = document.querySelectorAll('.nx-ui');
        els.forEach(e => e.classList.add('show'));
        clearTimeout(timer);
        if (!hover) timer = setTimeout(() => !hover && els.forEach(e => e.classList.remove('show')), ms);
    };

    // Pausa el ocultado automático mientras el puntero esté encima de un control
    const bindHover = node => Object.assign(node, {
        onmouseenter: () => { hover = true; clearTimeout(timer); toggleUI(); },
        onmouseleave: () => { hover = false; toggleUI(1000); }
    });

    // Constructor genérico de botones con protección contra clics propagados y extensión de 2s
    const btn = (html, cls, fn, lbl = '', reqApi = true) => {
        const b = el('button', { className: `nx-btn ${cls}`, innerHTML: html });
        if (lbl) b.ariaLabel = lbl;
        b.onclick = e => { e.stopPropagation(); toggleUI(2000); const a = getApi(); if (!reqApi || a) fn(a, b); };
        return b;
    };

    // Calcula el salto relativo en milisegundos sin bajar de 0
    const salto = seg => a => a.seek(Math.max(0, a.getCurrentTime() + seg * 1000));

    // 5. Inicialización y limpieza según la ruta de navegación (/watch/ vs catálogo)
    const init = () => {
        // Si salimos del reproductor, limpia toda la interfaz personalizada
        if (!location.pathname.includes('/watch/')) {
            document.querySelectorAll('.nx-ui').forEach(e => e.remove());
            return (url = '', hover = false);
        }

        // Si entramos a un episodio nuevo, activa la ventana de 10s para despausar automáticamente
        if (location.pathname !== url) { url = location.pathname; autoPlayEnd = Date.now() + 10000; }

        // Asegura que la barra nativa del navegador permanezca desactivada
        const vid = document.querySelector('video');
        vid?.removeAttribute('controls');

        // Construye los controles una sola vez por sesión de reproducción
        if (!document.querySelector('.nx-panel') && document.body) {
            // Panel central inferior: -10s, -30s, Play/Pausa, +30s, +10s
            const panel = bindHover(el('div', { className: 'nx-ui nx-panel' }));
            const bPlay = btn(vid?.paused ? '▶' : '❚❚', 'nx-btn-main', (a, b) => {
                autoPlayEnd = 0; // Cancela auto-play si el usuario pausa manualmente
                a.isPaused() ? (a.play(), b.textContent = '❚❚') : (a.pause(), b.textContent = '▶');
            });

            // Sincroniza el ícono Play/Pausa con el estado real del elemento <video>
            if (vid) { vid.onplay = () => bPlay.textContent = '❚❚'; vid.onpause = () => bPlay.textContent = '▶'; }

            panel.append(btn('-10s', 'nx-btn-sm', salto(-10)), btn('-30s', '', salto(-30)), bPlay, btn('+30s', '', salto(30)), btn('+10s', 'nx-btn-sm', salto(10)));

            // Botón lateral derecho: adelanta a los últimos 15s y dispara la transición al siguiente capítulo
            const bNext = bindHover(btn(`${svg('<polyline points="9 18 15 12 9 6"/>')}<span class="nx-tip">Siguiente episodio</span>`, 'nx-ui nx-next', a => {
                a.seek(a.getDuration() - 15000);
                setTimeout(() => a.playNextEpisode().catch(() => document.querySelector('[data-uia*="next-episode"]')?.click()), 1000);
            }, 'Siguiente episodio'));

            // Botón superior izquierdo: sale de pantalla completa (si aplica) y regresa al inicio
            const bHome = bindHover(btn(`${svg('<polyline points="15 18 9 12 15 6"/>')}<span class="nx-tip">Volver al inicio</span>`, 'nx-ui nx-home', () => {
                document.fullscreenElement && document.exitFullscreen().catch(() => {});
                location.href = 'https://netflix.com';
            }, 'Volver al inicio', false));

            // Barra de tiempo interactiva y botón de pantalla completa
            const bar = bindHover(el('div', {
                className: 'nx-ui nx-bar',
                innerHTML: `<span>0:00</span><div class="nx-track"><div class="nx-fill"></div></div><span>0:00</span><button class="nx-fs" aria-label="Pantalla completa">${svg('<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>', 18)}</button>`
            }));

            const [tCur, track, fill, tDur, bFs] = [bar.children[0], bar.children[1], bar.children[1].firstChild, bar.children[2], bar.children[3]];

            // Permite saltar a cualquier punto al hacer clic sobre la barra roja
            track.onclick = e => {
                e.stopPropagation(); toggleUI(2000);
                const a = getApi(), r = track.getBoundingClientRect();
                if (a) a.seek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * a.getDuration());
            };

            // Alterna el modo pantalla completa
            bFs.onclick = e => { e.stopPropagation(); toggleUI(2000); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); };

            document.body.append(panel, bNext, bHome, bar);

            // 6. Bucle cada 250ms: gestiona el auto-despausado inicial y actualiza la barra de tiempo
            setInterval(() => {
                if (location.pathname !== url && location.pathname.includes('/watch/')) { url = location.pathname; autoPlayEnd = Date.now() + 10000; }
                const a = getApi(), v = document.querySelector('video');
                if (Date.now() < autoPlayEnd) {
                    a?.isPaused() && a.play();
                    v?.paused && v.play().catch(() => {});
                    if (v && !v.paused) bPlay.textContent = '❚❚';
                }
                if (!bar.classList.contains('show') || !a) return;
                const cur = a.getCurrentTime(), dur = a.getDuration();
                if (dur > 0) { fill.style.width = `${(cur / dur) * 100}%`; tCur.textContent = fmt(cur); tDur.textContent = fmt(dur); }
            }, 250);
        }
    };

    // Ejecución inicial, vigilancia de cambios en el DOM de Netflix y detección de movimiento del ratón
    init();
    new MutationObserver(init).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('mousemove', () => toggleUI(1000), { passive: true });
})();
