/* =========================================================
   FlowAI — Interações
   Regras: movimento com propósito, foco visível, sem
   dependências externas. Tudo degrada sem JavaScript.
   ========================================================= */

const doc = document;
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionQuery.matches;

motionQuery.addEventListener?.('change', (event) => {
    reducedMotion = event.matches;
});

/* ---------------------------------------------------------
   Analytics — evento único para todos os CTAs
   Integre GA4/Plausible/Meta ouvindo `flowai:cta` ou
   preenchendo o hook abaixo.
   --------------------------------------------------------- */

const trackCta = (element) => {
    const detail = {
        id: element.dataset.cta || 'unknown',
        location: element.dataset.location || 'unknown',
        href: element.href || null,
    };

    doc.dispatchEvent(new CustomEvent('flowai:cta', { detail }));

    // Hook opcional: se o gtag existir na página, envia o evento.
    if (typeof window.gtag === 'function') {
        window.gtag('event', 'cta_click', {
            cta_id: detail.id,
            cta_location: detail.location,
            link_url: detail.href,
        });
    }
};

doc.addEventListener('click', (event) => {
    const target = event.target;
    const cta = target instanceof Element ? target.closest('[data-cta]') : null;
    if (cta) trackCta(cta);
});

/* ---------------------------------------------------------
   Header + CTA flutuante
   --------------------------------------------------------- */

const header = doc.querySelector('.site-header');
const floatingCta = doc.getElementById('floatingCta');
const finalCta = doc.querySelector('.cta-section');
const siteFooter = doc.querySelector('.footer');
let finalCtaVisible = false;
let footerVisible = false;
let scrollTicking = false;

const syncScrollUi = () => {
    const y = window.scrollY;

    header?.classList.toggle('is-scrolled', y > 8);

    if (floatingCta) {
        floatingCta.classList.toggle(
            'is-visible',
            y > 560 && !finalCtaVisible && !footerVisible,
        );
    }

    scrollTicking = false;
};

window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(syncScrollUi);
}, { passive: true });

// Sincroniza depois do load, quando o layout inicial já foi renderizado.
window.addEventListener('load', () => requestAnimationFrame(syncScrollUi), { once: true });

if ('IntersectionObserver' in window) {
    if (finalCta) {
        new IntersectionObserver(([entry]) => {
            finalCtaVisible = entry.isIntersecting;
            syncScrollUi();
        }, { threshold: 0.2 }).observe(finalCta);
    }

    if (siteFooter) {
        new IntersectionObserver(([entry]) => {
            footerVisible = entry.isIntersecting;
            syncScrollUi();
        }, { threshold: 0.05 }).observe(siteFooter);
    }
}

/* ---------------------------------------------------------
   Drawer mobile — inert, focus trap e retorno de foco
   --------------------------------------------------------- */

const drawer = doc.getElementById('mobile-drawer');
const drawerOverlay = doc.getElementById('drawer-overlay');
const menuToggle = doc.querySelector('.site-header .menu-toggle');
const drawerClose = drawer?.querySelector('[data-drawer-close]');
const desktopQuery = window.matchMedia('(min-width: 901px)');
const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
let lastFocused = null;

const drawerIsOpen = () => drawer?.classList.contains('is-open') ?? false;

const getDrawerFocusables = () => {
    if (!drawer) return [];
    return Array.from(drawer.querySelectorAll(focusableSelector))
        .filter((el) => el.offsetParent !== null || el === doc.activeElement);
};

const openDrawer = () => {
    if (!drawer || !menuToggle || drawerIsOpen()) return;

    lastFocused = doc.activeElement;

    drawer.classList.add('is-open');
    drawerOverlay?.classList.add('is-open');
    drawer.removeAttribute('inert');
    drawer.setAttribute('aria-hidden', 'false');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Fechar menu');
    doc.body.classList.add('nav-open');

    requestAnimationFrame(() => {
        getDrawerFocusables()[0]?.focus();
    });
};

const closeDrawer = ({ restoreFocus = true } = {}) => {
    if (!drawer || !drawerIsOpen()) return;

    drawer.classList.remove('is-open');
    drawerOverlay?.classList.remove('is-open');
    drawer.setAttribute('inert', '');
    drawer.setAttribute('aria-hidden', 'true');
    menuToggle?.setAttribute('aria-expanded', 'false');
    menuToggle?.setAttribute('aria-label', 'Abrir menu');
    doc.body.classList.remove('nav-open');

    if (restoreFocus && lastFocused instanceof HTMLElement) {
        lastFocused.focus();
    }

    lastFocused = null;
};

if (drawer && menuToggle) {
    menuToggle.addEventListener('click', () => {
        drawerIsOpen() ? closeDrawer() : openDrawer();
    });

    drawerClose?.addEventListener('click', () => closeDrawer());
    drawerOverlay?.addEventListener('click', () => closeDrawer());

    drawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => closeDrawer({ restoreFocus: false }));
    });

    doc.addEventListener('keydown', (event) => {
        if (!drawerIsOpen()) return;

        if (event.key === 'Escape') {
            closeDrawer();
            return;
        }

        if (event.key !== 'Tab') return;

        const focusables = getDrawerFocusables();
        if (!focusables.length) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && doc.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && doc.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    desktopQuery.addEventListener?.('change', (event) => {
        if (event.matches) closeDrawer({ restoreFocus: false });
    });
}

/* ---------------------------------------------------------
   FAQ — altura animada, aria-expanded e inert
   --------------------------------------------------------- */

const faqItems = Array.from(doc.querySelectorAll('.faq-item'));

const openFaqItem = (item) => {
    const trigger = item.querySelector('.faq-trigger');
    const panel = item.querySelector('.faq-panel');
    if (!trigger || !panel) return;

    item.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    panel.removeAttribute('inert');
    panel.setAttribute('aria-hidden', 'false');
    panel.style.height = `${panel.scrollHeight}px`;

    const settle = (event) => {
        if (event && event.propertyName !== 'height') return;
        panel.removeEventListener('transitionend', settle);
        if (item.classList.contains('is-open')) panel.style.height = 'auto';
    };

    panel.addEventListener('transitionend', settle);
    window.setTimeout(() => settle(), 420);
};

const closeFaqItem = (item) => {
    const trigger = item.querySelector('.faq-trigger');
    const panel = item.querySelector('.faq-panel');
    if (!trigger || !panel) return;

    panel.style.height = `${panel.getBoundingClientRect().height}px`;
    void panel.offsetHeight;

    item.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('inert', '');
    panel.style.height = '0px';
};

faqItems.forEach((item) => {
    const trigger = item.querySelector('.faq-trigger');
    if (!trigger) return;

    trigger.addEventListener('click', () => {
        item.classList.contains('is-open') ? closeFaqItem(item) : openFaqItem(item);
    });
});

/* ---------------------------------------------------------
   Reveals — discretos, uma vez, respeitando movimento
   --------------------------------------------------------- */

const revealElements = Array.from(doc.querySelectorAll('.reveal'));

if (revealElements.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
        revealElements.forEach((element) => element.classList.add('is-visible'));
    } else {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                revealObserver.unobserve(entry.target);
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -8% 0px',
        });

        revealElements.forEach((element) => revealObserver.observe(element));
    }
}

const processGrid = doc.querySelector('.process-grid');
if (processGrid) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
        processGrid.classList.add('is-line-visible');
    } else {
        const lineObserver = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            processGrid.classList.add('is-line-visible');
            lineObserver.unobserve(processGrid);
        }, { threshold: 0.2 });
        lineObserver.observe(processGrid);
    }
}

/* ---------------------------------------------------------
   Navegação — indicador de seção ativa
   --------------------------------------------------------- */

const navLinks = Array.from(doc.querySelectorAll('.nav a[href^="#"]'));
const trackedSections = navLinks
    .map((link) => {
        const id = link.getAttribute('href');
        const section = id ? doc.querySelector(id) : null;
        return section ? { link, section } : null;
    })
    .filter(Boolean);

if (trackedSections.length && 'IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            navLinks.forEach((link) => link.classList.remove('is-active'));
            const match = trackedSections.find((item) => item.section === entry.target);
            match?.link.classList.add('is-active');
        });
    }, { rootMargin: '-35% 0px -55% 0px' });

    trackedSections.forEach(({ section }) => navObserver.observe(section));
}

/* ---------------------------------------------------------
   Navegação por âncoras — foco no destino
   --------------------------------------------------------- */

doc.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', () => {
        const hash = anchor.getAttribute('href');
        if (!hash || hash === '#') return;

        let target;
        try {
            target = doc.querySelector(hash);
        } catch {
            return;
        }

        if (!target) return;

        if (target instanceof HTMLElement) {
            target.setAttribute('tabindex', '-1');
            target.focus({ preventScroll: true });
        }
    });
});

/* ---------------------------------------------------------
   Experiência 3D — cena do hero, tilt e brilho contextual
   Ativa apenas em ponteiros finos e sem redução de movimento.
   --------------------------------------------------------- */

const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
const wideQuery = window.matchMedia('(min-width: 1280px)');
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/* Cartões com tilt: o ângulo segue o ponteiro e volta ao repouso. */
const tiltCards = Array.from(doc.querySelectorAll('[data-tilt]'));

const resetTilt = (card) => {
    card.classList.remove('is-tilting');
    card.style.removeProperty('--rx');
    card.style.removeProperty('--ry');
    card.style.removeProperty('--mx');
    card.style.removeProperty('--my');
};

tiltCards.forEach((card) => {
    const strength = Number.parseFloat(card.dataset.tilt) || 4;
    let rect = null;

    const canTilt = () => finePointerQuery.matches && !reducedMotion;

    const updateTilt = (event) => {
        if (!rect) return;

        const px = clamp((event.clientX - rect.left) / rect.width, 0, 1);
        const py = clamp((event.clientY - rect.top) / rect.height, 0, 1);
        const rx = (py - 0.5) * 2 * strength;
        const ry = (0.5 - px) * 2 * strength;

        card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    };

    card.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'touch' || !canTilt()) return;
        rect = card.getBoundingClientRect();
        card.classList.add('is-tilting');
        updateTilt(event);
    });

    card.addEventListener('pointermove', (event) => {
        if (!card.classList.contains('is-tilting')) return;
        updateTilt(event);
    });

    card.addEventListener('pointerleave', () => resetTilt(card));
    card.addEventListener('pointercancel', () => resetTilt(card));
});

motionQuery.addEventListener?.('change', () => {
    if (reducedMotion) tiltCards.forEach(resetTilt);
});

finePointerQuery.addEventListener?.('change', (event) => {
    if (!event.matches) tiltCards.forEach(resetTilt);
});

/* Brilho contextual no CTA final */
const spotlightCards = Array.from(doc.querySelectorAll('[data-spotlight]'));

spotlightCards.forEach((card) => {
    let rect = null;

    const updateSpotlight = (event) => {
        if (!rect) return;

        const px = clamp((event.clientX - rect.left) / rect.width, 0, 1);
        const py = clamp((event.clientY - rect.top) / rect.height, 0, 1);

        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    };

    card.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'touch' || !finePointerQuery.matches || reducedMotion) return;
        rect = card.getBoundingClientRect();
        updateSpotlight(event);
    });

    card.addEventListener('pointermove', (event) => {
        if (!rect) return;
        updateSpotlight(event);
    });

    const clearSpotlight = () => {
        rect = null;
        card.style.removeProperty('--mx');
        card.style.removeProperty('--my');
    };

    card.addEventListener('pointerleave', clearSpotlight);
    card.addEventListener('pointercancel', clearSpotlight);
});

/* Cena do hero: parallax em 3D que acompanha o ponteiro */
const hero = doc.querySelector('.hero');
const scene = doc.querySelector('[data-scene]');

if (hero && scene) {
    const MAX_RX = 4.5;
    const MAX_RY = 6.5;
    const EASE = 0.085;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let sceneRaf = 0;
    let heroInView = true;

    const sceneLive = () => finePointerQuery.matches && wideQuery.matches && !reducedMotion;
    const sceneEnabled = () => sceneLive() && heroInView;

    const applyScene = () => {
        scene.style.setProperty('--scene-rx', `${(-currentY * MAX_RX).toFixed(3)}deg`);
        scene.style.setProperty('--scene-ry', `${(currentX * MAX_RY).toFixed(3)}deg`);
        scene.style.setProperty('--gx', `${(58 + currentX * 34).toFixed(1)}%`);
        scene.style.setProperty('--gy', `${(30 + currentY * 26).toFixed(1)}%`);
    };

    const runScene = () => {
        sceneRaf = 0;
        currentX += (targetX - currentX) * EASE;
        currentY += (targetY - currentY) * EASE;

        const settled = Math.abs(targetX - currentX) < 0.001 && Math.abs(targetY - currentY) < 0.001;

        if (settled) {
            currentX = targetX;
            currentY = targetY;
        }

        applyScene();

        if (!settled) sceneRaf = requestAnimationFrame(runScene);
    };

    const kickScene = () => {
        if (!sceneRaf) sceneRaf = requestAnimationFrame(runScene);
    };

    const syncSceneLive = () => {
        const live = sceneLive();
        hero.classList.toggle('is-scene-live', live);

        if (live) {
            kickScene();
            return;
        }

        targetX = 0;
        targetY = 0;
        currentX = 0;
        currentY = 0;
        cancelAnimationFrame(sceneRaf);
        sceneRaf = 0;

        ['--scene-rx', '--scene-ry', '--gx', '--gy'].forEach((prop) => scene.style.removeProperty(prop));
    };

    hero.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse' || !sceneEnabled()) return;

        const rect = hero.getBoundingClientRect();
        targetX = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
        targetY = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
        kickScene();
    });

    hero.addEventListener('pointerleave', () => {
        targetX = 0;
        targetY = 0;
        if (sceneLive()) kickScene();
    });

    if ('IntersectionObserver' in window) {
        const heroObserver = new IntersectionObserver(([entry]) => {
            heroInView = entry.isIntersecting;
            hero.classList.toggle('is-scene-paused', !heroInView);

            if (!heroInView) {
                targetX = 0;
                targetY = 0;
                kickScene();
            }
        }, { threshold: 0.05 });

        heroObserver.observe(hero);
    }

    [finePointerQuery, wideQuery].forEach((query) => query.addEventListener?.('change', syncSceneLive));
    motionQuery.addEventListener?.('change', syncSceneLive);
    syncSceneLive();
}

/* ---------------------------------------------------------
   Ano do rodapé
   --------------------------------------------------------- */

const year = doc.querySelector('[data-year]');
if (year) year.textContent = String(new Date().getFullYear());
