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
      // A sharp broadband snap gives the impression of a very close lightning crack.
      const snap = audioContext.createBufferSource();
      const snapFilter = audioContext.createBiquadFilter();
      const snapEnvelope = audioContext.createGain();
      snap.buffer = noiseBuffer;
      snapFilter.type = "highpass";
      snapFilter.frequency.value = 850;
      snapEnvelope.gain.setValueAtTime(0.0001, startTime);
      snapEnvelope.gain.exponentialRampToValueAtTime(0.62 * intensity, startTime + 0.003);
      snapEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.16);
      snap.connect(snapFilter);
      snapFilter.connect(snapEnvelope);
      snapEnvelope.connect(audioContext.destination);
      snap.start(startTime, Math.random() * 8, 0.18);

      // Short, irregular crackles add the sizzling, branching-bolt texture after the snap.
      for (let pop = 0; pop < 9; pop += 1) {
        const popTime = startTime + 0.018 + Math.random() * 0.42;
        const popDuration = 0.025 + Math.random() * 0.055;
        const crackle = audioContext.createBufferSource();
        const crackleFilter = audioContext.createBiquadFilter();
        const crackleEnvelope = audioContext.createGain();
        crackle.buffer = noiseBuffer;
        crackleFilter.type = "bandpass";
        crackleFilter.frequency.value = 1100 + Math.random() * 2600;
        crackleFilter.Q.value = 0.8;
        crackleEnvelope.gain.setValueAtTime(0.0001, popTime);
        crackleEnvelope.gain.exponentialRampToValueAtTime(
          intensity * (0.12 + Math.random() * 0.12),
          popTime + 0.003,
        );
        crackleEnvelope.gain.exponentialRampToValueAtTime(0.0001, popTime + popDuration);
        crackle.connect(crackleFilter);
        crackleFilter.connect(crackleEnvelope);
        crackleEnvelope.connect(audioContext.destination);
        crackle.start(popTime, Math.random() * 8, popDuration);
      }

      // A broad low-frequency boom follows the crack, then rolls away as thunder.
      const boom = audioContext.createBufferSource();
      const boomFilter = audioContext.createBiquadFilter();
      const boomEnvelope = audioContext.createGain();
      boom.buffer = noiseBuffer;
      boomFilter.type = "lowpass";
      boomFilter.frequency.setValueAtTime(210, startTime + 0.025);
      boomFilter.frequency.exponentialRampToValueAtTime(55, startTime + 2.9);
      boomFilter.Q.value = 0.7;
      boomEnvelope.gain.setValueAtTime(0.0001, startTime + 0.015);
      boomEnvelope.gain.exponentialRampToValueAtTime(0.48 * intensity, startTime + 0.11);
      boomEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 3.15);
      boom.connect(boomFilter);
      boomFilter.connect(boomEnvelope);
      boomEnvelope.connect(audioContext.destination);
      boom.start(startTime + 0.015, Math.random() * 5, 3.2);

      // Sub-bass under the noisy boom adds weight without changing the sea sound.
      const lowRumble = audioContext.createOscillator();
      const rumbleEnvelope = audioContext.createGain();
      lowRumble.type = "sine";
      lowRumble.frequency.setValueAtTime(46, startTime + 0.04);
      lowRumble.frequency.exponentialRampToValueAtTime(29, startTime + 2.7);
      rumbleEnvelope.gain.setValueAtTime(0.0001, startTime + 0.03);
      rumbleEnvelope.gain.exponentialRampToValueAtTime(0.16 * intensity, startTime + 0.22);
      rumbleEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.9);
      lowRumble.connect(rumbleEnvelope);
      rumbleEnvelope.connect(audioContext.destination);
      lowRumble.start(startTime + 0.03);
      lowRumble.stop(startTime + 2.95);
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
});
