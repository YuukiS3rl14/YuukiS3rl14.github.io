(() => {
  'use strict';

  const effectButton = document.getElementById('fx-control');
  const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hasAnimationLibrary = Boolean(window.gsap && window.ScrollTrigger);
  let effectPreference = true;
  let animation;

  try {
    effectPreference = localStorage.getItem('mv-effects') !== 'off';
  } catch {
    // Los efectos se pueden cambiar durante la visita sin almacenamiento.
  }

  function updateEffects() {
    animation?.revert();
    animation = undefined;
    const active = hasAnimationLibrary && !systemMotion.matches && effectPreference;
    document.documentElement.dataset.motion = active ? 'on' : 'off';
    effectButton.hidden = !hasAnimationLibrary || systemMotion.matches;
    effectButton.setAttribute('aria-pressed', String(active));
    if (!active) return;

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

  const form = document.getElementById('booking-form');
  const schedule = document.getElementById('schedule');
  const status = document.getElementById('booking-status');
  const busySlot = Object.freeze({ start: 630, end: 660, label: 'Ocupado' });
  let bookings = [busySlot];

  function timeLabel(minutes) {
    const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
    return hours + ':' + String(minutes % 60).padStart(2, '0');
  }

  function rangeLabel(booking) {
    return timeLabel(booking.start) + ' a ' + timeLabel(booking.end);
  }

  function renderSchedule() {
    const rows = [...bookings].sort((a, b) => a.start - b.start).map((booking) => {
      const row = document.createElement('li');
      row.textContent = rangeLabel(booking) + ' · ' + booking.label;
      row.classList.toggle('new-booking', booking !== busySlot);
      return row;
    });
    schedule.replaceChildren(...rows);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const start = Number(form.elements.slot.value);
    const end = start + Number(form.elements.service.value);
    const conflict = bookings.find((booking) => start < booking.end && end > booking.start);

    if (conflict) {
      status.dataset.state = 'error';
      status.textContent = 'El horario se superpone con la cita de ' + rangeLabel(conflict) + '. Selecciona otra hora o servicio.';
      return;
    }

    const booking = { start, end, label: 'Reserva simulada' };
    bookings.push(booking);
    renderSchedule();
    status.dataset.state = 'success';
    status.textContent = 'Reserva simulada de ' + rangeLabel(booking) + '.';
    animateFeedback('.new-booking, #booking-status');
  });

  form.addEventListener('reset', () => {
    bookings = [busySlot];
    renderSchedule();
    delete status.dataset.state;
    status.textContent = 'Agenda reiniciada. Elige un servicio y un horario.';
    animation?.add(() => window.ScrollTrigger.refresh());
  });

  renderSchedule();
  document.getElementById('lab-panel').hidden = false;
  updateEffects();
})();
