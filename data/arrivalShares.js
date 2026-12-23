// Os links da chegada que estão a funcionar, guardados SÓ no telemóvel (`cp_family_shares_<uid>`): o voo, o link e até quando vale. Sem
// nomes de ninguém; o que já acabou sai ao ler (data/arrivalBoard.js · cleanShares, golden test:arrival).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cleanShares, shareRecord } from './arrivalBoard';
import { familyLinks, revokeFamilyLink } from './shareDay';

const K = (uid) => `cp_family_shares_${uid}`;
const DONE = (uid) => `cp_family_names_cleared_${uid}`;

export async function getShares(uid, nowMs = Date.now()) {
  if (!uid) return [];
  try {
    const raw = await AsyncStorage.getItem(K(uid));
    if (!raw) return [];
    const next = cleanShares(JSON.parse(raw), nowMs), out = JSON.stringify(next);
    if (out !== raw) await AsyncStorage.setItem(K(uid), out);
    return next;
  } catch { return []; }
}

export async function addShare(uid, card, res, nowMs = Date.now()) {
  const next = [shareRecord(card, res, nowMs), ...await getShares(uid, nowMs)].slice(0, 50);
  if (uid) { try { await AsyncStorage.setItem(K(uid), JSON.stringify(next)); } catch { /* sem guardar, o link funciona na mesma */ } }
  return next;
}

// Até 2026-12-23 cada pessoa da família tinha um nome e um link permanente no servidor. A lista de pessoas saiu (a opção A) e o Nuno mandou
// apagar o que lá estava: a app apaga-o uma vez por conta. Sem rede, ou se algum falhar, tenta outra vez na abertura seguinte.
export async function clearFamilyNames(uid) {
  if (!uid) return false;
  try {
    if (await AsyncStorage.getItem(DONE(uid))) return true;
    const links = await familyLinks();
    if (!links) return false;
    let ok = true;
    for (const lk of links) if (!await revokeFamilyLink(lk.id)) ok = false;
    if (ok) await AsyncStorage.setItem(DONE(uid), '1');
    return ok;
  } catch { return false; }
}
