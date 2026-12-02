// lang.js — 오늘, 경주 전 페이지 공통 다국어 및 영문 레이아웃 보정 스크립트
(function () {
    // 1. 공통 스타일 주입 (구글 번역 상단 바 숨김 + 외국어 전환 시 모바일 텍스트 삐져나옴 방지)
    const style = document.createElement('style');
    style.textContent = `
        body { top: 0 !important; }
        .goog-te-banner-frame, .skiptranslate, #goog-gt-tt, .goog-te-balloon-frame { display: none !important; }
        .goog-text-highlight { background: none !important; box-shadow: none !important; }

        /* 영어·일본어·중국어 번역 활성화 시(html.translated-ltr) 글자 틀 맞춤 보정 */
        html.translated-ltr body,
        html.translated-ltr * {
            word-break: normal !important;
            overflow-wrap: anywhere !important;
        }
        /* 모바일에서 줄바꿈 강제 고정(whitespace-nowrap) 때문에 가로로 삐져나오는 현상 방지 */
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
            html.translated-ltr a,
            html.translated-ltr button,
            html.translated-ltr span,
            html.translated-ltr h1,
            html.translated-ltr h2,
            html.translated-ltr h3 {
                max-width: 100%;
            }
        }
    `;
    document.head.appendChild(style);

    // 2. 쿠키 동기화 (모든 경로 및 서브도메인 대응)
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

    // 3. 구글 번역 초기화 콜백
    window.googleTranslateElementInit = function () {
        new google.translate.TranslateElement({
            pageLanguage: 'ko',
            includedLanguages: 'ko,en,ja,zh-CN',
            layout: google.translate.TranslateElement.InlineLayout.SIMPLE,
            autoDisplay: false
        }, 'google_translate_element');
    };

    // 4. 언어 드롭다운 열기/닫기 및 언어 변경 함수 (전역 노출)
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

        if (langCode === 'ko') {
            setGoogTransCookie('ko');
            location.replace(location.pathname + location.search);
            return;
        }

        setGoogTransCookie(langCode);
        location.reload();
    };

    // 5. 페이지 로드 시 저장된 언어 복원 및 구글 번역 스크립트 로드
    window.addEventListener('DOMContentLoaded', () => {
        const savedLang = localStorage.getItem('tg_lang');
        const savedLabel = localStorage.getItem('tg_lang_label');

        if (!savedLang || savedLang === 'ko') {
            setGoogTransCookie('ko');
            return;
        }

        const lbl = document.getElementById('currentLangLabel');
        if (lbl && savedLabel) lbl.textContent = savedLabel;

        setGoogTransCookie(savedLang);

        if (!document.getElementById('google_translate_element')) {
            const div = document.createElement('div');
            div.id = 'google_translate_element';
            div.style.cssText = 'position:fixed; bottom:0; right:0; width:10px; height:10px; opacity:0.01; pointer-events:none; z-index:-1;';
            document.body.appendChild(div);
        }

        const s = document.createElement('script');
        s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        s.async = true;
        document.body.appendChild(s);
    });
})();
