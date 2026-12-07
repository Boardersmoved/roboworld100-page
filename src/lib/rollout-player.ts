function timecode(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(part => String(part).padStart(2, "0")).join(":");
}

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

export function mountRolloutPlayer(root: HTMLElement) {
  const transport = root.querySelector<HTMLElement>("[data-transport]")!;
  const play = transport.querySelector<HTMLButtonElement>("[data-play]")!;
  const timeline = transport.querySelector<HTMLInputElement>("[data-seek]")!;
  const time = transport.querySelector<HTMLElement>("[data-time]")!;
  const rate = transport.querySelector<HTMLSelectElement>("[data-rate]")!;
  const status = transport.querySelector<HTMLElement>("[data-playback-status]")!;

  const cases = [...root.querySelectorAll<HTMLElement>("[data-rollout]")].map(panel => {
    const videos = [...panel.querySelectorAll("video")];
    const reference = panel.querySelector<HTMLVideoElement>("[data-reference]")!;
    const followers = videos.filter(video => video !== reference);
    const caseTime = panel.querySelector<HTMLElement>("[data-case-time]")!;
    const fps = Number(panel.dataset.fps), duration = Number(panel.dataset.duration);
    let intent = false;
    let state: "idle" | "starting" | "playing" | "buffering" = "idle";
    let frame = 0;
    let seekFrame = 0;
    let attempt = 0;
    let speed = 1;
    let message = "";
    let target: number | undefined;

    const elapsed = () => target ?? clamp(reference.currentTime, duration);
    const snap = (seconds: number) => clamp(Math.round(seconds * fps) / fps, duration);
    const hasFrame = (video: HTMLVideoElement) => video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !video.seeking;

    function paint() {
      const current = elapsed();
      const centiseconds = Math.round(current * 100);
      const preciseTime = `${timecode(Math.floor(centiseconds / 100))}.${String(centiseconds % 100).padStart(2, "0")}`;
      if (caseTime.textContent !== preciseTime) caseTime.textContent = preciseTime;
      if (active?.panel !== panel || panel.hidden) return;
      timeline.max = String(duration);
      timeline.value = String(current);
      timeline.setAttribute("aria-valuetext", `${current.toFixed(2)} of ${duration.toFixed(2)} seconds`);
      const timeLabel = `${timecode(current >= duration ? Math.round(duration) : Math.floor(current))} / ${timecode(Math.round(duration))}`;
      if (time.textContent !== timeLabel) time.textContent = timeLabel;
      play.textContent = intent ? "Pause" : "Play";
      rate.value = String(speed);
      if (status.textContent !== message) status.textContent = message;
      status.hidden = !message;
    }

    function stopPlayback() {
      attempt += 1;
      cancelAnimationFrame(frame);
      videos.forEach(video => video.pause());
    }

    function pause() {
      intent = false;
      state = "idle";
      if (message === "Buffering synchronized views…") message = "";
      stopPlayback();
      paint();
    }

    function setPosition(video: HTMLVideoElement, seconds: number) {
      if (video.preload === "none") video.preload = "metadata";
      if (Math.abs(video.currentTime - seconds) > .001) video.currentTime = seconds;
    }

    function settle() {
      if (seekFrame || !videos.every(hasFrame)) return;
      target = undefined;
      if (intent && state === "buffering" && videos.every(video => video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA)) startPlayback();
      paint();
    }

    function seek(seconds: number) {
      target = snap(seconds);
      if (!seekFrame) {
        stopPlayback();
        state = intent ? "buffering" : "idle";
        seekFrame = requestAnimationFrame(() => {
          seekFrame = 0;
          const seconds = target!;
          videos.forEach(video => setPosition(video, seconds));
          if (seconds >= duration) pause();
          settle();
        });
      }
      paint();
    }

    function tick() {
      if (state !== "playing") return;
      if (reference.ended) { pause(); return; }
      if (videos.some(video => !video.seeking && !video.ended && video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA)) {
        seek(reference.currentTime);
        message = "Buffering synchronized views…";
        paint();
        return;
      }
      for (const video of followers) {
        if (!hasFrame(video) || video.ended) continue;
        const drift = reference.currentTime - video.currentTime;
        if (Math.abs(drift) > 1 / fps) setPosition(video, reference.currentTime);
        else video.playbackRate = speed + (Math.abs(drift) < .006 ? 0 : Math.max(-.03, Math.min(.03, drift * 1.6)));
      }
      paint();
      frame = requestAnimationFrame(tick);
    }

    function startPlayback() {
      state = "starting";
      message = "";
      const request = ++attempt;
      const current = elapsed();
      followers.forEach(video => {
        if (Math.abs(video.currentTime - current) > 1 / fps) setPosition(video, current);
      });
      const starts = videos.map(video => {
        video.preload = "auto";
        video.playbackRate = speed;
        return video.play();
      });
      paint();
      void Promise.all(starts).then(() => {
        if (request !== attempt) return;
        state = "playing";
        target = undefined;
        tick();
      }).catch(() => {
        if (request !== attempt) return;
        message = "A recording could not play. Try Play again or reload the page.";
        pause();
      });
    }

    function toggle() {
      if (intent) { pause(); return; }
      intent = true;
      if (reference.ended || elapsed() >= duration) seek(0);
      if (seekFrame) {
        state = "buffering";
        videos.forEach(video => { video.preload = "auto"; });
        return;
      }
      startPlayback();
    }

    reference.addEventListener("ended", () => { if (!seekFrame && target === undefined) pause(); });
    for (const video of videos) {
      for (const event of ["seeked", "loadeddata", "canplay"]) video.addEventListener(event, settle);
    }

    function setRate(value: number) {
      speed = value;
      videos.forEach(video => { video.playbackRate = value; });
      paint();
    }
    return { panel, paint, pause, seek, toggle, setRate };
  });

  let active = cases.find(item => !item.panel.hidden) ?? cases[0];
  function updateTransport() {
    active.panel.querySelector("[data-transport-anchor]")!.append(transport);
    timeline.setAttribute("aria-controls", active.panel.querySelector("[data-videos]")!.id);
    active.paint();
  }
  root.addEventListener("panelchange", event => {
    const next = cases.find(item => item.panel === (event as CustomEvent<HTMLElement>).detail);
    if (!next || next === active) return;
    active.pause();
    active = next;
    updateTransport();
  });
  play.addEventListener("click", () => active.toggle());
  timeline.addEventListener("input", () => active.seek(timeline.valueAsNumber));
  rate.addEventListener("change", () => active.setRate(Number(rate.value)));
  transport.querySelector("[data-restart]")!.addEventListener("click", () => active.seek(0));
  document.addEventListener("visibilitychange", () => { if (document.hidden) cases.forEach(item => item.pause()); });
  window.addEventListener("pagehide", () => cases.forEach(item => item.pause()));
  updateTransport();
  transport.hidden = false;
}
