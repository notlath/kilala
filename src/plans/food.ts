// The foods Kilala can check, in English and Tagalog. A saved restriction outside this list gets no AI plan.
// The questionnaire asks people not to give reasons, so nobody can tell an allergy from another restriction.
// Every restriction is therefore checked as strictly as an allergy: its names, and the dishes and sauces that usually hide it.
// A dislike is a matter of taste, so only its names count.
//
// shortcut: a dish that is not listed here passes. Extend the list before real guests, and keep the "Check first" warning.
type Food = { names: string[]; hiddenIn?: string[]; includes?: string[] }

const foods: Record<string, Food> = {
  shrimp: {
    names: ['shrimp', 'prawn', 'hipon', 'sugpo', 'alamang', 'bagoong', 'shrimp paste'],
    hiddenIn: [
      'pad thai', 'tom yum', 'laksa', 'thai curry', 'green curry', 'red curry', 'papaya salad', 'som tam', 'kimchi', 'kare-kare',
      'pinakbet', 'palabok', 'okoy', 'ukoy', 'siomai', 'dim sum', 'tempura', 'paella', 'xo sauce',
    ],
  },
  crab: { names: ['crab', 'alimango', 'alimasag', 'talangka'], hiddenIn: ['california roll', 'kani', 'laksa', 'paella'] },
  shellfish: {
    names: [
      'shellfish', 'crustacean', 'lobster', 'ulang', 'oyster', 'talaba', 'clam', 'halaan', 'mussel', 'tahong', 'scallop',
      'squid', 'pusit', 'calamares',
    ],
    hiddenIn: ['oyster sauce', 'chop suey', 'paella', 'pad see ew'], includes: ['shrimp', 'crab'],
  },
  fish: {
    names: ['fish', 'isda', 'salmon', 'tuna', 'bangus', 'tilapia', 'anchovy', 'anchovies', 'dilis', 'tuyo', 'tinapa', 'fish sauce', 'patis', 'bagoong'],
    hiddenIn: ['fishball', 'fish ball', 'sushi', 'sashimi', 'kinilaw', 'pad thai', 'tom yum', 'papaya salad', 'som tam', 'kimchi', 'dashi', 'miso soup', 'takoyaki', 'caesar salad', 'worcestershire'],
  },
  seafood: { names: ['seafood', 'lamang-dagat'], includes: ['shellfish', 'fish'] },
  peanut: { names: ['peanut', 'mani'], hiddenIn: ['kare-kare', 'satay', 'pad thai', 'massaman', 'kung pao', 'gado-gado', 'dan dan'] },
  nut: {
    names: ['nut', 'tree nut', 'cashew', 'kasuy', 'almond', 'walnut', 'pistachio', 'hazelnut', 'pecan', 'macadamia'],
    hiddenIn: ['pesto', 'baklava', 'marzipan', 'praline', 'nutella', 'macaron', 'sans rival'], includes: ['peanut'],
  },
  dairy: {
    names: ['dairy', 'lactose', 'milk', 'gatas', 'cheese', 'keso', 'butter', 'mantikilya', 'cream', 'yogurt', 'whey'],
    hiddenIn: [
      'pizza', 'carbonara', 'alfredo', 'lasagna', 'risotto', 'pesto', 'tiramisu', 'gelato', 'sorbetes', 'cheesecake', 'cake', 'pastry', 'pastries',
      'croissant', 'cookie', 'ensaymada', 'leche flan', 'halo-halo', 'ube halaya', 'latte', 'cappuccino', 'milk tea', 'milkshake', 'chocolate', 'burrito', 'quesadilla',
    ],
  },
  egg: {
    names: ['egg', 'itlog', 'balut'],
    hiddenIn: [
      'mayonnaise', 'mayo', 'aioli', 'kwek-kwek', 'tokneneng', 'omelette', 'torta', 'leche flan', 'carbonara', 'cake', 'pastry', 'pastries', 'cookie',
      'pancake', 'waffle', 'tiramisu', 'pad thai', 'ramen', 'bibimbap', 'tempura', 'ensaymada', 'meringue',
    ],
  },
  gluten: {
    names: ['gluten', 'wheat', 'trigo', 'flour', 'harina', 'bread', 'tinapay', 'barley'],
    hiddenIn: [
      'pasta', 'spaghetti', 'lasagna', 'noodle', 'ramen', 'udon', 'pancit canton', 'pizza', 'cake', 'pastry', 'pastries', 'croissant', 'cookie', 'pancake',
      'waffle', 'burger', 'sandwich', 'burrito', 'pandesal', 'ensaymada', 'lumpia', 'siomai', 'siopao', 'dumpling', 'gyoza', 'dim sum', 'tempura',
      'fishball', 'fish ball', 'kwek-kwek', 'soy sauce', 'toyo', 'adobo', 'teriyaki', 'beer', 'seitan',
    ],
  },
  soy: {
    names: ['soy', 'soya', 'soy sauce', 'toyo', 'tofu', 'tokwa', 'taho', 'miso', 'edamame', 'tausi'],
    hiddenIn: ['adobo', 'bistek', 'teriyaki', 'ramen', 'sushi', 'bulgogi', 'samgyupsal', 'ssamjang', 'gochujang', 'pancit', 'siomai', 'dim sum'],
  },
  sesame: { names: ['sesame', 'linga', 'tahini'], hiddenIn: ['hummus', 'bibimbap', 'bulgogi', 'japchae', 'samgyupsal', 'ssamjang', 'buchi'] },
  pork: {
    names: ['pork', 'baboy', 'bacon', 'ham', 'hamon', 'liempo', 'lechon', 'chicharon', 'lard', 'pepperoni', 'prosciutto', 'pancetta', 'longganisa', 'chorizo', 'tocino'],
    hiddenIn: [
      'samgyupsal', 'sisig', 'dinuguan', 'betamax', 'isaw', 'siomai', 'siopao', 'dim sum', 'lumpia', 'carbonara', 'sausage', 'hotdog', 'bolognese',
      'tonkatsu', 'tonkotsu', 'ramen', 'gyoza', 'gelatin', 'crispy pata',
    ],
  },
  beef: {
    // "Baka" alone also means "maybe", so a plan is checked for these phrases instead.
    names: [
      'beef', 'karneng baka', 'karne ng baka', 'laman ng baka', 'sabaw ng baka', 'nilagang baka', 'adobong baka', 'ginisang baka', 'tapang baka',
      'sinigang na baka', 'inihaw na baka', 'giniling na baka', 'steak',
    ],
    hiddenIn: ['burger', 'bulalo', 'bulgogi', 'tapa', 'kaldereta', 'kare-kare', 'bistek', 'bolognese', 'gelatin'],
  },
  chicken: { names: ['chicken', 'manok'], hiddenIn: ['tinola', 'inasal', 'isaw'] },
  meat: { names: ['meat', 'karne'], hiddenIn: ['bbq', 'barbecue'], includes: ['pork', 'beef', 'chicken'] },
  alcohol: {
    names: ['alcohol', 'alak', 'beer', 'serbesa', 'wine', 'rum', 'whiskey', 'vodka', 'soju', 'tequila', 'lambanog', 'cocktail', 'liquor'],
    hiddenIn: ['tiramisu', 'mirin', 'sangria', 'margarita'],
  },
}

// "Baka" is also "maybe", "pili" also "choose" and "sake" also "for the sake of". Safe to read in an answer, not in a plan.
const inAnswersOnly = new Map([['baka', 'beef'], ['pili', 'nut'], ['sake', 'alcohol']])

// Also check these names in replies, without making new restrictions eligible for food plans.
const otherNames = [
  ['ampalaya', 'bitter melon', 'bitter gourd'], ['itlog na maalat', 'salted egg'],
  ['rice', 'kanin', 'bigas'], ['coffee', 'kape', 'magkape', 'latte', 'cappuccino', 'espresso'],
  ['tea', 'tsaa'], ['olive', 'oliba'], ['banana', 'saging'], ['mango', 'mangga'], ['apple', 'mansanas'],
  ['vegetable', 'gulay'], ['fruit', 'prutas'], ['chocolate', 'tsokolate', 'cocoa'], ['onion', 'sibuyas'],
  ['garlic', 'bawang'], ['tomato', 'kamatis'], ['spicy', 'maanghang', 'anghang'], ['mushroom', 'kabute'], ['crab', 'kani'],
]

// Null when Kilala cannot tell which food an entry means, for example "no spicy shrimp please" or "halal only".
export function foodOf(entry: string): string | null {
  const words = plain(entry)
  return inAnswersOnly.get(words) ?? Object.keys(foods).find(id => [id, ...foods[id].names].some(name => sameWord(name, words))) ?? null
}

export function namesFood(text: string, entries: string[]) {
  return entries.some(entry => {
    const food = foodOf(entry)
    const words = plain(entry)
    if (!inAnswersOnly.has(words) && mentions(text, [entry])) return true
    if (food && mentions(text, family(food).flatMap(id => foods[id].names))) return true
    return otherNames.some(names => names.some(name => sameWord(name, words.replace(/ foods?$/, ''))) && mentions(text, names))
  })
}

// Also true for a dish or sauce that usually holds the food, such as Pad thai for shrimp.
export function mayContain(text: string, entries: string[]) {
  return namesFood(text, entries) || entries.some(entry => {
    const food = foodOf(entry)
    return food !== null && mentions(text, family(food).flatMap(id => foods[id].hiddenIn ?? []))
  })
}

function family(id: string): string[] {
  return [id, ...(foods[id].includes ?? []).flatMap(family)]
}

const foodWords = [
  ...Object.values(foods).flatMap(food => [...food.names, ...(food.hiddenIn ?? [])]),
  ...otherNames.flat(),
  'food', 'meal', 'dish', 'breakfast', 'lunch', 'dinner', 'snack', 'dessert', 'picnic', 'restaurant', 'cafe',
  'cook', 'cooking', 'bake', 'baking', 'recipe', 'ingredient', 'eat', 'eating', 'drink', 'drinking', 'beverage',
  'juice', 'soda', 'smoothie', 'popcorn', 'salad', 'soup', 'taco', 'chips', 'candy', 'donut', 'doughnut',
  'pagkain', 'kain', 'pakainin', 'kainin', 'kumain', 'kakain', 'kainan', 'almusal', 'tanghalian', 'hapunan', 'merienda', 'meryenda',
  'meryendahan', 'pampagana', 'panghimagas', 'luto', 'magluto', 'magluluto', 'pagluluto', 'lutuin', 'sangkap',
  'inumin', 'uminom', 'iinom', 'umiinom', 'ulam', 'magmeryenda', 'magmerienda', 'magmemeryenda', 'magmemerienda', 'nagmemeryenda', 'nagmemerienda',
  'maghapunan', 'kumakain', 'nagluto', 'nagluluto', 'ihaw', 'inihaw', 'brunch', 'takeout', 'nagkakape', 'magkakape', 'refreshment',
  'makakain', 'makakakain', 'nakakain', 'nakakakain', 'kakainin', 'kinakain', 'kinain', 'fries', 'nachos', 'boba', 'palamig', 'samalamig',
  'sinigang', 'sabaw', 'okra', 'matcha', 'kakanin', 'pancit', 'turon', 'banana cue', 'carinderia', 'karinderya',
]

export function mentionsFood(text: string) {
  return mentions(text, foodWords)
}

export function mentions(text: string, names: string[]) {
  const words = plain(text)
  return names.some(name => plain(name) && pattern(name).test(words))
}

function sameWord(name: string, words: string) {
  return pattern(name).exec(words)?.[0] === words
}

// Tagalog attaches -ng to vowel endings and -g to n, as in lumpia → lumpiang Shanghai and lechon → lechong kawali.
function pattern(name: string) {
  const words = plain(name)
  if (words === 'hamon') return /\bhamon(?:g)?\b(?! sa (?:pagguhit|laro|pagsulat|paglikha)\b)/u
  // Kaning is rice. Kani-kaniyang means each person’s own.
  if (words === 'kani') return /\bkani\b(?! kan(?:i?ya|ila)(?:ng)?\b)/u
  return new RegExp(`(?<![\\p{L}\\p{N}])${words}(?:e?s|(?<=[aeiou])ng|(?<=n)g)?(?![\\p{L}\\p{N}])`, 'u')
}

// Without case, accents, punctuation or repeated spaces, so "Kare-Kare" and "kare kare" are the same dish.
function plain(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}
