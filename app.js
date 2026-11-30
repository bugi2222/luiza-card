(() => {
  const SLIDES = [
    'assets/slides/slide-1.jpg',
    'assets/slides/slide-2.jpg',
    'assets/slides/slide-3.jpg',
    'assets/slides/slide-4.jpg',
    'assets/slides/slide-5.jpg',
  ];

  const MUSIC_VOLUME = 1.0;
  const CONGRATS_VOLUME = 1.0;

  const stage = document.getElementById('stage');
  const bookWrap = document.getElementById('bookWrap');
  const book = document.getElementById('book');
  const pageLeaf = document.getElementById('pageLeaf');
  const frontImg = document.getElementById('frontImg');
  const underlayImg = document.getElementById('underlayImg');
  const dotsContainer = document.getElementById('dots');
  const sparklesLayer = document.getElementById('sparkles');
  const hint = document.getElementById('hint');
  const rotateToast = document.getElementById('rotateToast');
  const btnMusic = document.getElementById('btnMusic');
  const btnPlay = document.getElementById('btnPlay');

  const bgMusic = new Audio('assets/audio/music.mp3');
  bgMusic.loop = true;
  bgMusic.volume = MUSIC_VOLUME;
  bgMusic.preload = 'auto';

  const congratsAudio = new Audio('assets/audio/congrats.mp3');
  congratsAudio.volume = CONGRATS_VOLUME;
  congratsAudio.preload = 'auto';

  let current = 0;
  let isTurning = false;
  let musicStarted = false;
  let musicMuted = false;
  let congratsPlaying = false;
  let touchStartX = null;

  // Предзагрузка картинок слайдов
  SLIDES.forEach((src) => {
    const img = new Image();
    img.src = src;
  });

  // Точки индикатора страниц
  const dots = SLIDES.map((_, idx) => {
    const d = document.createElement('span');
    d.className = 'dot' + (idx === 0 ? ' active' : '');
    dotsContainer.appendChild(d);
    return d;
  });

  function updateUI() {
    stage.setAttribute('data-slide', String(current));
    dots.forEach((d, idx) => d.classList.toggle('active', idx === current));
    hint.textContent =
      current === SLIDES.length - 1
        ? 'Коснись экрана, чтобы начать сначала'
        : 'Коснись экрана, чтобы перелистнуть';
  }

  function ensureMusicPlaying() {
    if (musicMuted) return;
    if (!musicStarted || bgMusic.paused) {
      bgMusic.volume = MUSIC_VOLUME;
      bgMusic.play().then(() => {
        musicStarted = true;
      }).catch(() => {});
    }
  }

  function spawnSparkles(clientX, clientY) {
    const rect = bookWrap.getBoundingClientRect();
    const x = clientX ? clientX - rect.left : rect.width * 0.5;
    const y = clientY ? clientY - rect.top : rect.height * 0.5;
    const symbols = ['✦', '✧', '✨', '★'];

    for (let i = 0; i < 10; i++) {
      const el = document.createElement('span');
      el.className = 'sparkle';
      el.textContent = symbols[i % symbols.length];
      const angle = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.4;
      const dist = 36 + Math.random() * 64;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      el.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      el.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 140)}deg`);
      sparklesLayer.appendChild(el);
      el.addEventListener('animationend', () => el.remove(), { once: true });
    }
  }

  function flipTo(nextIndex, clientX, clientY) {
    if (isTurning) return;
    isTurning = true;

    ensureMusicPlaying();
    spawnSparkles(clientX, clientY);

    const target = (nextIndex + SLIDES.length) % SLIDES.length;
    underlayImg.src = SLIDES[target];

    book.classList.add('bounce');
    setTimeout(() => book.classList.remove('bounce'), 260);

    pageLeaf.classList.add('turning');

    setTimeout(() => {
      current = target;
      frontImg.src = SLIDES[current];
      pageLeaf.classList.remove('turning');
      updateUI();
      isTurning = false;
    }, 780);
  }

  // Кнопка музыки (вкл/выкл)
  btnMusic.addEventListener('click', (e) => {
    e.stopPropagation();
    musicMuted = !musicMuted;
    btnMusic.classList.toggle('muted', musicMuted);

    if (musicMuted) {
      bgMusic.pause();
    } else {
      bgMusic.volume = MUSIC_VOLUME;
      bgMusic.play().then(() => {
        musicStarted = true;
      }).catch(() => {});
    }
  });

  // Кнопка поздравления (Play / Pause)
  btnPlay.addEventListener('click', (e) => {
    e.stopPropagation();

    if (congratsPlaying) {
      congratsAudio.pause();
      congratsAudio.currentTime = 0;
      congratsPlaying = false;
      btnPlay.classList.remove('playing');
      return;
    }

    ensureMusicPlaying();
    congratsAudio.currentTime = 0;
    congratsAudio.play().then(() => {
      congratsPlaying = true;
      btnPlay.classList.add('playing');
    }).catch(() => {});
  });

  congratsAudio.addEventListener('ended', () => {
    congratsPlaying = false;
    btnPlay.classList.remove('playing');
  });

  // Тап/клик в любое место экрана -> следующий слайд
  stage.addEventListener('click', (e) => {
    if (e.target.closest('.icon-btn')) return;
    flipTo(current + 1, e.clientX, e.clientY);
  });

  // Свайпы на телефоне
  stage.addEventListener('touchstart', (e) => {
    if (e.target.closest('.icon-btn')) return;
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });

  stage.addEventListener('touchend', (e) => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 45) {
      e.preventDefault();
      if (dx < 0) {
        flipTo(current + 1, e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      } else {
        flipTo(current - 1, e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
    }
  });

  // Клавиатура
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      flipTo(current + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      flipTo(current - 1);
    }
  });

  updateUI();
  ensureMusicPlaying();
  window.addEventListener('pointerdown', ensureMusicPlaying, { once: true });

  // Показываем подсказку на 5 секунд, если экран вертикальный (портрет)
  if (rotateToast && window.innerHeight > window.innerWidth) {
    requestAnimationFrame(() => rotateToast.classList.add('visible'));
    const hideToast = () => rotateToast.classList.remove('visible');
    const toastTimer = setTimeout(hideToast, 5000);
    window.addEventListener('resize', () => {
      if (window.innerWidth > window.innerHeight) {
        clearTimeout(toastTimer);
        hideToast();
      }
    });
  }
})();
