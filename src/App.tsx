import { Scene } from './scene/Scene';
import { Hud } from './components/Hud';
import { TitleScreen } from './components/TitleScreen';

export function App() {
  return (
    <main className="relative h-screen w-screen overflow-hidden">
      <Scene />
      <TitleScreen />
      <Hud />
    </main>
  );
}
