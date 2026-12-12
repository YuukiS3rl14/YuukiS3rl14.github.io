(() => {
  'use strict';

  const effectButton = document.getElementById('fx-control');
  const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hoverPointer = window.matchMedia('(hover: hover)');
  const ringsBackground = document.getElementById('rings-background');
  const figureMount = document.getElementById('hairline-figure');
  const figurePanel = figureMount.closest('figure');
  const figureHint = document.getElementById('figure-hint');
  const hasScrollEffects = Boolean(window.gsap && window.ScrollTrigger);
  let effectPreference = true;
  let animation;
  let rings;
  let drawing;
  let ringsDependencies;
  let hairlineDependency;
  let generation = 0;

  try {
    effectPreference = localStorage.getItem('mv-effects') !== 'off';
  } catch {
    // Los efectos se pueden cambiar durante la visita sin almacenamiento.
  }

  function loadScript(path) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = path;
      script.addEventListener('load', resolve, { once: true });
      script.addEventListener('error', () => {
        script.remove();
        reject(new Error(path));
      }, { once: true });
      document.head.appendChild(script);
    });
  }

  async function loadRings() {
    if (!window.THREE) await loadScript('vendor/three.r134.min.js');
    if (!window.VANTA?.RINGS) await loadScript('vendor/vanta.rings.min.js');
  }

  function stopRings() {
    if (rings) {
      const renderer = rings.renderer;
      rings.destroy();
      renderer?.dispose();
      rings = undefined;
    }

    delete ringsBackground.dataset.active;
    ringsBackground.style.removeProperty('background');
  }

  async function startRings(version) {
    if (!window.WebGLRenderingContext) return;

    try {
      ringsDependencies ??= loadRings().catch((error) => {
        ringsDependencies = undefined;
        throw error;
      });
      await ringsDependencies;
      if (version !== generation) return;

      const effect = window.VANTA.RINGS({
        el: ringsBackground,
        backgroundColor: 0x091518,
        backgroundAlpha: 0,
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        mouseEase: true,
        scale: 1.25,
        scaleMobile: 1.8
      });
      const canvas = effect.getCanvasElement();
      if (!canvas?.isConnected) {
        effect.renderer?.dispose();
        if (window.VANTA.current === effect) window.VANTA.current = null;
        ringsBackground.style.removeProperty('background');
        return;
      }

      rings = effect;
      ringsBackground.dataset.active = '';
      canvas.addEventListener('webglcontextlost', stopRings, { once: true });
    } catch {
      // Se conserva el fondo CSS cuando no se puede iniciar WebGL.
      if (version !== generation) return;
      if (window.VANTA?.current?.el === ringsBackground) window.VANTA.current = null;
      ringsBackground.replaceChildren();
      ringsBackground.style.removeProperty('background');
    }
  }

  function updateFigureHint() {
    figureHint.hidden = !drawing || !hoverPointer.matches;
  }

  async function startHairline(version) {
    try {
      // Un script clásico también se carga desde file:// al abrir index.html.
      hairlineDependency ??= loadScript('vendor/hairline-exploded-0.5.1.js').catch((error) => {
        hairlineDependency = undefined;
        throw error;
      });
      await hairlineDependency;
      if (version !== generation) return;

      drawing = window.PortfolioHairline.exploded(figureMount, {
        theme: 'dark',
        intensity: .77,
        play: true,
        label: 'Ilustración isométrica de las capas de una aplicación web'
      });
      figurePanel.dataset.ready = '';
      updateFigureHint();
    } catch {
      // La figura estática y las descripciones siguen visibles.
    }
  }

  function startScrollEffects() {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    animation = gsap.context(() => {
      gsap.from('.stage-copy > *', { y: 15, opacity: .65, duration: .56, stagger: .075 });
      gsap.fromTo('.speed-line', { xPercent: -24, opacity: .12 }, {
        xPercent: 12, opacity: .68, duration: .56, stagger: .1, ease: 'power3.out'
      });

      const stage = gsap.timeline({
        scrollTrigger: { trigger: '.stage-hero', start: 'top top', end: 'bottom top', scrub: .45 }
      });
      stage.to('.stage-art .art-rays', { rotation: 12, scale: 1.13, ease: 'none' }, 0);
      stage.to('.stage-art .mascot', { yPercent: 7, ease: 'none' }, 0);
      stage.to('.stage-art .art-orbit', { rotation: 6, ease: 'none' }, 0);

      gsap.to('.scroll-track span', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { start: 0, end: 'max', scrub: true }
      });

      gsap.utils.toArray('[data-reveal]').forEach((element) => {
        gsap.from(element, {
          y: 18,
          opacity: .68,
          duration: .5,
          scrollTrigger: { trigger: element, start: 'top 88%', once: true }
        });
      });
    });
  }

  function updateEffects() {
    const version = ++generation;
    animation?.revert();
    animation = undefined;
    stopRings();
    drawing?.destroy();
    drawing = undefined;
    delete figurePanel.dataset.ready;
    updateFigureHint();

    const active = !systemMotion.matches && effectPreference;
    document.documentElement.dataset.motion = active ? 'on' : 'off';
    effectButton.hidden = systemMotion.matches;
    effectButton.setAttribute('aria-pressed', String(active));
    if (!active) return;

    if (hasScrollEffects) startScrollEffects();
    startRings(version);
    startHairline(version);
  }

  function animateFeedback(elements) {
    animation?.add(() => {
      window.gsap.fromTo(elements, { y: 7, opacity: .6 }, {
        y: 0, opacity: 1, duration: .34, stagger: .045, ease: 'power2.out', overwrite: 'auto', clearProps: 'transform,opacity'
      });
      window.ScrollTrigger.refresh();
    });
  }

  effectButton.addEventListener('click', () => {
    effectPreference = !effectPreference;
    try {
      localStorage.setItem('mv-effects', effectPreference ? 'on' : 'off');
    } catch {
      // La preferencia se aplica a esta vista.
    }
    updateEffects();
  });
  systemMotion.addEventListener('change', updateEffects);
  hoverPointer.addEventListener('change', updateFigureHint);

  const projectTools = document.getElementById('project-tools');
  const projectCount = document.getElementById('project-count');
  const filters = [...projectTools.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('#project-grid [data-category]')];

  function filterProjects(category) {
    const visible = cards.filter((card) => {
      card.hidden = category !== 'all' && card.dataset.category !== category;
      return !card.hidden;
    });
    filters.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
    projectCount.textContent = visible.length === 1 ? '1 proyecto' : visible.length + ' proyectos';
    return visible;
  }

  projectTools.hidden = false;
  filterProjects('all');
  for (const button of filters) {
    button.addEventListener('click', () => animateFeedback(filterProjects(button.dataset.filter)));
  }
  updateEffects();
})();
