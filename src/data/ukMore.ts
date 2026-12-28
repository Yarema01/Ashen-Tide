/** Ukrainian texts for everything beyond the main story. The key is the English text exactly as written in the game. */
export const UK_MORE: Record<string, string> = {
  // ---------------------------------------------------------------- settings
  Game: 'Гра', Picture: 'Зображення', Sound: 'Звук', 'Lock on': 'Захопити ціль', 'Aim, or pick a target while locked on': 'Цілитися або міняти захоплену ціль',
  Block: 'Блок', 'Press once to raise the guard and once more to lower it.': 'Натисни раз, щоб підняти захист, і ще раз, щоб опустити.', Hold: 'Утримувати', Press: 'Натискати',
  'Text size': 'Розмір тексту', Small: 'Малий', Normal: 'Звичайний', Large: 'Великий', 'Small map': 'Мала мапа', 'Pause when you leave the window': 'Пауза, коли виходиш із вікна',
  Brightness: 'Яскравість', Camera: 'Камера', Near: 'Близько', Far: 'Далеко', 'Warning colours': 'Кольори попереджень',
  'The marks under enemy attacks. Yellow stands for orange, blue for red.': 'Позначки під атаками ворогів. Жовтий замість помаранчевого, синій замість червоного.',
  'Orange and red': 'Помаранчевий і червоний', 'Yellow and blue': 'Жовтий і синій', 'Bright flashes': 'Яскраві спалахи',
  'Frame limit': 'Обмеження кадрів', 'A lower limit keeps a laptop cooler.': 'З меншим обмеженням ноутбук менше гріється.', None: 'Немає',
  'Silence when you leave the window': 'Тиша, коли виходиш із вікна', Vibration: 'Вібрація',
  'Aim help': 'Допомога з прицілом', 'Turns blows toward the nearest enemy.': 'Повертає удари до найближчого ворога.', Light: 'Слабка', Strong: 'Сильна',
  'Press a button': 'Натисни кнопку', 'Reset buttons': 'Скинути кнопки',
  L3: 'L3', R3: 'R3',

  // ---------------------------------------------------------------- voyages
  Voyages: 'Подорожі', 'Voyage {n}': 'Подорож {n}', 'Empty. Start here.': 'Порожньо. Почати тут.', 'Tide {n}': 'Приплив {n}',
  'This voyage will be replaced as soon as the new one begins.': 'Щойно почнеться нова подорож, вона замінить цю.',
  'Which voyage to replace?': 'Яку подорож замінити?', 'Delete this voyage?': 'Видалити цю подорож?', 'It cannot be brought back.': 'Повернути її не вийде.', Delete: 'Видалити',

  // ---------------------------------------------------------------- weapons, armour, materials
  Harpoon: 'Гарпун', 'Long reach': 'Далекий удар',
  "Whaler's Harpoon": 'Гарпун китобоя', 'Long enough to keep trouble at the far end. The heavy attack throws it through a whole crowd, and the line drags them back to you.': 'Досить довгий, щоб тримати біду на відстані. Важка атака кидає його крізь увесь натовп, а линва тягне ворогів до тебе.',
  'Hollow Note': 'Порожня нота', 'It hums when nobody is near. Forged around the voice of a drowned queen.': 'Бринить, коли поруч нікого немає. Викуваний довкола голосу втопленої королеви.',
  'Putting an enemy to rest heals 5% of your health.': 'Упокоєний ворог повертає тобі 5% здоров’я.',
  'Storm Petrels': 'Буревісники', 'Two blades that never sit quite still in the hand.': 'Два клинки, що ніколи не лежать у руці спокійно.',
  'Dodging at the last moment calls lightning on whoever is near.': 'Ухиляння в останню мить кличе блискавку на найближчого ворога.',
  Maelstrom: 'Вир', 'An anchor that remembers going down.': 'Якір, що пам’ятає, як ішов на дно.', 'Charged slams drag everyone nearby into the blow.': 'Заряджений удар затягує під себе всіх поблизу.',
  Icebreaker: 'Криголам', 'Yrsa threw it for forty winters and never once missed.': 'Ірса кидала його сорок зим і жодного разу не схибила.',
  'Throwing it chills everyone it passes through.': 'Кинутий, він морозить усіх, крізь кого пролітає.',
  'Rime Iron': 'Паморозне залізо', 'So cold that it burns. The White Reach is full of it.': 'Таке холодне, що пече. На Білому Обширі його повно.',
  Whalebone: 'Китова кістка', 'Carved with the names of a crew.': 'На ній вирізьблено імена команди.',
  'Black Pearl': 'Чорна перлина', 'From the drowned streets of Vael. It hums against your teeth.': 'Із затоплених вулиць Ваелю. Гуде, якщо прикласти до зубів.',
  'Rime Heart': 'Паморозне серце', 'Taken from Yrsa, the White Harpooner. It will not melt.': 'Забране в Ірси, Білої Гарпунниці. Воно не тане.',
  'Choir Bell': 'Дзвін хору', 'Taken from Queen Ilvane. Nobody has rung it since.': 'Забраний у королеви Ільвани. Відтоді в нього ніхто не дзвонив.',
  'Petrel Wrap': 'Плащ буревісника', 'Light. Feathers and oilskin. The wind does half the work.': 'Легкий. Пір’я й просмолена тканина. Половину роботи робить вітер.',
  Rimecoat: 'Паморозний кожух', 'Medium. White fur over iron rings, sewn for a harpooner.': 'Середній. Біле хутро на залізних кільцях, пошите для гарпунниці.',
  'Choir Plate': 'Лати хору', 'Heavy. The palace guard of Vael stood in this until the sea came, and after.': 'Важкі. У них палацова варта Ваелю стояла, доки не прийшло море, і після того теж.',
  'Hawk Drops': 'Яструбині краплі', '+15% chance of a critical hit for 40 seconds.': '+15% до шансу критичного удару на 40 секунд.',

  // ---------------------------------------------------------------- the Hunt tree
  Hunt: 'Полювання', 'Patience, then the throw.': 'Терпіння, а тоді кидок.',
  Opportunist: 'Нагода', 'Blows from behind do more damage.': 'Удари зі спини завдають більше шкоди.', '+8% from behind': '+8% зі спини', '+16% from behind': '+16% зі спини', '+24% from behind': '+24% зі спини',
  'Pack Bond': 'Вірна зграя', 'The animal at your side bites harder and holds attention longer.': 'Твій звір кусає дужче й довше відволікає ворогів.', '+50% companion damage': '+50% до шкоди супутника', '+100% companion damage': '+100% до шкоди супутника',
  'Tide Hook': 'Гак припливу', 'Throw a hooked line. Whoever it catches is dragged to your feet.': 'Кинь линву з гаком. Кого зачепить, того притягне до твоїх ніг.', '120% damage': '120% шкоди', '170% damage': '170% шкоди', '220% damage': '220% шкоди',
  Adrenaline: 'Азарт', 'Putting an enemy to rest gives back stamina.': 'Упокоєний ворог повертає витривалість.', '+12 stamina': '+12 витривалості', '+24 stamina': '+24 витривалості',
  Scavenger: 'Збирач', 'You find more on the fallen.': 'Ти знаходиш більше на полеглих.', '+20% gold, +15% to find materials': '+20% золота, +15% до знахідок', '+40% gold, +30% to find materials': '+40% золота, +30% до знахідок',
  'Blade Fan': 'Віяло ножів', 'Throw a fan of knives. Up close all of them hit the same enemy.': 'Кинь віяло ножів. Зблизька всі влучать в одного ворога.', '5 knives, 50% damage each': '5 ножів по 50% шкоди', '65% damage each': 'По 65% шкоди', '7 knives, 75% damage each': '7 ножів по 75% шкоди',
  Tempest: 'Гроза', 'Lightning walks beside you and strikes one enemy after another.': 'Блискавка йде поруч і б’є ворогів одного за одним.', '6 strikes, 90% damage each': '6 ударів по 90% шкоди', '7 strikes, 110% damage each': '7 ударів по 110% шкоди', '8 strikes, 135% damage each': '8 ударів по 135% шкоди',

  // ---------------------------------------------------------------- the forge
  Tempers: 'Гарти', '{name} temper: {desc}': 'Гарт «{name}»: {desc}', '“A temper is a promise you make to the steel. Come back when you have something to promise.”': '«Гарт — це обіцянка, яку даєш сталі. Повертайся, коли матимеш що пообіцяти».',
  'One temper fits each weapon. A new one takes the place of the old one.': 'Кожна зброя тримає один гарт. Новий замінює старий.', 'No temper yet': 'Ще без гарту', 'In the steel': 'У сталі',
  Fierce: 'Лютий', '+8% damage.': '+8% шкоди.', Keen: 'Пильний', '+7% chance of a critical hit.': '+7% до шансу критичного удару.', Weighted: 'Обважнений', 'Knocks enemies off balance 25% sooner and wears shields down faster.': 'На 25% швидше збиває ворогів з ніг і швидше ламає щити.',
  Feathered: 'Пір’яний', 'Attacks cost 18% less stamina.': 'Атаки коштують на 18% менше витривалості.', Thirsty: 'Спраглий', 'Every blow gives back 2% of its damage as health.': 'Кожен удар повертає 2% завданої шкоди як здоров’я.',
  Resonant: 'Співзвучний', 'Runes build up 30% faster.': 'Руни накопичуються на 30% швидше.', Watchful: 'Сторожкий', 'Widens the parry window by 0.03 s and blocking costs 15% less.': 'Вікно парирування ширше на 0,03 с, а блок коштує на 15% менше.',
  Defence: 'Захист', 'After the work': 'Після роботи', 'Orla raps it with a knuckle. It rings like a bell.': 'Орла стукає кісточкою пальця. Дзвенить, наче дзвін.',
  Smelting: 'Плавлення', 'Melt {n} of {name} into one.': 'Переплав {n} × «{name}» на одну.',
};
