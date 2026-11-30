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

    function addThunder(audioContext, noiseBuffer, startTime, volume) {
      const crack = audioContext.createBufferSource();
      const crackFilter = audioContext.createBiquadFilter();
      const crackEnvelope = audioContext.createGain();
      crack.buffer = noiseBuffer;
      crackFilter.type = "bandpass";
      crackFilter.frequency.setValueAtTime(420, startTime);
      crackFilter.frequency.exponentialRampToValueAtTime(90, startTime + 1.8);
      crackFilter.Q.value = 0.7;
      crackEnvelope.gain.setValueAtTime(0.0001, startTime);
      crackEnvelope.gain.exponentialRampToValueAtTime(volume * 0.42, startTime + 0.025);
      crackEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.2);
      crack.connect(crackFilter);
      crackFilter.connect(crackEnvelope);
      crackEnvelope.connect(audioContext.destination);
      crack.start(startTime);
      crack.stop(startTime + 2.25);

      const rumble = audioContext.createOscillator();
      const rumbleFilter = audioContext.createBiquadFilter();
      const rumbleEnvelope = audioContext.createGain();
      rumble.type = "sine";
      rumble.frequency.setValueAtTime(48, startTime + 0.04);
      rumble.frequency.exponentialRampToValueAtTime(27, startTime + 2.7);
      rumbleFilter.type = "lowpass";
      rumbleFilter.frequency.value = 100;
      rumbleEnvelope.gain.setValueAtTime(0.0001, startTime);
      rumbleEnvelope.gain.exponentialRampToValueAtTime(volume * 0.34, startTime + 0.12);
      rumbleEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.8);
      rumble.connect(rumbleFilter);
      rumbleFilter.connect(rumbleEnvelope);
      rumbleEnvelope.connect(audioContext.destination);
      rumble.start(startTime);
      rumble.stop(startTime + 2.85);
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
