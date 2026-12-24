// O que uma página diz ao menu (components/TabBar.js · data/menuDock.js): a linha por baixo do nome e o que o círculo preto faz lá.
//   useMenuPage({ sub: '9 documentos', press: add });   // press null = nada para fazer aqui: o botão sai
//   useMenuPage({ list: [{ key, icon, title, sub, press }], busy });   // coisas diferentes para fazer: o botão abre a lista com elas
// `busy`: a página está a fazer um papel, o botão espera. O nome, o ícone e a palavra da ação vêm da tabela (MENU_PAGES, MENU_ACTIONS);
// a página só diz o que é dela. Guarda-se por chave de rota, porque a mesma página pode estar aberta em duas abas (as Validades no
// Início e no Perfil), e sai quando a página fecha.
import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { useRoute } from '@react-navigation/native';

let pages = new Map();
const subsc = new Set();
const put = (key, v) => { const m = new Map(pages); if (v) m.set(key, v); else m.delete(key); pages = m; subsc.forEach((f) => f()); };
const listen = (f) => { subsc.add(f); return () => subsc.delete(f); };
const read = () => pages;

export const useMenuPages = () => useSyncExternalStore(listen, read, read);

export default function useMenuPage({ sub = null, press = null, list = null, busy = false }) {
  const { key } = useRoute();
  const now = useRef({ press, list });
  useLayoutEffect(() => { now.current = { press, list }; });   // o toque é sempre o da última vez que a página se desenhou
  const has = !!press, said = list && list.length ? JSON.stringify(list.map((x) => [x.key, x.icon, x.title, x.sub || null])) : null;
  useLayoutEffect(() => {
    put(key, {
      sub, busy, press: has ? () => now.current.press && now.current.press() : null,
      list: said ? JSON.parse(said).map(([k, icon, title, line]) => ({
        key: k, icon, title, sub: line, press: () => { const x = (now.current.list || []).find((y) => y.key === k); if (x) x.press(); },
      })) : null,
    });
  }, [key, sub, has, said, busy]);
  useLayoutEffect(() => () => put(key, null), [key]);
}
