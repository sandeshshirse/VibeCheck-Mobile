/** Pure domain policy; callers must authenticate actorUid and commit atomically on the server. */
export const MAX_VPS = 3;
export function changeVPs({ creatorUid, currentVPs, actorUid, targetUid, operation }) {
  if (![creatorUid, actorUid, targetUid].every(v => typeof v === 'string' && v.trim().length > 0)) throw new Error('INVALID_ID');
  if (!Array.isArray(currentVPs) || currentVPs.some(v => typeof v !== 'string' || !v.trim())) throw new Error('INVALID_ROSTER');
  const members = [...new Set(currentVPs)];
  if (!members.includes(creatorUid) || members.length > MAX_VPS || members.length !== currentVPs.length) throw new Error('INVALID_ROSTER');
  if (actorUid !== creatorUid) throw new Error('CREATOR_ONLY');
  if (!['appoint', 'remove'].includes(operation)) throw new Error('INVALID_OPERATION');
  if (operation === 'remove') {
    if (targetUid === creatorUid) throw new Error('CREATOR_PROTECTED');
    return members.filter(id => id !== targetUid);
  }
  if (members.includes(targetUid)) return members;
  if (members.length >= MAX_VPS) throw new Error('VP_LIMIT');
  return [...members, targetUid];
}
