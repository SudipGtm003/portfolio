const menuButton = document.querySelector('.menu-btn');
const navLinks = document.querySelector('.nav-links');

if (menuButton && navLinks) {
  menuButton.addEventListener('click', () => {
    navLinks.classList.toggle('show');
  });

  document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => navLinks.classList.remove('show'));
  });
}

const yearElement = document.getElementById('year');
if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

const visitorCount = document.getElementById('visitorCount');
if (visitorCount) {
  const visitorKey = 'sudip-portfolio-visits';
  const currentVisits = Number(localStorage.getItem(visitorKey) || 0) + 1;
  localStorage.setItem(visitorKey, currentVisits);
  visitorCount.textContent = currentVisits;
}

const photoCard = document.querySelector('.photo-card');
const profileImage = photoCard ? photoCard.querySelector('img') : null;

if (photoCard && profileImage) {
  const photos = [
    'assets/profile.jpg',
    'assets/photo5.jpg',
    'assets/photo2.jpg',
    'assets/photo3.jpg'
  ];

  // Preload so switching feels instant
  photos.forEach(src => {
    const preload = new Image();
    preload.src = src;
  });

  let photoIndex = 0;

  const showNextPhoto = () => {
    photoIndex = (photoIndex + 1) % photos.length;
    profileImage.classList.add('swapping');

    window.setTimeout(() => {
      profileImage.src = photos[photoIndex];
      profileImage.classList.remove('swapping');
    }, 220);
  };

  photoCard.addEventListener('click', showNextPhoto);

  photoCard.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      showNextPhoto();
    }
  });
}

// Service card -> open the consultation page with the form
document.querySelectorAll('.service-card[data-href]').forEach(card => {
  card.addEventListener('click', event => {
    if (event.target.closest('a')) return; // the link navigates on its own
    window.location.href = card.dataset.href;
  });

  card.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      window.location.href = card.dataset.href;
    }
  });
});

// Date of birth: choose between AD (Gregorian) and BS (Bikram Sambat) calendar
const dobInput = document.getElementById('dob');
const dobCalendar = document.getElementById('dobCalendar');
const dobValue = document.getElementById('dobValue');
const dobHint = document.getElementById('dobHint');
const BS_YEAR_MIN = 2000;
const BS_YEAR_MAX = 2090;

const pad2 = value => String(value).padStart(2, '0');

const bsToAd = bs => {
  if (typeof NepaliDate === 'undefined') return null;
  try {
    const adDate = new NepaliDate(bs).toJsDate();
    return `${adDate.getFullYear()}-${pad2(adDate.getMonth() + 1)}-${pad2(adDate.getDate())}`;
  } catch (error) {
    return null;
  }
};

const adToBs = adIso => {
  if (typeof NepaliDate === 'undefined' || !/^\d{4}-\d{2}-\d{2}$/.test(adIso)) return null;
  try {
    const [year, month, day] = adIso.split('-').map(Number);
    return new NepaliDate(new Date(year, month - 1, day)).format('YYYY-MM-DD');
  } catch (error) {
    return null;
  }
};

const parseBsDate = value => {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(value).trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < BS_YEAR_MIN || year > BS_YEAR_MAX || month < 1 || month > 12 || day < 1) return null;

  const bs = `${year}-${pad2(month)}-${pad2(day)}`;
  const ad = bsToAd(bs);

  // Round trip catches days that do not exist in that BS month
  if (!ad || adToBs(ad) !== bs) return null;

  return { bs, ad };
};

const updateDobHint = () => {
  if (!dobHint || !dobInput || !dobCalendar) return;

  const value = dobInput.value.trim();
  let message = '';
  let invalid = false;

  if (value) {
    if (dobCalendar.value === 'BS') {
      const parsed = parseBsDate(value);
      invalid = !parsed;
      message = parsed ? `= ${parsed.ad} (AD)` : 'Enter a valid BS date as YYYY-MM-DD';
    } else {
      const bs = adToBs(value);
      message = bs ? `= ${bs} (BS)` : '';
    }
  }

  dobHint.textContent = message;
  dobHint.classList.toggle('invalid', invalid);
};

const syncDobField = () => {
  if (!dobInput || !dobCalendar) return;

  const useBs = dobCalendar.value === 'BS';
  dobInput.type = useBs ? 'text' : 'date';

  if (useBs) {
    dobInput.placeholder = ' YYYY-MM-DD';
  } else {
    dobInput.placeholder = '';
  }

  updateDobHint();
};

if (dobInput && dobCalendar) {
  dobCalendar.addEventListener('change', syncDobField);
  dobInput.addEventListener('input', updateDobHint);
  syncDobField();
}

// Write the formatted date of birth into the hidden field the form submits
const prepareDobField = form => {
  if (!dobInput || !dobCalendar || !dobValue || !form.contains(dobInput)) return true;

  if (!dobInput.value.trim()) {
    dobValue.value = '';
    return true;
  }

  if (dobCalendar.value === 'BS') {
    const parsed = parseBsDate(dobInput.value);
    if (!parsed) {
      updateDobHint();
      return 'Enter a valid date of birth (BS: YYYY-MM-DD).';
    }
    dobValue.value = `${parsed.bs} (BS) = ${parsed.ad} (AD)`;
    return true;
  }

  const bs = adToBs(dobInput.value);
  dobValue.value = bs ? `${dobInput.value} (AD) = ${bs} (BS)` : `${dobInput.value} (AD)`;
  return true;
};

// Contact forms: Contact section + consultation page
document.querySelectorAll('.js-contact-form').forEach(form => {
  const formStatus = form.querySelector('.form-status');
  const submitButton = form.querySelector('button[type="submit"]');
  const defaultButtonLabel = submitButton ? submitButton.textContent.trim() : 'Send Message';

  const setStatus = (message, type) => {
    if (!formStatus) return;
    formStatus.textContent = message;
    formStatus.className = `form-status${type ? ` ${type}` : ''}`;
  };

  form.addEventListener('submit', async event => {
    // Send through FormSubmit's AJAX endpoint so we can show real feedback
    event.preventDefault();

    const dobIssue = prepareDobField(form);
    if (dobIssue !== true) {
      setStatus(dobIssue, 'error');
      if (dobInput) dobInput.focus();
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Sending...';
    }
    setStatus('', '');

    try {
      const response = await fetch('https://formsubmit.co/ajax/sudipgautam210@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });

      const data = await response.json().catch(() => ({}));
      const sent = response.ok && String(data.success) === 'true';

      if (!sent) {
        throw new Error(data.message || 'Send failed');
      }

      form.reset();
      syncDobField();
      setStatus('Message sent! I will get back to you soon. ✓', 'success');
    } catch (error) {
      setStatus(
        'Could not send right now. Please email sudipgautam210@gmail.com or message on WhatsApp.',
        'error'
      );
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = defaultButtonLabel;
      }
    }
  });
});

// Show only main contacts; expand the rest on arrow click
const contactInfo = document.getElementById('contactInfo');
const contactInfoToggle = document.getElementById('contactInfoToggle');

if (contactInfo && contactInfoToggle) {
  contactInfoToggle.addEventListener('click', () => {
    const expanded = contactInfo.classList.toggle('expanded');
    contactInfoToggle.setAttribute('aria-expanded', String(expanded));
    contactInfoToggle.querySelector('span').textContent = expanded ? 'Fewer contacts' : 'More contacts';
  });
}

// Project card click -> show details on same page (modal)
const projectCards = document.querySelectorAll('.project-card');
const projectModal = document.getElementById('projectModal');
const modalBackdrop = document.querySelector('.project-modal-backdrop');
const modalClose = document.querySelector('.project-modal-close');

const projects = {
  astrology: {
    date: 'Latest project',
    title: 'Vedic Astrology & Panchanga Website',
    details: [
      'Built a Panchanga system that generates daily, monthly, and yearly calendars for 300 years (BS 1900–2200).',
      'Developed custom calculation methods using Vedic astrology formulas to calculate Tithi, Nakshatra, Yoga, Karana, Chandra Rashi, planetary positions, sunrise, and sunset.',
      'Created a Janma Kundali generation feature that generates birth charts based on users\' birth date, time, and location, with downloadable PDF reports.',
      'Integrated an AI-powered astrology assistant that allows users to ask questions about their lives and receive personalized predictions and guidance based on their birth charts and Vedic astrology.',
      'Added location-based Panchanga calculations with Nepali Bikram Sambat dates and traditional astrology details.',
      'Designed a user-friendly interface with Nepali language support and traditional Cheena-style Kundali presentation.'
    ],
    link: 'https://nepal-vedic-astrology-and-panchanga-289622525399.asia-southeast1.run.app/'
  },
  learning: {
    date: 'Vedic Astrology Learning Platform',
    title: 'Vedic Astrology Learning Platform',
    details: [
      'Developed an online learning platform focused on Vedic astrology, covering Rashi, Graha, Bhava, Nakshatra, Tithi, and other fundamental astrology concepts.',
      'Created learning modules explaining planetary positions, house placements, zodiac signs, their effects, and challenges in Vedic astrology.',
      'Integrated Sanskrit references with Nepali translations to help users understand traditional Vedic astrology concepts.',
      'Added detailed explanations of planetary combinations and their effects, along with traditional astrological remedies.',
      'Designed a bilingual learning experience supporting Nepali and English languages for beginners and astrology enthusiasts.',
      'Planned a certificate-based learning system with free learning resources and login-based access to paid courses.'
    ],
    link: 'https://github.com/SudipGtm003/vedic-astrology-knowledge-based-website',
    images: [
      { src: 'assets/vedic-graha.png', alt: 'ग्रह (Grahas) topic page of the Vedic Astrology Learning Platform' },
      { src: 'assets/vedic-nakshatra.png', alt: 'नक्षत्र (Nakshatras) topic page of the Vedic Astrology Learning Platform' },
      { src: 'assets/vedic-rashi.png', alt: 'राशि / राशि चक्र (Rashis) topic page of the Vedic Astrology Learning Platform' }
    ]
  },
  paymentqr: {
    date: 'Latest project',
    title: 'Pay Profile — Payment QR Generator',
    details: [
      'Built Pay Profile, a local-first web app that generates and reads Nepal payment QR codes — Fonepay (Business QR), NepalPay (Business QR) and personal bank account QR.',
      'Added a QR reader that scans an uploaded photo, screenshot or camera frame offline to show merchant details (merchant name, payment identifier, terminal ID, MCC, city) before paying.',
      'Created a "scan to fill" flow that extracts details from an original Fonepay business QR and auto-fills the account settings form, with manual entry as a fallback.',
      'Implemented account settings stored in browser localStorage only — no payment server or backend is used for QR generation and reading.',
      'Added QR generation with amount (NPR) and remarks, PNG download, and a local generation history of created QR records.',
      'Shipped it as an installable PWA so the tool can be added to a phone home screen and used offline.'
    ],
    link: 'https://sudipgtm003.github.io/paymentqrcodegenerator/',
    images: [
      { src: 'assets/payment-qr.png', alt: 'Pay Profile home with payment network and Fonepay account settings' },
      { src: 'assets/payment-qr-generate.png', alt: 'Generate QR screen of Pay Profile showing amount, remarks and QR preview' }
    ]
  }
};

const modalProjectDate = document.getElementById('modalProjectDate');
const modalProjectTitle = document.getElementById('modalProjectTitle');
const modalProjectDetails = document.getElementById('modalProjectDetails');
const modalProjectGallery = document.getElementById('modalProjectGallery');
const modalProjectActions = document.getElementById('modalProjectActions');

const imageLightbox = document.getElementById('imageLightbox');
const imageLightboxImg = document.getElementById('imageLightboxImg');
const imageLightboxClose = document.getElementById('imageLightboxClose');

const openLightbox = (src, alt) => {
  if (!imageLightbox || !imageLightboxImg) return;
  imageLightboxImg.src = src;
  imageLightboxImg.alt = alt || '';
  imageLightbox.classList.add('open');
  imageLightbox.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
};

const closeLightbox = () => {
  if (!imageLightbox || !imageLightboxImg) return;
  imageLightbox.classList.remove('open');
  imageLightbox.setAttribute('aria-hidden', 'true');
  imageLightboxImg.src = '';
  if (!projectModal || projectModal.style.display !== 'flex') {
    document.body.style.overflow = '';
  }
};

const openProjectModal = (event) => {
  const card = event.currentTarget;
  const projectKey = card.getAttribute('data-project');
  const project = projects[projectKey];

  if (!project || !projectModal) return;

  // Populate modal content
  if (modalProjectDate) modalProjectDate.textContent = project.date;
  if (modalProjectTitle) modalProjectTitle.textContent = project.title;

  // Render details list
  if (modalProjectDetails) {
    modalProjectDetails.innerHTML = project.details
      .map(detail => `<li>${detail}</li>`)
      .join('');
  }

  // Render image gallery at the end of the description
  if (modalProjectGallery) {
    modalProjectGallery.innerHTML = (project.images || [])
      .map(
        image => `
        <button type="button" class="gallery-thumb" data-src="${image.src}" aria-label="View full size: ${image.alt}">
          <img src="${image.src}" alt="${image.alt}" />
        </button>`
      )
      .join('');
  }

  // Render action link
  if (modalProjectActions) {
    if (project.link) {
      modalProjectActions.innerHTML = `
        <a class="btn primary" href="${project.link}" target="_blank" rel="noreferrer">
          Visit project
        </a>
      `;
    } else {
      modalProjectActions.innerHTML = '';
    }
  }

  projectModal.style.display = 'flex';
  projectModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
};

const closeProjectModal = () => {
  if (projectModal) {
    projectModal.style.display = 'none';
    projectModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
};

// Gallery thumbnail -> full view lightbox
if (modalProjectGallery) {
  modalProjectGallery.addEventListener('click', event => {
    const thumb = event.target.closest('.gallery-thumb');
    if (!thumb) return;
    openLightbox(thumb.dataset.src, thumb.querySelector('img').alt);
  });
}

if (imageLightbox) {
  imageLightbox.addEventListener('click', event => {
    if (event.target === imageLightbox || event.target === imageLightboxClose) {
      closeLightbox();
    }
  });
}

projectCards.forEach(card => {
  card.addEventListener('click', openProjectModal);

  card.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openProjectModal(event);
    }
  });

  // Stop the Visit Project link from opening the modal
  const link = card.querySelector('.project-link');
  if (link) {
    link.addEventListener('click', event => {
      event.stopPropagation();
    });
  }
});

if (modalClose) {
  modalClose.addEventListener('click', closeProjectModal);
}

if (modalBackdrop) {
  modalBackdrop.addEventListener('click', closeProjectModal);
}

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;

  if (imageLightbox && imageLightbox.classList.contains('open')) {
    closeLightbox();
    return;
  }

  if (projectModal && projectModal.style.display === 'flex') {
    closeProjectModal();
  }
});

