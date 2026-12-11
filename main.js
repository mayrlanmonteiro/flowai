// FlowAI Main Interactions

document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.header');
    const mobileBtn = document.querySelector('.mobile-menu-btn');
    const mobileDrawer = document.getElementById('mobileDrawer');
    const mobileOverlay = document.getElementById('mobileOverlay');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const focusableSelector = 'a[href], button:not([disabled])';
    let lastFocusedElement = null;

    // --- Header scroll ---
    const onScroll = () => {
        header?.classList.toggle('scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // --- Mobile Nav ---
    const closeDrawer = () => {
        if (!mobileDrawer?.classList.contains('open')) return;

        mobileDrawer.classList.remove('open');
        mobileOverlay?.classList.remove('active');
        mobileBtn?.setAttribute('aria-expanded', 'false');
        mobileBtn?.setAttribute('aria-label', 'Abrir menu');
        mobileDrawer.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';

        if (lastFocusedElement instanceof HTMLElement) {
            lastFocusedElement.focus();
        }
        lastFocusedElement = null;
    };

    const openDrawer = () => {
        if (!mobileBtn || !mobileDrawer) return;

        lastFocusedElement = document.activeElement;
        mobileDrawer.classList.add('open');
        mobileOverlay?.classList.add('active');
        mobileBtn.setAttribute('aria-expanded', 'true');
        mobileBtn.setAttribute('aria-label', 'Fechar menu');
        mobileDrawer.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';

        requestAnimationFrame(() => {
            mobileDrawer.querySelector(focusableSelector)?.focus();
        });
    };

    if (mobileBtn && mobileDrawer) {
        mobileBtn.addEventListener('click', () => {
            mobileDrawer.classList.contains('open') ? closeDrawer() : openDrawer();
        });

        mobileOverlay?.addEventListener('click', closeDrawer);

        mobileDrawer.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', closeDrawer);
        });

        document.addEventListener('keydown', (e) => {
            if (!mobileDrawer.classList.contains('open')) return;

            if (e.key === 'Escape') {
                closeDrawer();
                return;
            }

            if (e.key !== 'Tab') return;

            const focusables = Array.from(mobileDrawer.querySelectorAll(focusableSelector));
            if (!focusables.length) return;

            const first = focusables[0];
            const last = focusables[focusables.length - 1];

            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });

        // Fecha o menu se a tela passar para o layout desktop
        const desktopQuery = window.matchMedia('(min-width: 901px)');
        desktopQuery.addEventListener('change', (e) => {
            if (e.matches) closeDrawer();
        });
    }

    // --- Reveal on scroll ---
    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

        document.querySelectorAll(
            '.service-card, .step-item, .why-feature-row, .testimonials-marquee, .section-header, .hero-content, .methodology-visual, .why-us-visual, .cta-banner'
        ).forEach(el => {
            el.classList.add('reveal');
            revealObserver.observe(el);
        });
    }

    // --- Smooth scroll ---
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const id = this.getAttribute('href');
            if (!id || id === '#') return;

            const target = document.querySelector(id);
            if (!target) return;

            e.preventDefault();
            target.scrollIntoView({
                behavior: prefersReducedMotion ? 'auto' : 'smooth',
                block: 'start'
            });

            if (target instanceof HTMLElement && target !== document.body) {
                target.setAttribute('tabindex', '-1');
                target.focus({ preventScroll: true });
            }
        });
    });
});
