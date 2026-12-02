// lang.js — 모바일 & PC 완벽 호환 다국어 번역 스크립트
(function () {
    // 1. 공통 스타일 주입
    const style = document.createElement('style');
    style.textContent = `
        body { top: 0 !important; position: static !important; }
        .goog-te-banner-frame, iframe.goog-te-banner-frame, .skiptranslate > iframe, #goog-gt-tt, .goog-te-balloon-frame {
            display: none !important;
            visibility: hidden !important;
        }
        .goog-text-highlight { background: none !important; box-shadow: none !important; }

        /* 구글 번역 위젯: 모바일 절전 차단 회피용 (면적은 유지하되 시각적으로만 숨김) */
        #google_translate_element {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 160px !important;
            height: 40px !important;
            opacity: 0 !important;
            pointer-events: none !important;
            z-index: -9999 !important;
            overflow: hidden !important;
        }

        /* 외국어 모드 시 모바일 글자 틀 맞춤 보정 */
        html.translated-ltr body,
        html.translated-ltr * {
            word-break: normal !important;
            overflow-wrap: anywhere !important;
        }

        @media (max-width: 768px) {
            html.translated-ltr .grid-cols-4 a,
            html.translated-ltr .grid-cols-4 button {
                white-space: normal !important;
                text-align: center !important;
                line-height: 1.15 !important;
                font-size: 10px !important;
                padding-left: 4px !important;
                padding-right: 4px !important;
            }
        }

        /* 우측 상단 언어 선택 버튼은 절대 줄바꿈/쪼개짐 없이 한 줄 유지 */
        #langMenuWrap,
        #langMenuWrap button,
        #langMenuWrap span {
            white-space: nowrap !important;
            word-break: keep-all !important;
            overflow-wrap: normal !important;
            flex-shrink: 0 !important;
        }

        /* 쿠폰북 우측 동그라미 할인 배지 깨짐 방지 */
        html.translated-ltr .rounded-full.bg-\\[\\#7b432a\\],
        html.translated-ltr .rounded-full.bg-\\[\\#8c4a32\\],
        html.translated-ltr .rounded-full[class*="bg-[#"] {
            font-size: 9px !important;
            line-height: 1.1 !important;
            word-break: keep-all !important;
            overflow-wrap: normal !important;
            padding: 2px !important;
            text-align: center !important;
        }
    `;
    document.head.appendChild(style);

    // 2. 쿠키 설정 (현재 경로 + 루트 + 서브도메인 전체 동기화)
    function setGoogTransCookie(langCode) {
        const host = location.hostname;
        const parts = host.split('.');
        const domains = ['', host, '.' + host];
        if (parts.length >= 2) {
            const rootDomain = parts.slice(-2).join('.');
            domains.push(rootDomain, '.' + rootDomain);
        }
        domains.forEach(d => {
            const domAttr = d ? `; domain=${d}` : '';
            if (!langCode || langCode === 'ko') {
                document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/${domAttr};`;
            } else {
                document.cookie = `googtrans=/ko/${langCode}; path=/${domAttr}; SameSite=Lax;`;
            }
        });
    }

    // 3. 구글 번역 콤보박스 강제 실행 (모바일 이벤트 호환)
    function triggerGoogleCombo(langCode, allowReloadFallback) {
        let attempts = 0;
        const timer = setInterval(() => {
            attempts++;
            const combo = document.querySelector('.goog-te-combo');
            if (combo) {
                combo.value = langCode;
                const evt = document.createEvent('HTMLEvents');
                evt.initEvent('change', true, true);
                combo.dispatchEvent(evt);
                combo.dispatchEvent(new Event('change', { bubbles: true }));
                clearInterval(timer);
            } else if (attempts >= 35) {
                clearInterval(timer);
                // 모바일 인앱 브라우저 등에서 콤보박스가 막힌 경우 쿠키 기반 1회 리로드
                if (allowReloadFallback && !sessionStorage.getItem('tg_reloaded_' + langCode)) {
                    sessionStorage.setItem('tg_reloaded_' + langCode, '1');
                    location.reload();
                }
            }
        }, 120);
    }

    // 4. 구글 번역 초기화 콜백
    window.googleTranslateElementInit = function () {
        new google.translate.TranslateElement({
            pageLanguage: 'ko',
            includedLanguages: 'ko,en,ja,zh-CN',
            autoDisplay: false
        }, 'google_translate_element');

        const savedLang = localStorage.getItem('tg_lang');
        if (savedLang && savedLang !== 'ko') {
            triggerGoogleCombo(savedLang, false);
        }
    };

    // 5. 드롭다운 열기/닫기 (모바일 터치 & 클릭 모두 지원)
    window.toggleLangMenu = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        const dropdown = document.getElementById('langDropdown');
        if (dropdown) dropdown.classList.toggle('hidden');
    };

    ['click', 'touchstart'].forEach(evtName => {
        document.addEventListener(evtName, (e) => {
            const wrap = document.getElementById('langMenuWrap');
            if (wrap && !wrap.contains(e.target)) {
                document.getElementById('langDropdown')?.classList.add('hidden');
            }
        }, { passive: true });
    });

    // 6. 언어 선택 실행
    window.changeSiteLanguage = (langCode, label) => {
        document.getElementById('langDropdown')?.classList.add('hidden');
        localStorage.setItem('tg_lang', langCode);
        localStorage.setItem('tg_lang_label', label);

        const lbl = document.getElementById('currentLangLabel');
        if (lbl && label) lbl.textContent = label;

        if (langCode === 'ko') {
            sessionStorage.clear();
            setGoogTransCookie('ko');
            location.replace(location.pathname + location.search);
            return;
        }

        sessionStorage.removeItem('tg_reloaded_' + langCode);
        setGoogTransCookie(langCode);

        if (document.querySelector('.goog-te-combo')) {
            triggerGoogleCombo(langCode, true);
        } else {
            loadTranslateEngine();
            triggerGoogleCombo(langCode, true);
        }
    };

    function loadTranslateEngine() {
        if (!document.getElementById('google_translate_element')) {
            const div = document.createElement('div');
            div.id = 'google_translate_element';
            document.body.appendChild(div);
        }
        if (!document.getElementById('gtranslate-script')) {
            const s = document.createElement('script');
            s.id = 'gtranslate-script';
            s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
            s.async = true;
            document.body.appendChild(s);
        }
    }

    // 7. 페이지 진입 시 항상 구글 번역 엔진 미리 준비 (모바일 즉시 반응용)
    function initLang() {
        const savedLang = localStorage.getItem('tg_lang');
        const savedLabel = localStorage.getItem('tg_lang_label');

        if (savedLang && savedLang !== 'ko') {
            const lbl = document.getElementById('currentLangLabel');
            if (lbl && savedLabel) lbl.textContent = savedLabel;
            setGoogTransCookie(savedLang);
        } else {
            setGoogTransCookie('ko');
        }

        // 모바일에서 버튼 누르기 전에 엔진을 미리 로드해 두어 지연 없이 즉시 번역
        loadTranslateEngine();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLang);
    } else {
        initLang();
    }
})();
