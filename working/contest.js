function attachApartmentContest(player, region) {
  let index = 0;
  let score = 0;
  let waiting = false;
  let frame;
  const events = new AbortController();
  const on = (type, listener) => player.addEventListener(type, listener, { signal: events.signal });

  function checkCue() {
    const cue = contestQuestions[index];
    if (!cue || waiting || player.seeking || player.currentTime < cue[0]) return;
    waiting = true;
    player.pause();
    player.currentTime = cue[0];
    player.controls = false;
    region.classList.add('contest-prompt');
    region.replaceChildren(...characterQuestion(cue[1], (correct) => {
      if (!waiting || events.signal.aborted) return;
      waiting = false;
      index += 1;
      score += Number(correct);
      region.classList.remove('contest-prompt');
      region.replaceChildren();
      player.controls = true;
      player.play().catch(() => {});
    }, (index + 1) + ' / ' + contestQuestions.length));
    region.querySelector('button').focus({ preventScroll: true });
    region.scrollIntoView({ block: 'nearest' });
  }

  function stopTracking() {
    if (frame === undefined) return;
    if (player.cancelVideoFrameCallback) player.cancelVideoFrameCallback(frame);
    else cancelAnimationFrame(frame);
    frame = undefined;
  }

  function track() {
    frame = undefined;
    checkCue();
    if (player.paused || index === contestQuestions.length) return;
    frame = player.requestVideoFrameCallback
      ? player.requestVideoFrameCallback(track) : requestAnimationFrame(track);
  }

  on('playing', () => {
    if (waiting) player.pause();
    else {
      stopTracking();
      track();
    }
  });
  on('pause', stopTracking);
  on('timeupdate', checkCue);
  on('seeked', checkCue);
  on('ended', () => {
    checkCue();
    if (waiting || index !== contestQuestions.length) return;
    const roundSummary = 'Round complete. You got ' + score + ' of ' + contestQuestions.length + '.';
    if (viewer) {
      const { poster, complete, alreadyCollected } = collectPosterPiece('apartment-contest');
      if (!alreadyCollected) {
        $('clip-panel').close();
        return showPosterResult(poster, { complete, piece: 'apartment-contest', recap: roundSummary });
      }
    }
    region.prepend(paragraph(roundSummary));
    region.append(actionButton(viewer ? 'See your posters' : 'Sign in to collect the reward', () => {
      $('clip-panel').close();
      showCollection();
    }));
  });
  return () => {
    events.abort();
    stopTracking();
    player.controls = true;
    region.classList.remove('contest-prompt');
  };
}
