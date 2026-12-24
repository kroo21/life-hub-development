import type {Profile} from './normalize-legacy';
export function buildRevisionGuard(profile:Profile,previousRevision:number,nextRevision:number){
 if(!['fresh','populated'].includes(profile)||!Number.isSafeInteger(previousRevision)||previousRevision<1||!Number.isSafeInteger(nextRevision)||nextRevision!==previousRevision+1)throw new Error('Invalid synchronization revision');
 return {
  sql:'UPDATE lh_sync_revisions SET source_revision=? WHERE profile_id=? AND source_revision=?',
  params:[nextRevision,profile,previousRevision]
 };
}
