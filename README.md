# Wheel of !Fortune

A browser version of Wheel of Fortune for one to three players. Spin the wheel, guess letters and solve the puzzle. After four rounds, the player with the most money goes on to the bonus round.

**[Play it now at wheel.mglenn.com](https://wheel.mglenn.com)**

This is a fork of [the original game](https://github.com/b3an5/wheel-of-fortune) by Theo Bean and Jamie Rushford, restyled after the TV show, with a new bonus round.

![The puzzle board partway through a round, with three players](pics/board.jpg)

## Running it locally

The whole game runs in your browser, and there is nothing to build. It does need a small web server on your computer to hand the files to the browser. If you double-click `index.html` instead, the start page appears but the buttons do nothing, because browsers block JavaScript modules on pages opened straight from a folder.

**1. Get the code**

```bash
git clone https://github.com/mglenn/wheel-of-fortune.git
cd wheel-of-fortune
```

**2. Start a server in that folder**

Use whichever of these you already have. You only need one.

With [Python 3](https://www.python.org):

```bash
python3 -m http.server 8080
```

With [Node.js](https://nodejs.org):

```bash
npm install
npm start
```

On Windows, the Python command may be `py` instead of `python3`.

**3. Play**

Open <http://localhost:8080> in your browser. Leave the terminal window open while you play, and press `Ctrl+C` in it to stop the server when you're done.

If you're told that port 8080 is already in use, pick another number, such as `python3 -m http.server 8090` or `npm start -- -p 8090`, and use that number in the address too.

### Running it with shared games

The servers above can't connect phones, so **Play with phones** doesn't work with them. For that, use Cloudflare's local server, which needs Node.js 22 or later:

```bash
npx wrangler@4 dev
```

Then open <http://localhost:8787>. To try it with real phones on the same Wi-Fi, run `npx wrangler@4 dev --ip 0.0.0.0` and open your computer's network address instead of `localhost`.

## How to play

Enter one, two or three names and press **Start**. Blank names are left out of the game.

On your turn, you can:

- **Spin:** click the wheel to spin it, then pick a consonant. You win the amount on the wheel for each time the letter appears.
- **Vowel:** buy a vowel for $100 from the money you've won this round. It costs the same whether or not the vowel is in the puzzle.
- **Solve:** type the whole answer.

Your turn continues until you guess wrong or land on **Lose a Turn** or **Bankrupt**. Bankrupt also takes the money you've won this round, but not the money in your bank.

Whoever solves the puzzle banks their money from that round. Everyone else's goes back to $0. The answers get longer as the game goes on, from one word in round 1 to four words in round 4.

![The wheel, tilted back with pegs around the rim and a marker at the front](pics/wheel.jpg)

### Bonus round

1. Spin the America's Game wheel to choose one of 24 prize envelopes, worth $40,000 to $100,000. The prize stays secret for now.
2. R, S, T, L, N and E are filled in for you.
3. Pick three more consonants and one vowel.
4. You have 15 seconds to solve the puzzle, with as many guesses as you like.

Win or lose, the envelope is opened at the end to show the prize.

![The bonus wheel, which spells out America's Game, Spin and Win](pics/bonus-wheel.jpg)

![Solving the bonus puzzle against the clock](pics/bonus-round.jpg)

### Playing with phones

One screen can show the game while each player uses their own phone.

1. On the laptop, press **Play with phones**. It shows a four-letter game code and a QR code.
2. On each phone, scan the QR code, or open the address shown and enter the code. Then enter a name. Up to three people can join, and only before the game starts.
3. Press **Start** on the laptop.

On your turn, your phone lets you spin, pick letters, buy a vowel or type the answer. Everyone else's shows whose turn it is. Every phone also marks the letters used so far in gold.

The laptop hides its own turn controls, and the game code stays in the top left corner. To keep the controls, untick the box before you start, or use the keyboard button in the top right at any time.

If a phone locks or loses its connection, the game waits. It gets its place back when the page is open again, and the laptop shows a **Skip turn** button in the meantime. Refreshing the laptop ends the current game but keeps the same code and players.

### Sound

The buttons in the top right corner mute the music and the sound effects separately. The music gets quieter while an effect plays.

## Making changes

The game is plain JavaScript with jQuery, and there is no build step. Start the game [locally](#running-it-locally) and refresh the page to see a change. If you still see the old version, the browser has kept a copy, so do a hard refresh (`Cmd+Shift+R` on a Mac, `Ctrl+Shift+R` on Windows).

| To change | Edit |
| --- | --- |
| Puzzles | The files in `puzzles/` |
| Wheel amounts and bonus prizes | `js/data.js` |
| Letters given and picked in the bonus round | `js/BonusRound.js` |
| Bonus round time limit | `BONUS_SOLVE_SECONDS` in `js/index.js` |
| Colours and layout | `styles.css` |
| The phone screen | `join.html`, `join.css` and `js/phone.js` |
| What phones can do on a turn | `phoneActions` in `js/index.js` |
| Joining and reconnecting | `worker/GameRoom.js` |

### Adding puzzles

Each file in `puzzles/` is one category, with a plain list of answers:

```json
{
  "category": "Phrase",
  "puzzles": [
    "Piece Of Cake",
    "Happy As A Clam"
  ]
}
```

Answers can be one to four words long, using letters, spaces, hyphens, apostrophes and `&`. The game counts the words and letters itself, and uses the number of words to decide which round an answer belongs in. Give each category a mix of one, two, three and four-word answers, or it won't come up in every round. To add a category, create a new file and add its name to `CATEGORY_FILES` in `js/puzzleBank.js`.

### Trying out the bonus round

Add `?mode=test` to the address, as in <http://localhost:8080/?mode=test>, to show a **Bonus Round** button on the start page. It skips the first four rounds.

### How shared games work

The laptop runs the game, just as it does for one screen. Each game code has its own room on Cloudflare (a [Durable Object](https://developers.cloudflare.com/durable-objects/)), which passes the phones' choices to the laptop and the state of the game back to the phones. The phones never receive the answer while a puzzle is being played. A room is deleted six hours after its game was last used.

`wrangler.jsonc` holds the Cloudflare settings, and `.assetsignore` lists the files that are published. A new file in the main folder has to be added there.

### Tests

To test the rooms, start the game with `npx wrangler@4 dev`, then run `node --test test/room.test.mjs` in another terminal. To test how sounds are downloaded, run `node --test test/loadAudio.test.mjs`.


The older tests are also in `test/`, but `npm test` doesn't work at the moment. The tests load the game's files with `require`, which the files no longer support. After `npm install`, `npx eslint js` checks the code style.

## Credits

The QR codes are drawn by [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, used under the MIT licence.

### Original game

- [Theo Bean](https://github.com/b3an5)
- [Jamie Rushford](https://github.com/jarushford)

They built it as a [Turing School project](http://frontend.turing.io/projects/wheel-of-fortune.html), and their version is [still online](https://b3an5.github.io/wheel-of-fortune/). See also their [notes on working as a pair](https://gist.github.com/jarushford/fa3d748f09c5e7d82bd9ec605d16f533), the [inspiration for the buttons](https://dribbble.com/shots/4658149-Turn-me-on) and their [original wireframe](pics/wireframe.jpg).

### Puzzles

Most of the "Around The House" puzzles in `puzzles/around-the-house.json` are adapted from [Wheel_of_Fortune_Questions](https://www.openml.org/d/46256) on OpenML, uploaded by darrylljk and [first published on Kaggle](https://www.kaggle.com/datasets/darrylljk/wheel-of-fortune-answers). It is shared under a [Creative Commons Attribution-NonCommercial-ShareAlike licence](https://creativecommons.org/licenses/by-nc-sa/4.0/) (the listing doesn't say which version), so that file is shared under the same terms and can't be used commercially.

The dataset repeats the same answers under 50 categories. This game uses only "Around The House", with duplicates, misspellings, unsuitable answers and answers too long for the game removed, and it adds the original game's puzzles. "Phrase", "Rhyme Time" and "The 90s" come from the original game. The answers in the other 15 categories were put together for this version by Claude, an AI model.

### Sounds

Some sound effects are from [All Wheel of Fortune Sound Effects](https://www.youtube.com/watch?v=5YECHrV_W3I) by Played N Faved, used under the [Creative Commons Attribution licence](https://creativecommons.org/licenses/by/3.0/). They were split into separate files, and some were shortened or made louder.
