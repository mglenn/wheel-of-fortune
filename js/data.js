const data = {
  response_code: {
    version: '1.2',
    termsofService: 'http://frontend.turing.io/projects/wheel-of-fortune.html',
    features: {
      wheel: 1
    },
  },
  // Wedges in clockwise order, starting from the top of the wheel
  wheel: [
    { value: 850, color: '#08c050' },
    { value: 'LOSE A TURN', color: '#fdf8f2' },
    { value: 800, color: '#f66a50' },
    { value: 500, color: '#dda6d4' },
    { value: 650, color: '#fad8c8' },
    { value: 750, color: '#08c050' },
    { value: 900, color: '#ff8f2e' },
    { value: 'BANKRUPT', color: '#2c2624' },
    { value: 2500, color: '#15606c' },
    { value: 500, color: '#82d99c' },
    { value: 900, color: '#fff07e' },
    { value: 700, color: '#f66a50' },
    { value: 800, color: '#08c050' },
    { value: 650, color: '#ff8f2e' },
    { value: 500, color: '#dda6d4' },
    { value: 700, color: '#fff07e' },
    { value: 500, color: '#fad8c8' },
    { value: 600, color: '#f66a50' },
    { value: 550, color: '#a8d6ee' },
    { value: 700, color: '#08c050' },
    { value: 600, color: '#fad8c8' },
    { value: 'BANKRUPT', color: '#2c2624' },
    { value: 650, color: '#dda6d4' },
    { value: 950, color: '#ff8f2e' }
  ],
  // Spells AMERICA'S GAME, SPIN & WIN clockwise from the top of the wheel
  bonusWheel: [
    { label: 'A', color: '#6430bd' },
    { label: 'M', color: '#6430bd' },
    { label: 'E', color: '#14249c' },
    { label: 'R', color: '#14249c' },
    { label: 'I', color: '#1c86cc' },
    { label: 'C', color: '#1c86cc' },
    { label: 'A', color: '#6430bd' },
    { label: '’', color: '#6430bd' },
    { label: 'S', color: '#14249c' },
    { label: '★', color: '#14249c' },
    { label: 'G', color: '#1c86cc' },
    { label: 'A', color: '#1c86cc' },
    { label: 'M', color: '#6430bd' },
    { label: 'E', color: '#6430bd' },
    { label: '★★', color: '#14249c' },
    { label: 'S', color: '#14249c' },
    { label: 'P', color: '#1c86cc' },
    { label: 'I', color: '#1c86cc' },
    { label: 'N', color: '#6430bd' },
    { label: '&amp;', color: '#6430bd' },
    { label: 'W', color: '#14249c' },
    { label: 'I', color: '#14249c' },
    { label: 'N', color: '#1c86cc' },
    { label: '★★★', color: '#1c86cc' }
  ],
  // One for each envelope on the bonus wheel. They are shuffled for each game.
  bonusPrizes: [
    40000, 40000, 40000, 40000, 40000, 40000, 40000, 40000,
    45000, 45000, 45000, 45000, 45000, 45000,
    50000, 50000, 50000, 50000, 50000,
    60000, 60000, 75000, 75000, 100000
  ]
};


export default data;