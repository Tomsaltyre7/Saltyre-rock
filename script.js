// Run this code after the page has loaded.
document.addEventListener("DOMContentLoaded", () => {
  console.log("Welcome to Saltyre Rock!");

  const placesCarousel = document.querySelector(".places-carousel");

  if (placesCarousel) {
    const slides = Array.from(placesCarousel.querySelectorAll(".places-slide"));
    const previousButton = placesCarousel.querySelector("[data-slide-previous]");
    const nextButton = placesCarousel.querySelector("[data-slide-next]");
    const toggleButton = placesCarousel.querySelector("[data-slide-toggle]");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let currentSlide = 0;
    let isPaused = prefersReducedMotion;
    let autoplayTimer;

    function updateSlide() {
      slides.forEach((slide, index) => {
        const position = (index - currentSlide + slides.length) % slides.length;
        slide.classList.toggle("is-active", position === 0);
        slide.classList.toggle("is-next", position === 1);
        slide.classList.toggle("is-back", position > 1);
        slide.setAttribute("aria-hidden", String(position !== 0));
      });
    }

    function startAutoplay() {
      window.clearInterval(autoplayTimer);
      if (isPaused || document.hidden) return;
      autoplayTimer = window.setInterval(() => {
        currentSlide = (currentSlide + 1) % slides.length;
        updateSlide();
      }, 4000);
    }

    function updateToggleButton() {
      toggleButton.textContent = isPaused ? "Play slideshow" : "Pause slideshow";
      toggleButton.setAttribute("aria-pressed", String(isPaused));
    }

    previousButton.addEventListener("click", () => {
      currentSlide = (currentSlide - 1 + slides.length) % slides.length;
      updateSlide();
      startAutoplay();
    });

    nextButton.addEventListener("click", () => {
      currentSlide = (currentSlide + 1) % slides.length;
      updateSlide();
      startAutoplay();
    });

    toggleButton.addEventListener("click", () => {
      isPaused = !isPaused;
      updateToggleButton();
      startAutoplay();
    });

    document.addEventListener("visibilitychange", startAutoplay);
    updateSlide();
    updateToggleButton();
    startAutoplay();
  }

  const mapOpenButton = document.querySelector("#map-open");
  const mapDialog = document.querySelector("#map-dialog");
  const mapCloseButton = document.querySelector(".map-dialog-close");

  if (mapOpenButton && mapDialog && mapCloseButton) {
    mapOpenButton.addEventListener("click", () => {
      mapDialog.showModal();
      mapCloseButton.focus();
    });

    mapCloseButton.addEventListener("click", () => {
      mapDialog.close();
    });

    mapDialog.addEventListener("click", (event) => {
      if (event.target === mapDialog) mapDialog.close();
    });
  }

  const landingHouseButton = document.querySelector("#landing-house-play");
  if (landingHouseButton) {
    let stormAudioContext;

    function createNoiseBuffer(audioContext, duration) {
      const buffer = audioContext.createBuffer(
        1,
        Math.ceil(audioContext.sampleRate * duration),
        audioContext.sampleRate,
      );
      const samples = buffer.getChannelData(0);
      for (let index = 0; index < samples.length; index += 1) {
        samples[index] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    function addThunder(audioContext, noiseBuffer, startTime, intensity) {
      // Softly layered low-frequency noise makes a rolling, distant thunder rumble.
      const rumble = audioContext.createBufferSource();
      const rumbleFilter = audioContext.createBiquadFilter();
      const rumbleEnvelope = audioContext.createGain();
      rumble.buffer = noiseBuffer;
      rumbleFilter.type = "lowpass";
      rumbleFilter.frequency.setValueAtTime(150, startTime);
      rumbleFilter.frequency.exponentialRampToValueAtTime(45, startTime + 4.2);
      rumbleFilter.Q.value = 0.55;
      rumbleEnvelope.gain.setValueAtTime(0.0001, startTime);
      rumbleEnvelope.gain.exponentialRampToValueAtTime(0.24 * intensity, startTime + 0.45);
      rumbleEnvelope.gain.linearRampToValueAtTime(0.15 * intensity, startTime + 1.8);
      rumbleEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 4.5);
      rumble.connect(rumbleFilter);
      rumbleFilter.connect(rumbleEnvelope);
      rumbleEnvelope.connect(audioContext.destination);
      rumble.start(startTime, Math.random() * 4, 4.6);

      // A low sine undertone reinforces the rolling thunder without any sharp crackle.
      const lowTone = audioContext.createOscillator();
      const toneEnvelope = audioContext.createGain();
      lowTone.type = "sine";
      lowTone.frequency.setValueAtTime(43, startTime);
      lowTone.frequency.exponentialRampToValueAtTime(28, startTime + 4.1);
      toneEnvelope.gain.setValueAtTime(0.0001, startTime);
      toneEnvelope.gain.exponentialRampToValueAtTime(0.09 * intensity, startTime + 0.65);
      toneEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 4.3);
      lowTone.connect(toneEnvelope);
      toneEnvelope.connect(audioContext.destination);
      lowTone.start(startTime);
      lowTone.stop(startTime + 4.35);
    }

    landingHouseButton.addEventListener("click", async () => {
      landingHouseButton.disabled = true;
      landingHouseButton.textContent = "The storm is rolling…";

      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) throw new Error("Web Audio is not supported in this browser.");
        stormAudioContext ??= new AudioContextClass();
        await stormAudioContext.resume();

        const startTime = stormAudioContext.currentTime + 0.08;
        const noiseBuffer = createNoiseBuffer(stormAudioContext, 9.5);

        // Filtered noise swells in several washes to suggest waves breaking on shore.
        const surf = stormAudioContext.createBufferSource();
        const surfFilter = stormAudioContext.createBiquadFilter();
        const surfEnvelope = stormAudioContext.createGain();
        surf.buffer = noiseBuffer;
        surfFilter.type = "lowpass";
        surfFilter.frequency.value = 720;
        surfFilter.Q.value = 0.6;
        surfEnvelope.gain.setValueAtTime(0.0001, startTime);
        surfEnvelope.gain.linearRampToValueAtTime(0.12, startTime + 1.1);
        surfEnvelope.gain.linearRampToValueAtTime(0.025, startTime + 2.3);
        surfEnvelope.gain.linearRampToValueAtTime(0.1, startTime + 4.1);
        surfEnvelope.gain.linearRampToValueAtTime(0.025, startTime + 5.4);
        surfEnvelope.gain.linearRampToValueAtTime(0.09, startTime + 7.1);
        surfEnvelope.gain.linearRampToValueAtTime(0.0001, startTime + 9);
        surf.connect(surfFilter);
        surfFilter.connect(surfEnvelope);
        surfEnvelope.connect(stormAudioContext.destination);
        surf.start(startTime);
        surf.stop(startTime + 9.1);

        addThunder(stormAudioContext, noiseBuffer, startTime + 0.8, 1);
        addThunder(stormAudioContext, noiseBuffer, startTime + 4.5, 0.72);
      } catch (error) {
        console.error("Could not play the Landing House storm:", error);
        landingHouseButton.textContent = "Audio unavailable";
        landingHouseButton.disabled = false;
        return;
      }

      window.setTimeout(() => {
        landingHouseButton.textContent = "Listen to the thunder";
        landingHouseButton.disabled = false;
      }, 9500);
    });
  }

  const bellButton = document.querySelector("#church-bell-play");
  if (!bellButton) return;

  let audioContext;

  function ringBell(startTime) {
    // Several slightly inharmonic partials create the shimmer of a real bell.
    const partials = [
      { ratio: 1, volume: 0.34, decay: 4.2 },
      { ratio: 2.01, volume: 0.2, decay: 2.8 },
      { ratio: 2.4, volume: 0.15, decay: 2.1 },
      { ratio: 3.01, volume: 0.1, decay: 1.5 },
      { ratio: 4.15, volume: 0.055, decay: 0.9 },
    ];
    const fundamental = 440;

    partials.forEach(({ ratio, volume, decay }) => {
      const oscillator = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      const peak = volume * 0.22;

      oscillator.type = "sine";
      oscillator.frequency.value = fundamental * ratio;
      envelope.gain.setValueAtTime(0.0001, startTime);
      envelope.gain.exponentialRampToValueAtTime(peak, startTime + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + decay);
      oscillator.connect(envelope);
      envelope.connect(audioContext.destination);
      oscillator.start(startTime);
      oscillator.stop(startTime + decay + 0.05);
    });
  }

  bellButton.addEventListener("click", async () => {
    bellButton.disabled = true;
    bellButton.textContent = "Ringing…";

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error("Web Audio is not supported in this browser.");
      audioContext ??= new AudioContextClass();
      await audioContext.resume();

      const firstStrike = audioContext.currentTime + 0.08;
      // Five measured tolls, with overlapping resonance between strikes.
      for (let toll = 0; toll < 5; toll += 1) {
        ringBell(firstStrike + toll * 1.8);
      }
    } catch (error) {
      console.error("Could not play the church bell:", error);
      bellButton.textContent = "Audio unavailable";
      bellButton.disabled = false;
      return;
    }

    window.setTimeout(() => {
      bellButton.textContent = "Play church bell";
      bellButton.disabled = false;
    }, 5 * 1800 + 4200);
  });

  // The Pentracentum carousel shares the places slideshow styling and controls.
  const pentracentumCarousel = document.querySelector(".pentracentum-carousel");
  if (pentracentumCarousel) {
    const slides = Array.from(pentracentumCarousel.querySelectorAll(".places-slide"));
    const previousButton = pentracentumCarousel.querySelector("[data-slide-previous]");
    const nextButton = pentracentumCarousel.querySelector("[data-slide-next]");
    const toggleButton = pentracentumCarousel.querySelector("[data-slide-toggle]");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let currentSlide = 0;
    let isPaused = prefersReducedMotion;
    let autoplayTimer;

    function updateSlide() {
      slides.forEach((slide, index) => {
        const position = (index - currentSlide + slides.length) % slides.length;
        slide.classList.toggle("is-active", position === 0);
        slide.classList.toggle("is-next", position === 1);
        slide.classList.toggle("is-back", position > 1);
        slide.setAttribute("aria-hidden", String(position !== 0));
      });
    }

    function startAutoplay() {
      window.clearInterval(autoplayTimer);
      if (isPaused || document.hidden) return;
      autoplayTimer = window.setInterval(() => {
        currentSlide = (currentSlide + 1) % slides.length;
        updateSlide();
      }, 4000);
    }

    function updateToggleButton() {
      toggleButton.textContent = isPaused ? "Play slideshow" : "Pause slideshow";
      toggleButton.setAttribute("aria-pressed", String(isPaused));
    }

    previousButton.addEventListener("click", () => {
      currentSlide = (currentSlide - 1 + slides.length) % slides.length;
      updateSlide();
      startAutoplay();
    });

    nextButton.addEventListener("click", () => {
      currentSlide = (currentSlide + 1) % slides.length;
      updateSlide();
      startAutoplay();
    });

    toggleButton.addEventListener("click", () => {
      isPaused = !isPaused;
      updateToggleButton();
      startAutoplay();
    });

    document.addEventListener("visibilitychange", startAutoplay);
    updateSlide();
    updateToggleButton();
    startAutoplay();
  }
});
