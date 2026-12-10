const skinColors = { fair: '#f3c9ac', golden: '#c99261', deep: '#795040' };
const hairstyles = {
  women: {
    layers: ['Layered bob', '#8a5633', 'M39 81Q24 26 59 24Q96 19 93 80L79 102L83 59Q62 60 55 42Q51 55 42 60L48 100Z'],
    waves: ['Long waves', '#bb8448', 'M40 53Q33 19 64 23Q96 23 92 58Q104 76 91 95Q102 110 89 119L76 110Q92 77 82 56Q63 56 58 41Q47 47 47 61Q37 87 50 116L32 120Q22 107 36 87Q23 65 40 53Z'],
    updo: ['Clipped updo', '#382526', 'M40 64Q31 43 45 33Q39 23 51 21Q66 6 78 24L80 31Q96 42 86 67L79 48Q63 53 49 44Z'],
    curls: ['Short curls', '#241d20', 'M39 74Q23 66 30 51Q24 42 36 35Q31 23 47 23Q53 12 67 21Q81 13 88 27Q104 33 95 45Q104 65 86 77L82 49Q74 53 65 45Q56 52 46 47Z'],
  },
  men: {
    side: ['Side part', '#49332d', 'M41 64Q27 27 59 24Q95 19 91 59L83 63L81 47Q69 46 59 38Q53 50 45 49Z'],
    swept: ['Swept back', '#252025', 'M39 67Q31 43 41 32L35 29L57 25L53 19Q89 16 93 37L87 64L81 52L82 42Q60 49 49 41L44 64Z'],
    crop: ['Short crop', '#352825', 'M40 62Q33 38 46 29Q64 20 82 30Q93 39 88 61L82 57L80 43L47 43L45 60Z'],
    curls: ['Short curls', '#251d1e', 'M40 65Q28 59 35 48Q28 35 44 34Q40 22 54 25Q60 17 72 24Q85 20 92 36Q102 43 90 58L84 62L81 45Q71 50 66 43Q54 50 47 43Z'],
  },
};

const outfits = {
  women: {
    bridal: ['Rachel · Wedding dress', '<path fill="#f7efe2" d="M45 96L53 91L64 102L76 91L84 96L79 127Q98 174 111 224Q64 241 16 224Q28 172 49 127Z"/><path fill="none" stroke="#cebbad" d="M49 126Q64 136 79 126M51 140L38 220M75 140L94 220"/><path fill="#fff9eb" d="M52 95L64 104L77 95L70 119H59Z"/>'],
    pink: ['Rachel · Pink bridesmaid dress', '<circle fill="#dc759e" cx="43" cy="103" r="13"/><circle fill="#dc759e" cx="85" cy="103" r="13"/><path fill="#d86693" d="M45 101Q64 114 83 101L77 133Q97 154 105 195Q64 211 23 195Q30 155 50 132Z"/><path fill="#e5dcea" d="M64 114L48 106L48 120L64 116L81 121L80 106Z"/><path fill="none" stroke="#a64b71" d="M51 139L41 195M76 139L90 195"/>'],
    plaid: ['Rachel · Plaid mini & knee socks', '<path fill="#f4efec" d="M47 91H80L94 103L98 145L89 150L81 119L79 135H49L47 118L40 151L30 146L34 104Z"/><path fill="#777e82" d="M48 132H80L91 173H36Z"/><path stroke="#c4b7b2" d="M41 155H85M39 165H89M53 135L48 173M69 135L72 173M77 136L83 172"/><path fill="#f2ece3" d="M45 184H60L58 222H43ZM68 184H83L85 222H70Z"/>'],
    shawl: ['Phoebe · Maxi dress & shawl', '<path fill="#514255" d="M47 94H82L77 131L99 219Q67 233 29 218L50 131Z"/><path fill="#896f8e" d="M44 91Q64 104 82 91L95 109Q85 123 76 143L68 134L77 113L51 116L43 143L33 136L35 110Z"/><path fill="none" stroke="#c4a290" stroke-dasharray="1 6" stroke-width="2" d="M46 160Q80 153 84 174T88 208M39 206Q64 185 78 217"/>'],
  },
  men: {
    bunny: ['Chandler · Pink bunny costume', '<path fill="#d884ab" d="M47 88Q26 85 27 111L26 150Q28 161 41 156L43 141L41 218Q39 229 38 231H60L64 162L68 231H93L85 215L85 146L88 157Q99 161 101 149L100 109Q99 89 81 88Z"/><ellipse fill="#f5d7e5" cx="64" cy="127" rx="21" ry="27"/><path fill="#e39aba" d="M43 32Q18 13 26 5Q45-4 51 28M76 28Q81 6 93 4Q109 6 89 34Z"/><path fill="#f6d7e3" d="M36 14L44 28L41 13ZM90 11L80 28L87 16Z"/>'],
    layers: ['Chandler · Sweater vest & tie', '<path fill="#c4cbd2" d="M47 90H81L96 100L102 149H90L82 116L83 151H45L45 115L37 149H25L32 102Z"/><path fill="#5e403e" d="M47 90L64 112L81 90L84 151H44Z"/><path fill="#976b50" d="M64 99L68 105L64 117L60 105Z"/><path fill="#504c4a" d="M43 150H85L89 222H69L64 163L60 222H39Z"/>'],
    layersJoey: ['Joey · Open plaid flannel', '<path fill="#323f48" d="M46 92H82L96 100L101 150H89L83 122L85 154H43L45 121L39 150H26L32 102Z"/><path fill="#dccfc0" d="M54 92H75L77 152H51Z"/><path fill="none" stroke="#8b6661" stroke-width="2" d="M37 103L31 144M46 100L42 150M85 103L93 148M34 116H51M31 132H50M78 117H95M78 132H99"/><path fill="#546377" d="M43 152H85L89 222H70L64 167L58 222H39Z"/>'],
    ross: ['Ross · Black leather trousers', '<path fill="#57414b" d="M45 91H82L95 102L102 150L89 153L81 118L83 150H45L47 118L38 153L26 149L32 104Z"/><path fill="#302831" d="M45 149H83L89 223H69L64 164L59 223H39Z"/><path stroke="#6e646d" fill="none" d="M46 154L44 219M81 154L85 219"/>'],
  },
};

Object.assign(hairstyles.women, {
  fringe: ['Bob with bangs', '#402c28', 'M37 70Q29 28 58 23Q94 19 92 65L89 90H79L82 47L75 51L70 46L64 53L58 47L51 51L45 47L43 90H33Z'],
  ponytail: ['High ponytail', '#704530', 'M40 60Q33 40 48 31Q70 19 83 35Q105 30 104 49Q104 65 112 80L102 88Q91 66 92 46L85 49L84 58L78 46Q62 44 58 37Q51 50 44 49Z'],
});
Object.assign(hairstyles.men, {
  middle: ['Middle part', '#76513a', 'M42 66Q27 50 42 31Q53 19 64 28Q81 17 91 34Q98 54 86 66L82 48Q71 45 64 35Q59 47 46 50Z'],
  buzz: ['Buzz cut', '#33302d', 'M42 55Q38 34 51 29Q64 24 79 30Q90 39 87 55L83 48L80 38Q64 33 48 38L45 51Z'],
});
Object.assign(outfits.women, {
  apron: ['Rachel · Central Perk apron', '<path fill="#dfd9c7" d="M47 91H80L93 104L88 130L81 115V143H46V115L39 131L32 104Z"/><path fill="#40464e" d="M45 141H83L87 222H68L64 162L59 222H41Z"/><path fill="#353f34" d="M49 126H79L88 180Q65 190 39 180Z"/><path fill="none" stroke="#d2b996" d="M54 149H74V165H54Z"/>'],
  greenDress: ['Monica · Green slip dress', '<path fill="#426953" d="M49 92H54L59 105L70 105L76 92H81L78 131Q90 161 93 195Q63 205 35 195Q39 160 50 131Z"/><path fill="none" stroke="#83a083" d="M53 138L47 192M74 138L81 192"/>'],
  yellowDress: ['Rachel · Yellow floral dress', '<path fill="#dfb65d" d="M46 101Q64 106 82 101L77 132Q89 166 92 199Q63 208 36 199Q41 164 50 132Z"/><path fill="none" stroke="#f8e1a9" stroke-width="3" stroke-linecap="round" d="M56 117h2m15 35h3m-25 15h3m12 17h2m12 8h2m-30 1h2"/>'],
});
Object.assign(outfits.men, {
  referee: ['Joey · Referee shirt', '<path fill="#ece6db" d="M46 92H82L96 104L102 124L89 130L83 115L86 152H42L45 115L38 130L26 124L32 104Z"/><path stroke="#292932" stroke-width="5" d="M53 95L50 151M64 94V152M75 95L79 152M37 104L31 123M91 104L97 125"/><path fill="#313137" d="M42 151H86L90 223H70L64 167L58 223H38Z"/>'],
  racing: ['Chandler · Vintage striped bowling shirt', '<path fill="#80726b" d="M46 90H82L97 104L103 131L90 137L83 116L86 153H42L45 116L38 136L25 130L31 104Z"/><path stroke="#d0ad7f" stroke-width="5" d="M53 94V152M74 94V152"/><path fill="#413a3c" d="M42 153H86L89 222H69L63 165L57 222H40Z"/>'],
  tweed: ['Ross · Tweed blazer', '<path fill="#8c7667" d="M45 91H83L98 101L104 150L92 154L84 117L86 154H42L44 116L37 154L24 150L30 101Z"/><path fill="#ded1be" d="M51 91L65 122L77 91Z"/><path fill="none" stroke="#b3a08e" d="M46 96L42 114L59 120L63 153M82 96L86 114L69 120L65 153"/><path fill="#4b4543" d="M43 153H85L88 222H69L64 165L58 222H40Z"/>'],
});

Object.assign(outfits.women, {
  catwoman: ['Monica · Catwoman', '<path fill="#201c24" d="M47 91H81L93 100L100 151L89 156L80 119L83 150L90 225H69L64 168L58 225H38L45 150L48 119L39 155L28 151L34 102Z"/><path fill="none" stroke="#6d646e" d="M63 94V147M48 155L43 220M82 154L85 220"/><path fill="#201c24" d="M44 39L37 21Q49 21 54 34ZM74 34Q82 21 91 23L84 39Z"/>'],
  supergirl: ['Phoebe · Supergirl', '<path fill="#9e293c" d="M47 90H81L99 180L87 212H41L28 180Z"/><path fill="#315588" d="M47 91H81L94 104L98 144L89 151L80 119L78 140H50L48 119L39 151L30 145L34 104Z"/><path fill="#aa2639" d="M50 137H78L90 173Q65 181 38 173ZM44 190H61L58 230H36L37 224L43 221ZM68 190H84L85 221L92 228V232H69Z"/><path fill="#edbf60" d="M51 112L61 104H69L77 112L65 125Z"/><path fill="none" stroke="#aa2639" stroke-width="2.5" d="M70 109H61L59 113L69 115L66 119H61"/>'],
  halloweenDress: ['Rachel · Halloween party dress', '<path fill="#29252d" d="M48 93L53 93L61 111H69L77 93H82L77 131Q89 162 87 199Q65 205 39 198Q40 164 50 132Z"/><path fill="none" stroke="#82747b" d="M48 132Q65 141 77 132M53 145L48 194M74 145L79 194"/>'],
});
Object.assign(outfits.men, {
  superman: ['Joey · Superman', '<path fill="#a12939" d="M46 90H81L105 203H23Z"/><path fill="#31588b" d="M46 91H83L98 104L103 151L91 155L82 118L84 150L89 220H69L64 167L59 220H39L44 150L46 118L37 155L25 151L31 104Z"/><path fill="#b4293b" d="M44 148H84L79 168L64 174L51 167ZM41 194H59V229H37L37 223ZM69 194H87L89 221L94 227V230H69Z"/><path fill="#e9b648" d="M44 145H84V150H44ZM49 111L58 102H71L80 111L65 127Z"/><path fill="none" stroke="#ab293b" stroke-width="3" d="M71 108H59L57 112L71 116L66 121H61"/>'],
  spudnik: ['Ross · Spud-nik', '<path fill="#79644b" d="M47 89Q15 113 25 171Q33 198 53 199H77Q101 191 106 168Q111 116 82 92Z"/><path fill="#baa27b" d="M51 95Q32 123 36 170Q45 192 56 192H76Q94 181 94 150Q92 115 79 95Z"/><path fill="#d8c7a7" d="M48 197H60L59 225H42ZM70 197H82L87 225H69Z"/><path fill="none" stroke="#baa897" stroke-width="3" d="M31 114L18 87M93 109L108 84M100 140L118 125"/><path fill="none" stroke="#806046" stroke-linecap="round" d="M47 130h3m21 10h4m-25 28h3m26 7h3m1-61h3"/>'],
  joeyAsChandler: ['Joey · Dressed as Chandler', '<path fill="#e7e1d6" d="M46 91H82L97 102L103 152L90 155L82 117L85 152H43L45 117L37 155L25 151L31 102Z"/><path fill="#973f51" d="M46 96L64 114L82 96L83 151H44Z"/><path fill="#c2a08d" d="M52 114L62 128L52 142L44 128ZM75 114L84 128L75 142L66 128Z"/><path fill="#514841" d="M43 151H85L89 222H69L64 168L58 222H39Z"/>'],
  santa: ['Chandler · Santa suit', '<path fill="#9f2d39" d="M46 90H82L98 103L104 150L91 155L85 122L88 159L93 220H71L64 173L57 220H35L40 159L43 122L36 155L24 150L30 103Z"/><path fill="#f3e5d1" d="M60 94H68V160H60ZM24 145L38 148L36 157L24 153ZM89 148L103 145L104 153L91 157ZM39 154H89V162H39Z"/><path fill="#302630" d="M40 144H88V153H40Z"/><path fill="#dab96a" d="M58 142H70V155H58ZM61 145V152H67V145Z" fill-rule="evenodd"/>'],
});

function wardrobeLook() {
  const stored = read('outfit', '');
  const style = (typeof stored === 'string' ? stored.startsWith('men-') : stored?.style === 'men') ? 'men' : 'women';
  return {
    style,
    skin: Object.hasOwn(skinColors, stored?.skin) ? stored.skin : 'golden',
    hair: Object.hasOwn(hairstyles[style], stored?.hair) ? stored.hair : Object.keys(hairstyles[style])[0],
    clothing: Object.hasOwn(outfits[style], stored?.clothing) ? stored.clothing : Object.keys(outfits[style])[0],
  };
}

function wardrobeArtwork(look, viewport = '0 0 128 248') {
    const [, hairColor, hair] = hairstyles[look.style][look.hair];
    const [, clothes] = outfits[look.style][look.clothing];
    return `<svg viewBox="${viewport}" aria-hidden="true">
      <ellipse fill="#49213728" cx="64" cy="235" rx="43" ry="6"/>
      <g stroke="#342330" stroke-width="1.15" stroke-linejoin="round">
      <path fill="${skinColors[look.skin]}" d="M55 73H73V89L86 96L96 149Q99 160 90 161L80 119H48L38 161Q28 161 32 148L42 96L55 89Z M47 150H82L84 223H70L64 173L58 223H43Z"/>
      <path fill="#372e36" d="M43 219H59L59 232H36L36 227ZM69 219H84L92 227V232H69Z"/>
      ${clothes}
      <path fill="${skinColors[look.skin]}" d="M43 48Q49 31 66 33Q80 34 85 48V65Q83 84 65 88Q48 85 44 69Z"/>
      <path fill="${hairColor}" d="${hair}"/>
      <path fill="none" stroke-linecap="round" d="M53 62h3m14 0h3m-13 12q4 3 8 0"/>
      </g></svg>`;
}

function updateWardrobeAvatar() {
  const icon = $('profile').firstElementChild;
  const customized = Boolean(viewerId && read('outfit', ''));
  icon.classList.toggle('profile-customized', customized);
  icon.innerHTML = customized ? wardrobeArtwork(wardrobeLook(), '12 4 104 120') : '';
}

function wardrobeEditor() {
  const look = wardrobeLook();
  const editor = document.createElement('section');
  editor.className = 'wardrobe-editor';
  const figure = document.createElement('div');
  figure.className = 'wardrobe-figure';
  figure.setAttribute('role', 'img');
  const controls = document.createElement('div');
  function select(label, options, current, onChange) {
    const field = document.createElement('label');
    const select = document.createElement('select');
    for (const [key, title] of options) select.add(new Option(title, key, false, key === current));
    select.addEventListener('change', () => onChange(select.value));
    field.append(label, select);
    return field;
  }
  function carousel(label, options, key) {
    const entries = Object.entries(options);
    const field = document.createElement('div');
    field.className = 'wardrobe-carousel';
    field.setAttribute('role', 'group');
    field.setAttribute('aria-label', label);
    field.append(paragraph(label));
    const row = document.createElement('div');
    const value = document.createElement('output');
    value.setAttribute('aria-live', 'polite');
    let index = entries.findIndex(([id]) => id === look[key]);
    function display() { value.textContent = entries[index][1][0]; }
    function move(delta) {
      index = (index + delta + entries.length) % entries.length;
      update(key, entries[index][0]);
      display();
    }
    const previous = actionButton('‹', () => move(-1));
    previous.setAttribute('aria-label', 'Previous ' + label.toLowerCase());
    const next = actionButton('›', () => move(1));
    next.setAttribute('aria-label', 'Next ' + label.toLowerCase());
    let swipeStart;
    row.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' && !event.target.closest('button')) swipeStart = event.clientX;
    });
    row.addEventListener('pointerup', (event) => {
      if (swipeStart === undefined) return;
      const distance = event.clientX - swipeStart;
      if (Math.abs(distance) > 25) move(distance < 0 ? 1 : -1);
      swipeStart = undefined;
    });
    row.addEventListener('pointercancel', () => { swipeStart = undefined; });
    display();
    row.append(previous, value, next);
    field.append(row);
    return field;
  }

  function draw() {
    const [hairName] = hairstyles[look.style][look.hair];
    const [outfitName] = outfits[look.style][look.clothing];
    figure.setAttribute('aria-label', hairName + ', ' + outfitName);
    figure.innerHTML = wardrobeArtwork(look);
  }
  function update(key, value) {
    look[key] = value;
    save('outfit', { ...look });
    draw();
    updateWardrobeAvatar();
  }
  function fillControls() {
    controls.replaceChildren(
      select('Style', [['women', 'Women'], ['men', 'Men']], look.style, (style) => {
        look.hair = Object.keys(hairstyles[style])[0];
        look.clothing = Object.keys(outfits[style])[0];
        update('style', style);
        fillControls();
        controls.querySelector('select').focus();
      }),
      select('Skin tone', [['fair', 'Fair'], ['golden', 'Golden'], ['deep', 'Deep']], look.skin, (value) => update('skin', value)),
      carousel('Hairstyle', hairstyles[look.style], 'hair'),
      carousel('Outfit', outfits[look.style], 'clothing'),
    );
  }
  fillControls();
  draw();
  editor.append(figure, controls);
  return editor;
}
