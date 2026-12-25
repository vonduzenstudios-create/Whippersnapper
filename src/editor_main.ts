// Entry point for editor.html: the game, opened straight into the map editor.
import { Game } from './game/game';

const game = new Game();
// editor.html?map=ash or ?map=abbey edits the old keep or the abbey; the default is the rebuilt keep
const map = new URLSearchParams(location.search).get('map');
if (map === 'ash' || map === 'abbey') game.setWorld(map);
game.start();
game.editor.openStandalone();
