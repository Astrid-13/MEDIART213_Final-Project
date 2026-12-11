const quizQuestions = {
  'greetings-quiz': ['Ross', 'Before you explore, which three things did you learn on our tour?', 'Monica is my sister, Joey plays foosball, and Phoebe sings at Central Perk.', 'Rachel is my sister, Chandler plays the guitar, and Phoebe works at Central Perk.', 'Phoebe is my sister, Joey works in fashion, and Rachel sings at Central Perk.'],
  'coffee-trivia': ['Gunther', 'What’s the name of the coffeehouse where I work?', 'Central Perk', 'Central Park', 'The Coffee Bean'],
  'pastry-trivia': ['Rachel', 'What did I make for Thanksgiving that accidentally had beef in it?', 'A trifle', 'A pie', 'A cheesecake'],
  'seat-trivia': ['Phoebe', 'What song do I like to perform here?', 'Smelly Cat', 'Soft Kitty', 'Little Black Dress'],
  'perk-chair-quiz': ['Ross', 'What word did I use for a state of total awareness?', 'Unagi', 'Wasabi', 'Origami'],
  'blinds-quiz': ['Rachel', 'Who did I split a cheesecake with after it was delivered to the wrong apartment?', 'Chandler', 'Ross', 'Monica'],
  'hall-light-quiz': ['Ross', 'What did I shout while we were moving the sofa?', 'Pivot!', 'Slide!', 'Lift!'],
  'flowers-quiz': ['Monica', 'What do I do for a living?', 'I’m a chef', 'I’m a designer', 'I’m a singer'],
  'pans-quiz': ['Monica', 'What did I make in batches to get over my breakup with Richard?', 'Jam', 'Pickles', 'Pasta sauce'],
  'lamp-quiz': ['Ross', 'How many pages was Rachel’s letter, front and back?', '18', '12', '24'],
  'cabinet-quiz': ['Joey', 'What’s my character’s name on Days of Our Lives?', 'Drake Ramoray', 'Richard Burke', 'Mike Hannigan'],
  'darts-quiz': ['Chandler', 'What game table do Joey and I keep in our apartment?', 'A foosball table', 'A pool table', 'A ping-pong table'],
  'books-quiz': ['Joey', 'What’s the name of my stuffed penguin?', 'Hugsy', 'Waddles', 'Pingu'],
  'cafe-books-quiz': ['Rachel', 'Which Stephen King novel did Joey hide in the freezer?', 'The Shining', 'Little Women', 'Jurassic Park'],
  'radiator-quiz': ['Monica', 'Who finally turned off the heat when my radiator knob broke?', 'Joey', 'Ross', 'Chandler'],
  'fruit-quiz': ['Ross', 'What was the name of my pet monkey?', 'Marcel', 'Maurice', 'Murray'],
  'microwave-quiz': ['Joey', 'What kind of sandwich did I protect on the police ride-along?', 'A meatball sub', 'A grilled cheese', 'A BLT'],
  'gloves-quiz': ['Chandler', 'What’s my middle name?', 'Muriel', 'Marcel', 'Matthew'],
  'christmas-gifts-quiz': ['Ross', 'What costume did I wear to teach Ben about Hanukkah?', 'An armadillo', 'A penguin', 'A reindeer'],
  'christmas-wreath-quiz': ['Ross', 'Who dressed as Santa when I showed up as the Holiday Armadillo?', 'Chandler', 'Joey', 'Gunther'],
  'thanksgiving-pie-quiz': ['Joey', 'What did I borrow from Phoebe so I could finish a whole Thanksgiving turkey?', 'Her maternity pants', 'Her apron', 'Her oven mitts'],
  'microphone-quiz': ['Phoebe', 'What did the producers change in my “Smelly Cat” music video?', 'They dubbed my singing voice', 'They changed the song title', 'They replaced my guitar with a piano'],
  'hall-sconce-quiz': ['Monica', 'Who was the superintendent of our apartment building?', 'Mr. Treeger', 'Mr. Heckles', 'Mr. Zelner'],
  'cupboard-quiz': ['Rachel', 'Which fashion brand did I work for after Bloomingdale’s?', 'Ralph Lauren', 'Calvin Klein', 'Donna Karan'],
  'bar-stools-quiz': ['Chandler', 'What did Joey and I get in exchange for our entertainment unit?', 'A canoe', 'An exercise bike', 'A pinball machine'],
  'halloween-pumpkin-quiz': ['Chandler', 'What costume did Monica get me for Halloween?', 'A pink bunny', 'A black cat', 'A ghost'],
  'stage-stool-quiz': ['Phoebe', 'What fake name do I often use?', 'Regina Phalange', 'Ursula Buffay', 'Amanda Buffamonteezi'],
  'cafe-flowers-quiz': ['Phoebe', 'Who did I marry outside Central Perk in the snow?', 'Mike', 'David', 'Gary'],
  'cafe-lamp-quiz': ['Rachel', 'Who was I supposed to marry before I ran to Central Perk in my wedding dress?', 'Barry', 'Paolo', 'Joshua'],
  'banister-quiz': ['Joey', 'Who did I help practice ballroom dancing on the roof?', 'Mr. Treeger', 'Mr. Heckles', 'Gunther'],
  'apartment-art-quiz': ['Phoebe', 'What did I name the artwork with a woman reaching out of the frame?', 'Gladys', 'Regina', 'Ursula'],
  'kitchen-mugs-quiz': ['Monica', 'Where did Phoebe’s grandmother get her secret chocolate chip cookie recipe?', 'A Nestlé Toll House package', 'A handwritten family cookbook', 'A bakery in Paris'],
  'dining-chair-quiz': ['Monica', 'What was the trophy Ross and I competed for in our Thanksgiving football game?', 'The Geller Cup', 'The Turkey Bowl', 'The Central Perk Cup'],
  'wall-masks-quiz': ['Joey', 'Who did I dress up as at Monica’s Halloween party?', 'Chandler', 'Ross', 'Gunther'],
  'framed-print-quiz': ['Joey', 'What fake name did I use when telling my backpacking story?', 'Ken Adams', 'Drake Ramoray', 'Vic Ferrari'],
  'island-shelf-quiz': ['Joey', 'What did I do after Chandler hid my underwear?', 'I put on all his clothes', 'I hid his shoes', 'I switched our bedroom doors'],
};
for (const [id, question] of Object.entries(quizQuestions)) {
  question.edition = ['christmas', 'thanksgiving', 'halloween'].find((edition) => id.startsWith(edition)) || 'classic';
}

quizQuestions['coffee-trivia'].pinnedMiddle = 'Central Park';

const holidayQuizzes = {
  christmas: {
    monica: [['christmas-gifts-quiz', 'Wrapped gifts', rect(455, 199, 498, 230)]],
    hall: [['christmas-wreath-quiz', 'Garland above the stairs', rect(289, 32, 455, 63)]],
  },
  thanksgiving: { perk: [['thanksgiving-pie-quiz', 'Autumn treats', rect(301, 263, 339, 290)]] },
  halloween: { hall: [['halloween-pumpkin-quiz', 'Hallway pumpkin lantern', rect(502, 285, 560, 345)]] },
};

const posterSets = [
  { name: 'The Six in Blue', asset: 'poster-1.jpg', columns: 6, pieces: ['hall-light-quiz', 'lamp-quiz', 'cabinet-quiz', 'books-quiz', 'gloves-quiz', 'christmas-wreath-quiz'] },
  { name: 'The Dessert Lineup', asset: 'poster-2.jpg', columns: 6, pieces: ['coffee-trivia', 'seat-trivia', 'blinds-quiz', 'flowers-quiz', 'darts-quiz', 'christmas-gifts-quiz'] },
  { name: 'Room for Six', asset: 'poster-3.jpg', columns: 3, pieces: ['pastry-trivia', 'perk-chair-quiz', 'pans-quiz', 'apartment-contest', 'thanksgiving-pie-quiz', 'halloween-pumpkin-quiz'] },
  { name: 'A Seat at Central Perk', asset: 'poster-4.jpg', columns: 3, pieces: ['cafe-books-quiz', 'microphone-quiz', 'stage-stool-quiz', 'cafe-flowers-quiz', 'cafe-lamp-quiz', 'hall-sconce-quiz'] },
  { name: 'Around Monica’s Table', asset: 'poster-5.jpg', columns: 3, pieces: ['apartment-art-quiz', 'kitchen-mugs-quiz', 'dining-chair-quiz', 'fruit-quiz', 'cupboard-quiz', 'radiator-quiz'] },
  { name: 'Christmas at Monica’s', asset: 'poster-6.jpg', columns: 3, pieces: ['wall-masks-quiz', 'framed-print-quiz', 'island-shelf-quiz', 'banister-quiz', 'microwave-quiz', 'bar-stools-quiz'] },
];

const contestQuestions = [
  [50.54, ['Ross', 'Which sight is Monica’s biggest pet peeve?', 'Animals wearing people clothes', 'Mismatched socks', 'Dirty windows']],
  [64.60, ['Ross', 'Which famous dancer scares Chandler?', 'Michael Flatley', 'Gene Kelly', 'Fred Astaire']],
  [92.25, ['Ross', 'What was the name of the Gellers’ grandmother whose funeral the guys attended?', 'Althea', 'Lillian', 'Judy']],
  [119.54, ['Ross', 'What name is on Chandler’s TV Guide label?', 'Ms. Chanandler Bong', 'Mr. Chandler Bing', 'Mr. Charles Bing']],
  [165.55, ['Ross', 'What is the name of Chandler’s dad’s Las Vegas show?', 'Viva Las Gaygas', 'Vegas After Dark', 'Viva Las Vegas']],
  [206.76, ['Ross', 'What nickname did Monica have as a field hockey goalie?', 'Big Fat Goalie', 'The Wall', 'Goalie Geller']],
  [213.86, ['Ross', 'What movie does Rachel claim is her favorite?', 'Dangerous Liaisons', 'The Godfather', 'Pretty Woman']],
  [217.13, ['Ross', 'What movie is actually Rachel’s favorite?', 'Weekend at Bernie’s', 'Ghost', 'Die Hard']],
  [224.56, ['Ross', 'Where did Monica get the pencil stuck?', 'Her ear', 'Her nose', 'Her finger']],
  [241.00, ['Ross', 'How many towel categories does Monica have?', '11', '7', '16']],
  [271.47, ['Ross', 'What is Joey’s favorite food?', 'Sandwiches', 'Pizza', 'Pasta']],
  [275.96, ['Ross', 'How old was Chandler when he first touched a breast?', '19', '14', '22']],
  [282.63, ['Ross', 'What was the name of Joey’s imaginary friend?', 'Maurice', 'Hugsy', 'Ken Adams']],
  [284.57, ['Ross', 'What did Joey’s imaginary friend do for a living?', 'Space cowboy', 'Astronaut', 'Race car driver']],
  [289.39, ['Ross', 'What is Chandler’s actual line of work?', 'Statistical analysis and data reconfiguration', 'Transponster', 'Advertising']],
];

let feedbackAudio;
function correctChime() {
  try {
    feedbackAudio ||= new AudioContext();
    feedbackAudio.resume().catch(() => {});
    const t = feedbackAudio.currentTime;
    [440, 587, 740].forEach((frequency, i) => {
      const note = feedbackAudio.createOscillator();
      const level = feedbackAudio.createGain();
      const start = t + i * .055;
      note.frequency.value = frequency;
      level.gain.setValueAtTime(.071, start);
      level.gain.exponentialRampToValueAtTime(.005, start + .12);
      level.gain.exponentialRampToValueAtTime(.0001, start + .19);
      note.connect(level).connect(feedbackAudio.destination);
      note.start(start);
      note.stop(start + .20);
    });
  } catch { /* Visual feedback is always available. */ }
}

function shuffleAnswers(answers) {
  const ordered = [...answers];
  for (let i = ordered.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  }
  return ordered;
}

function characterQuestion(question, onAnswer, progress = '') {
  const [name, prompt, correct, ...wrong] = question;
  const heading = document.createElement('div');
  heading.className = 'quiz-speaker';
  const portrait = new Image();
  portrait.src = 'media/portraits/' + name.toLowerCase() + '.jpg';
  portrait.alt = '';
  heading.append(portrait, paragraph(name));
  const answers = document.createElement('div');
  answers.className = 'quiz-answers';
  const choices = [correct, ...wrong];
  const pinned = question.pinnedMiddle;
  const options = shuffleAnswers(pinned ? choices.filter((choice) => choice !== pinned) : choices);
  if (pinned) options.splice(1, 0, pinned);
  for (const answer of options) {
    answers.append(actionButton(answer, () => {
      if (answer === correct) correctChime();
      else interfaceSound('tap');
      onAnswer(answer === correct, correct);
    }));
  }
  return [heading, ...(progress ? [paragraph(progress)] : []), paragraph(prompt), answers];
}

function showTrivia(id) {
  const question = quizQuestions[id];
  openPanel('A little trivia', characterQuestion(question, (correct, answer) => {
    const wasComplete = id === 'greetings-quiz' && hasCompletedExperience();
    if (!viewerId && id === 'greetings-quiz') save('guest-greetings-completed', true);
    else discover(id);
    if (id === 'greetings-quiz') {
      if (!wasComplete && hasCompletedExperience()) {
        endGuide();
        return showCreatorFinale();
      }
      const message = paragraph(correct ? 'You got it!' : 'The answer is ' + answer);
      const explore = actionButton('Keep exploring', () => {
        endGuide();
        panel.close();
      });
      return openPanel('Greetings complete', [message, ...(viewer ? [] : [
        paragraph('Sign in or create an account in this browser to add this quiz to your progress.'),
        actionButton('Open profile', showProfile),
      ]), explore]);
    }
    if (correct) {
      if (!viewer) return openPanel('Correct!', [paragraph('Sign in to collect this poster piece.'),
        actionButton('Open profile', showProfile), actionButton('Keep exploring', () => panel.close())]);
      return earnPiece(id);
    }
    openPanel('A little trivia', [paragraph('The answer is ' + answer + '.'),
      actionButton('Try again', () => showTrivia(id))]);
  }));
}

function collectPosterPiece(id) {
  const previous = read('pieces', []);
  const poster = posterSets.find((set) => set.pieces.includes(id));
  const alreadyCollected = previous.includes(id);
  if (!alreadyCollected) save('pieces', [...previous, id]);
  const complete = !alreadyCollected && poster.pieces.every((piece) => piece === id || previous.includes(piece));
  return { poster, complete, alreadyCollected };
}

function earnPiece(id) {
  if (!viewer) return askToSignIn('Poster collection', 'save poster pieces');
  const { poster, complete, alreadyCollected } = collectPosterPiece(id);
  showPosterResult(poster, { complete, piece: alreadyCollected ? '' : id, alreadyCollected });
}
