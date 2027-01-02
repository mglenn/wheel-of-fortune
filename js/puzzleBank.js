// Each file in the puzzles folder holds the answers for one category
const CATEGORY_FILES = [
  'around-the-house', 'before-and-after', 'characters', 'food-and-drink',
  'fun-and-games', 'holidays-and-celebrations', 'living-things',
  'movie-titles', 'occupations', 'on-the-map', 'phrase', 'rhyme-time',
  'same-letter', 'song-titles', 'sports', 'the-80s', 'the-90s', 'tv-shows',
  'what-are-you-doing'
];

function buildPuzzles({ category, puzzles }) {
  return puzzles.map(answer => ({
    category,
    correct_answer: answer,
    number_of_words: answer.split(' ').filter(word => /[a-z]/i.test(word)).
      length,
    total_number_of_letters: answer.replace(/[^a-z]/gi, '').length
  }));
}

function loadCategory(name) {
  return fetch(`./puzzles/${name}.json`).then(response => {
    if (!response.ok) {
      throw new Error(`Could not load the ${name} puzzles`);
    }
    return response.json();
  }).then(buildPuzzles);
}

function loadPuzzles() {
  return Promise.all(CATEGORY_FILES.map(loadCategory)).
    then(categories => [].concat(...categories));
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

// Picks the category first, so the biggest one doesn't crowd out the others
function pickPuzzle(puzzles) {
  let category = pickRandom([...new Set(puzzles.map(p => p.category))]);
  return pickRandom(puzzles.filter(puzzle => puzzle.category === category));
}

export { buildPuzzles, loadPuzzles, pickPuzzle };
