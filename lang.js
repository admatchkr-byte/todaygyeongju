// lang.js — 오늘, 경주 전 페이지 공통 다국어 번역 (즉시 트리거 + 쿠키 이중 보장)
(function () {
    // 1. 공통 스타일 주입 (구글 번역 상단 바 숨김 + 외국어 전환 시 모바일 텍스트 삐져나옴 방지)
    const style = document.createElement('style');
    style.textContent = `
        body { top: 0 !important; }
        .goog-te-banner-frame, .skiptranslate, #goog-gt-tt, .goog-te-balloon-frame { display: none !important; }
        .goog-text-highlight { background: none !important; box-shadow: none !important; }

        html.translated-ltr body,
        html.translated-ltr * {
            word-break: normal !important;
            overflow-wrap: anywhere !important;
        }
        @media (max-width: 768px) {
            html.translated-ltr header .whitespace-nowrap {
                white-space: normal !important;
                line-height: 1.2 !important;
            }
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
    `;
    document.head.appendChild(style);

    // 2. 쿠키 동기화 (현재 도메인 + 루트 도메인 모두 기록)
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
                document.cookie = `googtrans=/ko/${langCode}; path=/${domAttr};`;
            }
        });
    }

    // 3. 구글 번역 콤보박스(.goog-te-combo) 직접 실행
    function triggerGoogleCombo(langCode) {
        let attempts = 0;
        const timer = setInterval(() => {
            attempts++;
            const combo = document.querySelector('.goog-te-combo');
            if (combo) {
                combo.value = langCode;
                combo.dispatchEvent(new Event('change', { bubbles: true }));
                clearInterval(timer);
            } else if (attempts > 50) {
                clearInterval(timer);
            }
        }, 120);
    }

    // 4. 구글 번역 위젯 초기화 (반드시 기본 드롭다운 레이아웃이어야 .goog-te-combo 생성됨)
    window.googleTranslateElementInit = function () {
        new google.translate.TranslateElement({
            pageLanguage: 'ko',
            includedLanguages: 'ko,en,ja,zh-CN',
            autoDisplay: false
        }, 'google_translate_element');

        const savedLang = localStorage.getItem('tg_lang');
        if (savedLang && savedLang !== 'ko') {
            triggerGoogleCombo(savedLang);
        }
    };

    // 5. 드롭다운 열기/닫기 및 언어 선택
    window.toggleLangMenu = (e) => {
        if (e) e.stopPropagation();
        document.getElementById('langDropdown')?.classList.toggle('hidden');
    };

    document.addEventListener('click', (e) => {
        const wrap = document.getElementById('langMenuWrap');
        if (wrap && !wrap.contains(e.target)) {
            document.getElementById('langDropdown')?.classList.add('hidden');
        }
    });

    window.changeSiteLanguage = (langCode, label) => {
        document.getElementById('langDropdown')?.classList.add('hidden');
        localStorage.setItem('tg_lang', langCode);
        localStorage.setItem('tg_lang_label', label);

        const lbl = document.getElementById('currentLangLabel');
        if (lbl && label) lbl.textContent = label;

        if (langCode === 'ko') {
            setGoogTransCookie('ko');
            location.replace(location.pathname + location.search);
            return;
        }

        setGoogTransCookie(langCode);

        // 이미 구글 번역 엔진이 로드된 상태면 새로고침 없이 즉시 번역, 아니면 로드 후 실행
        if (document.querySelector('.goog-te-combo')) {
            triggerGoogleCombo(langCode);
        } else {
            loadTranslateEngine();
            triggerGoogleCombo(langCode);
        }
    };

    function loadTranslateEngine() {
        if (!document.getElementById('google_translate_element')) {
            const div = document.createElement('div');
            div.id = 'google_translate_element';
            div.style.cssText = 'position:fixed; bottom:0; right:0; width:10px; height:10px; opacity:0.01; pointer-events:none; z-index:-1;';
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

    // 6. 페이지 진입 시 자동 실행
    function initLang() {
        const savedLang = localStorage.getItem('tg_lang');
        const savedLabel = localStorage.getItem('tg_lang_label');

        if (!savedLang || savedLang === 'ko') {
            setGoogTransCookie('ko');
            return;
        }

        const lbl = document.getElementById('currentLangLabel');
        if (lbl && savedLabel) lbl.textContent = savedLabel;

        setGoogTransCookie(savedLang);
        loadTranslateEngine();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLang);
    } else {
        initLang();
    }
})();
