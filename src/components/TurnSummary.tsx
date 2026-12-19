// Résumé lisible d'un tour : qui a joué, quelle carte, ce qu'il en a fait, et ce que ça change (surtout pour toi).
// Sert au bandeau « Tour de <rival> » et au journal du menu.
import { getCard } from '../data/cards';
import { CardThumb } from './CardFace';
import { getDiscovery } from '../data/discoveries';
import { COIN, describeCard, FAMILY_CLASS, RES_ICON, RES_LABEL } from '../ui/labels';
import type { TurnReport } from '../types/game';
import { IconText } from './ResIcon';

export type JournalEntry =
  | { kind: 'turn'; id: number; age: number; name: string; isMe: boolean; report: TurnReport; text: string }
  | { kind: 'event'; id: number; age: number; text: string };

function verb(r: TurnReport, isMe: boolean): string {
  switch (r.action) {
    case 'build': return isMe ? 'Tu bâtis' : 'bâtit';
    case 'sell': return isMe ? 'Tu vends' : 'vend';
    case 'reserve': return isMe ? 'Tu mets en réserve' : 'met une carte en réserve';
    case 'playReserved': return isMe ? 'Tu vends' : 'vend';
    case 'sacrifice': return isMe ? 'Tu sacrifies sous ta merveille' : 'sacrifie sous sa merveille';
  }
}

function CardChip({ id }: { id: string }) {
  const c = getCard(id);
  return <span className={`ts-card ${FAMILY_CLASS[c.family]}`}><CardThumb cardId={id} />{c.name}</span>;
}

/** Les conséquences du tour, une par ligne. `hurt` = ce qui te coûte quand c'est le rival qui joue. */
function consequences(r: TurnReport, isMe: boolean): { icon: string; text: string; hurt?: boolean; good?: boolean }[] {
  const out: { icon: string; text: string; hurt?: boolean; good?: boolean }[] = [];
  const sa = isMe ? 'ta' : 'sa';
  if (r.action === 'build') out.push({ icon: '✦', text: describeCard(r.cardId) });
  if (r.playedReservedId) out.push({ icon: '🂠', text: `${isMe ? 'Tu bâtis' : 'Bâtit'} « ${getCard(r.playedReservedId).name} » depuis ${sa} réserve : ${describeCard(r.playedReservedId)}` });
  if (r.soldReserved) out.push({ icon: COIN, text: `${isMe ? 'Tu vends ta' : 'Vend sa'} réserve` });
  if (r.bought) out.push({ icon: RES_ICON[r.bought], text: `${isMe ? 'Tu achètes' : 'Achète'} 1 ${RES_LABEL[r.bought]}` });
  if (r.placed) out.push({ icon: '🏗️', text: `${r.placed} ${r.placed > 1 ? 'matériaux posés' : 'matériau posé'} sur ${isMe ? 'ton' : 'son'} chantier` });
  if (r.newSteps) out.push({ icon: '🏛️', text: `${r.newSteps} ${r.newSteps > 1 ? 'étapes de merveille achevées' : 'étape de merveille achevée'}`, good: isMe, hurt: !isMe });
  if (r.discovery) out.push({ icon: '💡', text: `Découverte : ${getDiscovery(r.discovery).name}`, good: isMe });
  if (r.loot) out.push({ icon: '⚔️', text: isMe ? `Ton armée fait perdre ${r.loot} pièce${r.loot > 1 ? 's' : ''} au rival` : `Son armée te fait perdre ${r.loot} pièce${r.loot > 1 ? 's' : ''}`, hurt: !isMe, good: isMe });
  if (r.raid) out.push({ icon: '🔥', text: isMe ? `Raid : ${r.raid.destroyed} ${RES_ICON[r.raid.target]} détruit(s) chez le rival` : `Raid : tu perds ${r.raid.destroyed} ${RES_ICON[r.raid.target]}`, hurt: !isMe, good: isMe });
  if (r.sabotage) out.push({ icon: '💥', text: isMe ? 'Tu sabotes le chantier adverse' : 'Sabote ton chantier', hurt: !isMe, good: isMe });
  return out;
}

export function TurnSummary({ entry, compact = false }: { entry: JournalEntry; compact?: boolean }) {
  if (entry.kind === 'event') return <div className="ts event"><span className="ts-line"><IconText text="📯" /> {entry.text}</span></div>;
  const { report: r, isMe, name } = entry;
  const hidden = r.action === 'reserve' && !isMe;
  const lines = consequences(r, isMe);
  return (
    <div className={`ts ${isMe ? 'me' : 'ai'} ${compact ? 'compact' : ''}`}>
      <span className="ts-line ts-main">
        {!isMe && <strong className="ts-who">{name}</strong>} {verb(r, isMe)} {!hidden && <CardChip id={r.cardId} />}
      </span>
      {lines.map((l, i) => (
        <span key={i} className={`ts-line ${l.hurt ? 'hurt' : ''} ${l.good ? 'good' : ''}`}>
          <span className="ts-icon"><IconText text={l.icon} /></span> <IconText text={l.text} />
        </span>
      ))}
    </div>
  );
}
