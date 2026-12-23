// O espaço que o menu ocupa no fundo do ecrã. Desde 2026-12-23 o menu são peças soltas POR CIMA da página (components/TabBar.js), por
// isso o conteúdo que desliza acaba acima delas: cada ecrã soma a sua folga a isto. (Antes a barra estava em layout e isto dava 20.)
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DOCK, menuBottom } from '../data/menuDock';

export default function useTabBarSpace() {
  const { bottom } = useSafeAreaInsets();
  return menuBottom(bottom) + DOCK.h;
}
