import './ui/style.css';
import { Game } from './game';
import { tr } from './i18n';
import { loadKayKit } from './render/models/kaykit';

const ui = document.getElementById('ui')!;

function boot(): void {
  try {
    const game = new Game(document.getElementById('view') as HTMLCanvasElement, ui);
    // Used by the browser tests and handy in the console.
    (window as unknown as { ashen: Game }).ashen = game;
    void game.start();
  } catch (error) {
    console.error(error);
    ui.innerHTML = `<div class="screen"><div class="panel pausebox"><h2>${tr('No 3D graphics')}</h2><p style="line-height:1.5">${tr('Ashen Tide needs WebGL 2. Turn on hardware acceleration in your browser settings, or try another browser.')}</p></div></div>`;
  }
}

// If the hero model cannot be read, the game still starts with the one made from shapes.
void loadKayKit()
  .catch((error) => console.error(error))
  .finally(boot);
