let guideState = '';
let welcomed = false;
let pair = 'roommates';
let guideTour = 0;
let guideSkip = false;

function guideArrival(room) {
  const guide = $('guide');
  guide.hidden = true;
  clearGuideSpotlight();
  if (room === 'perk' && guideState === 'start-tour') {
    beginGuide(false);
  } else if (room === 'perk' && !welcomed) {
    welcomed = true;
    welcomeGuide();
  } else if (room === 'hall' && guideState === 'building') {
    guideBubble('Monica', 'Hi! Are you a new neighbor?', [
      ['I am. I’m ' + (read('name', '').trim() || 'your new neighbor'), () => {
        guideState = 'monica';
        guideBubble('Monica', 'Come in. I’ll show you around.', [['Visit Monica', () => goTo('monica')]]);
      }],
    ]);
  } else if (room === 'hall' && guideState === 'monica') {
    guideBubble('Monica', 'Come on in. We’re on the right.', [['Visit Monica & Rachel', () => goTo('monica')]]);
  } else if (room === 'hall' && guideState === 'across') {
    const livesWithChandler = pair === 'later';
    guideBubble('Monica', livesWithChandler ? 'Joey’s place is the door across from ours.' : 'Joey’s place is the door across from mine.', [
      [livesWithChandler ? 'Visit the other apartment' : 'Visit Joey & Chandler', () => goTo('joey')],
    ]);
  } else if (room === 'monica' && guideState === 'monica') {
    meetMonica();
  } else if (room === 'joey' && guideState === 'across') {
    meetJoey();
  } else if (room === 'hall' && guideState === 'performance') {
    guideBubble('Monica', 'Phoebe’s about to sing at Central Perk. Come with us?', [
      ['Back to Central Perk', () => goTo('perk')],
    ]);
  } else if (room === 'perk' && guideState === 'performance') {
    guideBubble('Phoebe', '♪ Smelly Cat… ♪ Oh, hi! You got here just in time.', [
      ['Say hello', meetRoss],
    ]);
  } else if (room === 'perk' && guideState === 'greetings-finale') {
    guideBubble('Ross', 'One quick question before you go.', [['Answer Ross', finishGreetings]]);
  }
}

function guideBubble(name, line, choices) {
  const guide = $('guide');
  const portrait = $('guide-portrait');
  portrait.src = 'media/portraits/' + name.toLowerCase() + '.jpg';
  $('guide-name').textContent = name;
  const dialogue = $('guide-line');
  dialogue.textContent = line;
  dialogue.getAnimations().forEach((animation) => animation.cancel());
  if (!reducedMotion.matches) {
    dialogue.animate([{ clipPath: 'inset(0 100% 0 0)', opacity: .4 }, { clipPath: 'inset(0)', opacity: 1 }],
      { duration: Math.min(540, line.length * 11), easing: 'steps(14, end)' });
  }
  $('guide-choices').replaceChildren(...choices.map(([label, action]) => actionButton(label, action)));
  $('guide-skip').hidden = guideSkip;
  guide.hidden = false;
}

function clearGuideSpotlight() {
  document.querySelectorAll('.guide-spotlight').forEach((element) => element.classList.remove('guide-spotlight'));
  $('guide-shade').hidden = true;
}

function endGuide() {
  guideState = 'free';
  $('guide').hidden = true;
  clearGuideSpotlight();
  save('boarding', true);
}

function welcomeGuide() {
  guideSkip = false;
  guideBubble('Gunther', 'Hi. How can I help you?', [
    ['It’s my first time here', () => beginGuide(false)],
    ['Give me a quick refresher', () => beginGuide(true)],
    ['I’m just here to look around', endGuide],
  ]);
  const firstChoice = $('guide-choices').firstElementChild;
  const hint = document.createElement('small');
  hint.textContent = 'If you are new to this website';
  hint.className = 'guide-first-hint';
  firstChoice.append(hint);
}

function beginGuide(refresher) {
  guideState = refresher ? 'refresher' : 'tour';
  guideTour = 0;
  showHudStep();
}

function showHudStep() {
  const steps = [
    ['sound', 'That switch controls the music.'],
    ['menu', 'The menu has the map, Holiday Editions, and your poster collection.'],
    ['profile', 'Your profile is where you can pick a look and keep track of what you find.'],
  ];
  clearGuideSpotlight();
  const step = steps[guideTour++];
  if (!step) {
    guideBubble('Gunther', 'Have a look around. Try interacting with the objects.', [
      [guideState === 'refresher' ? 'Thanks, I’ll take it from here' : 'Where is everyone?', guideState === 'refresher' ? endGuide : pointToBuilding],
    ]);
    return;
  }
  const [id, text] = step;
  $(id).classList.add('guide-spotlight');
  $('guide-shade').hidden = false;
  guideBubble('Gunther', text, [['Next', showHudStep]]);
}

function pointToBuilding() {
  guideState = 'building';
  guideBubble('Gunther', 'Try the apartment building. Head out through that door.', [
    ['Go to the apartment building', showNYCTransition],
  ]);
}

function meetMonica() {
  guideBubble('Monica', 'Make yourself comfortable. Well, except on the good cushions.', [
    ['Do you live here alone?', () => introduceRoommate(false)],
    ['Are you living with Rachel?', () => introduceRoommate(false)],
    ['Aren’t you living with Chandler?', () => introduceRoommate(true)],
  ]);
}

function introduceRoommate(later) {
  pair = later ? 'later' : 'roommates';
  guideBubble('Monica', later ? 'Chandler and I moved in together after Rachel moved out.' : 'Rachel and I have been roommates for quite a while.',
    [['Continue', () => guideBubble(later ? 'Chandler' : 'Rachel', later
      ? 'Hey, Mon. Did I miss the part where we made a new friend?'
      : 'Hey, Mon. Who’s our new friend?', [
      ['Nice to meet you', () => {
        guideState = 'across';
        guideBubble('Monica', 'Have you met Joey? He’s across the hall.', [['Meet Joey', () => goTo('hall')]]);
      }],
    ])]]);
}

function meetJoey() {
  const roommate = pair === 'later' ? 'Rachel' : 'Chandler';
  guideBubble('Joey', 'Hey. How you doin’? You want to see the foosball table?', [
    ['Say hi', () => guideBubble(roommate, roommate === 'Rachel'
      ? 'Hey, I’m Rachel. I work in fashion.'
      : 'Could our side of the hall BE any more welcoming?', [
      ['Nice to meet you', () => {
        guideState = 'performance';
        guideBubble('Joey', 'Come on, let’s catch Phoebe’s set.', [['Head to the hallway', () => goTo('hall')]]);
      }],
    ])],
  ]);
}

function meetRoss() {
  guideBubble('Ross', 'Hi, I’m Ross. Monica’s older brother.', [
    ['You’ve had a crush on Rachel forever', () => guideBubble('Ross', 'Shh. She might hear you.', [['Explore', finishGreetings]])],
    ['Aren’t you and Rachel together?', () => guideBubble('Rachel', 'We are. Isn’t he sweet?', [
      ['Continue', () => guideBubble('Ross', 'Oh, sweetie, you’re the best.', [['Explore', finishGreetings]])],
    ])],
    ['Didn’t you used to go out with Rachel?', () => guideBubble('Rachel', 'Trust me. You don’t want to ask.', [
      ['Continue', () => guideBubble('Ross', 'WE WERE ON A BREAK!', [['Explore', finishGreetings]])],
    ])],
  ]);
}

function finishGreetings() {
  guideState = 'greetings-finale';
  showTrivia('greetings-quiz');
}

function startFullGuide() {
  panel.close();
  welcomed = true;
  pair = 'roommates';
  guideSkip = false;
  if (current === 'perk') beginGuide(false);
  else {
    guideState = 'start-tour';
    goTo('perk');
  }
}

function showSiteGuide(fromOpening = false) {
  const overview = paragraph('Welcome to this interactive visit in the world of F·R·I·E·N·D·S~ where you are the 7th Friend!');
  const farewell = paragraph('Enjoy your day in New York ~');
  overview.className = farewell.className = 'guide-emphasis';
  const topics = [
    ['🗺️ Explore the rooms', 'Start at Central Perk, then head to the apartments. Use Map to jump back to any room and Holiday Editions to explore its seasonal details.'],
    ['🖼️ Find memories and posters', 'Click or drag objects to reveal clips and questions. Sign in to collect poster pieces. Profile tracks memories and overall progress.', 'Find the living room table in Monica and Rachel’s apartment to play the apartment contest. Choose an answer each time the video pauses after Ross’s question.'],
    ['☕ Make it yours', 'Use Profile to customize your avatar. Sign in to post on the Central Perk Community Board or like, save and comment on clips.'],
  ];
  const list = document.createElement('div');
  list.className = 'site-guide-topics';
  for (const [title, ...instructions] of topics) {
    const topic = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = title;
    topic.append(heading, paragraph(instructions[0]));
    if (instructions[1]) {
      const note = paragraph(instructions[1]);
      note.className = 'guide-aside';
      topic.append(note);
    }
    list.append(topic);
  }
  const sections = [overview, list];
  if (fromOpening) {
    const credits = document.createElement('h3');
    credits.textContent = 'Credits';
    openPanel('Notice', [...sections, credits, ...projectCredits(), farewell,
      actionButton('Got it', () => panel.close())]);
    const subtitle = document.createElement('small');
    subtitle.textContent = '[If you are new to this website]';
    $('panel-title').append(subtitle);
    panel.dataset.view = 'opening-notice';
    interfaceSound('paper');
  } else {
    openPanel('Guide', [...sections, farewell, actionButton('Take the full character tour', startFullGuide), actionButton('Back to map', showMap)]);
  }
}

function bindGuide() {
  $('opening-guide').addEventListener('click', () => showSiteGuide(true));
  $('guide-skip').addEventListener('click', endGuide);
}
