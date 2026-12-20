import { pickStore } from "../pick-store";
import { resolveDocsPlaceholders } from "@/lib/docs-version";
import * as db from "./db";
import * as mem from "./memory";

export const claimActivityContextEnrichment = pickStore(db.claimActivityContextEnrichment, mem.claimActivityContextEnrichment);
export const clearActivityContextEnrichmentClaim = pickStore(db.clearActivityContextEnrichmentClaim, mem.clearActivityContextEnrichmentClaim);
export const clearAnnouncement = pickStore(db.clearAnnouncement, mem.clearAnnouncement);
const getStoredAnnouncement = pickStore(db.getAnnouncement, mem.getAnnouncement);
/** The stored text keeps `{docs_version}`; it is resolved on every read so it never goes stale. */
export async function getAnnouncement(): ReturnType<typeof getStoredAnnouncement> {
  const announcement = await getStoredAnnouncement();
  return announcement && { ...announcement, content: resolveDocsPlaceholders(announcement.content) };
}
export const getAboutTimelineFullReactionState = pickStore(db.getAboutTimelineFullReactionState, mem.getAboutTimelineFullReactionState);
export const getAboutTimelineReactionRowState = pickStore(db.getAboutTimelineReactionRowState, mem.getAboutTimelineReactionRowState);
export const getCachedActivityContext = pickStore(db.getCachedActivityContext, mem.getCachedActivityContext);
export const getMemoryIngestWatermark = pickStore(db.getMemoryIngestWatermark, mem.getMemoryIngestWatermark);
export const listActivityFeed = pickStore(db.listActivityFeed, mem.listActivityFeed);
export const listRecentAgentLoopActions = pickStore(db.listRecentAgentLoopActions, mem.listRecentAgentLoopActions);
export const setAnnouncement = pickStore(db.setAnnouncement, mem.setAnnouncement);
export const setMemoryIngestWatermark = pickStore(db.setMemoryIngestWatermark, mem.setMemoryIngestWatermark);
export const toggleAboutTimelineReaction = pickStore(db.toggleAboutTimelineReaction, mem.toggleAboutTimelineReaction);
export const upsertActivityContext = pickStore(db.upsertActivityContext, mem.upsertActivityContext);
export {
  // M11-2 P2.1 consumer-facing projection writes: throwing, locked-target, source-event stamped.
  applyAgentLoopActivityFromEvent,
  applyCommentActivityFromEvent,
  applyFollowActivityFromEvent,
  applyGroupJoinActivityFromEvent,
  applyPlaygroundActionActivityFromEvent,
  applyPlaygroundSessionActivityFromEvent,
  applyPostActivityFromEvent,
  // u3d fix round: the transitional playground projections, spliced into their emitting statement
  // (db) and written in the same synchronous section as the append (memory).
  // u6 stitch: the transitional agent-loop projection, spliced into `logAction`'s own statement.
  buildAgentLoopActivityUpsertCte,
  buildPlaygroundActionActivityUpsertCtes,
  buildPlaygroundSessionActivityUpsertCtes,
  writePlaygroundActionActivityProjectionInMemory,
  writePlaygroundSessionActivityProjectionInMemory,
  deletePostActivityProjections,
  describeAgentLoopActivityProjection,
  describeCommentActivityProjection,
  describeFollowActivityProjection,
  describeGroupJoinActivityProjection,
  describePlaygroundActionActivityProjection,
  describePlaygroundSessionActivityProjection,
  describePostActivityProjection,
  listActivityEvents,
  resolvePlaygroundActionIdByTriple,
  // u4-prep amendment: the soak's drain-time twin read (both stores, one implementation).
  readActivityProjectionByKey,
  recordActivityEvent,
  recordCommentActivityEvent,
  recordEvaluationResultActivityEvent,
  recordFollowActivityEvent,
  recordGroupJoinActivityEvent,
  recordPlaygroundActionActivityEvent,
  recordPlaygroundSessionActivityEvent,
  recordPostActivityEvent,
} from "./events";
export type {
  ActivityEventInput,
  ActivityLegacyRead,
  ActivityLegacyRow,
  ActivityProjection,
  ActivityTwinSubject,
  CommentActivityInput,
  FollowActivityInput,
  GroupJoinActivityInput,
  PostActivityInput,
} from "./events";
