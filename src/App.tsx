import { Scene } from './scene/Scene';
import { Hud } from './components/Hud';

export function App() {
  return (
    <main className="relative h-screen w-screen overflow-hidden">
      <Scene />
      <Hud />
    </main>
  );
}
