import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import type { StudyLevel } from '../data/syllabus';
import {
  createFirestoreDoubtPost,
  createFirestoreDoubtReply,
  deleteFirestoreDoubtPost,
  deleteFirestoreDoubtReply,
  subscribePublicDiscussions,
  toggleFirestoreDoubtResolved,
  upvoteFirestoreDoubtPost,
} from '../services/firestoreService';
import {
  mergeDoubtsWithSeed,
  moderateDoubtSubmission,
  moderateReplySubmission,
  purgePromotionalRecords,
  type DoubtPostRecord,
  type DoubtReplyRecord,
} from '../utils/discussions';

const LOCAL_DISCUSSIONS_KEY = 'cma_hustle_discussions_v1';
const LOCAL_BLOCKED_COUNT_KEY = 'cma_hustle_discussion_blocked_v1';

function readLocalDoubts(): DoubtPostRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_DISCUSSIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter(
      (item): item is DoubtPostRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as DoubtPostRecord).id === 'string' &&
        typeof (item as DoubtPostRecord).title === 'string' &&
        typeof (item as DoubtPostRecord).body === 'string',
    );
    const sanitized = purgePromotionalRecords(valid);
    if (sanitized.removedTotal > 0) {
      writeLocalDoubts(sanitized.cleanPosts);
    }
    return sanitized.cleanPosts;
  } catch {
    return [];
  }
}

function writeLocalDoubts(posts: DoubtPostRecord[]): void {
  try {
    window.localStorage.setItem(LOCAL_DISCUSSIONS_KEY, JSON.stringify(posts.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

function readBlockedCount(): number {
  try {
    const raw = window.localStorage.getItem(LOCAL_BLOCKED_COUNT_KEY);
    const num = Number(raw ?? 0);
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

function writeBlockedCount(count: number): void {
  try {
    window.localStorage.setItem(LOCAL_BLOCKED_COUNT_KEY, String(Math.max(0, Math.floor(count))));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ModerationBannerState {
  type: 'clean' | 'cleaned' | 'deleted';
  text: string;
}

export function useDiscussions(user: User | null, authReady: boolean) {
  const [cloudRawPosts, setCloudRawPosts] = useState<
    Array<Omit<DoubtPostRecord, 'replies' | 'replyCount'>>
  >([]);
  const [cloudReplies, setCloudReplies] = useState<DoubtReplyRecord[]>([]);
  const [localPosts, setLocalPosts] = useState<DoubtPostRecord[]>(() =>
    typeof window !== 'undefined' ? readLocalDoubts() : [],
  );
  const [autoDeletedCount, setAutoDeletedCount] = useState<number>(() =>
    typeof window !== 'undefined' ? readBlockedCount() : 0,
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [moderationBanner, setModerationBanner] = useState<ModerationBannerState | null>(null);

  const incrementBlocked = useCallback((delta: number) => {
    if (delta <= 0) return;
    setAutoDeletedCount((prev) => {
      const next = prev + delta;
      writeBlockedCount(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!authReady) return;
    setLoading(true);
    let initialized = false;
    const unsub = subscribePublicDiscussions({
      onPosts: (rawPosts) => {
        setCloudRawPosts(rawPosts);
        if (!initialized) {
          initialized = true;
          setLoading(false);
        }
      },
      onReplies: (replies) => {
        setCloudReplies(replies);
        if (!initialized) {
          initialized = true;
          setLoading(false);
        }
      },
    });
    return () => unsub();
  }, [authReady]);

  const cloudPosts = useMemo<DoubtPostRecord[]>(() => {
    const repliesByPost = new Map<string, DoubtReplyRecord[]>();
    for (const reply of cloudReplies) {
      const existingList = repliesByPost.get(reply.postId) ?? [];
      existingList.push(reply);
      repliesByPost.set(reply.postId, existingList);
    }

    const hydrated: DoubtPostRecord[] = cloudRawPosts.map((post) => {
      const postReplies = repliesByPost.get(post.id) ?? [];
      return {
        ...post,
        replies: postReplies,
        replyCount: postReplies.length,
      };
    });

    const sanitized = purgePromotionalRecords(hydrated);
    return sanitized.cleanPosts;
  }, [cloudRawPosts, cloudReplies]);

  // Auto-delete any legacy promotional Firestore doc owned by current signed-in student
  useEffect(() => {
    if (!user) return;
    const repliesByPost = new Map<string, DoubtReplyRecord[]>();
    for (const reply of cloudReplies) {
      const existingList = repliesByPost.get(reply.postId) ?? [];
      existingList.push(reply);
      repliesByPost.set(reply.postId, existingList);
    }
    const hydrated: DoubtPostRecord[] = cloudRawPosts.map((post) => {
      const postReplies = repliesByPost.get(post.id) ?? [];
      return { ...post, replies: postReplies, replyCount: postReplies.length };
    });
    const purged = purgePromotionalRecords(hydrated);
    if (purged.removedTotal === 0) return;

    const myBadPosts = purged.flaggedPostIds.filter((id) =>
      cloudRawPosts.some((p) => p.id === id && p.uid === user.uid),
    );
    const myBadReplies = purged.flaggedReplyRefs.filter((ref) =>
      cloudReplies.some((r) => r.id === ref.replyId && r.uid === user.uid),
    );

    if (myBadPosts.length > 0 || myBadReplies.length > 0) {
      void Promise.all([
        ...myBadPosts.map((id) => deleteFirestoreDoubtPost(id).catch(() => undefined)),
        ...myBadReplies.map((ref) => deleteFirestoreDoubtReply(ref.replyId).catch(() => undefined)),
      ]).then(() => {
        incrementBlocked(myBadPosts.length + myBadReplies.length);
      });
    }
  }, [user, cloudRawPosts, cloudReplies, incrementBlocked]);

  const posts = useMemo(() => {
    const merged = mergeDoubtsWithSeed([...cloudPosts, ...localPosts]);
    return purgePromotionalRecords(merged).cleanPosts;
  }, [cloudPosts, localPosts]);

  const submitDoubt = useCallback(
    async (input: {
      authorName: string;
      level: StudyLevel;
      subjectId: string;
      topic: string;
      title: string;
      body: string;
    }): Promise<{ ok: true; postId: string; autoCleaned: boolean } | { ok: false; reason: string }> => {
      const check = moderateDoubtSubmission(input);
      if (check.status === 'deleted') {
        incrementBlocked(Math.max(1, check.removedItems.length));
        setModerationBanner({ type: 'deleted', text: check.reason });
        return { ok: false, reason: check.reason };
      }

      if (check.autoCleaned) {
        incrementBlocked(check.removedCount);
      }

      setSubmitting(true);
      try {
        if (user) {
          const created = await createFirestoreDoubtPost(user, check.data);
          setModerationBanner({
            type: check.autoCleaned ? 'cleaned' : 'clean',
            text:
              check.notice ??
              'Your CMA doubt has been published live to Discussion!',
          });
          return { ok: true, postId: created.id, autoCleaned: check.autoCleaned };
        }

        const now = Date.now();
        const localPost: DoubtPostRecord = {
          id: `local_dp_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
          uid: 'local_guest',
          authorName: check.data.authorName,
          level: check.data.level,
          subjectId: check.data.subjectId,
          paper: check.data.paper,
          topic: check.data.topic,
          title: check.data.title,
          body: check.data.body,
          resolved: false,
          helpfulCount: 0,
          replyCount: 0,
          createdAtMs: now,
          updatedAtMs: now,
          replies: [],
        };

        setLocalPosts((prev) => {
          const next = [localPost, ...prev].slice(0, 60);
          writeLocalDoubts(next);
          return next;
        });

        setModerationBanner({
          type: check.autoCleaned ? 'cleaned' : 'clean',
          text:
            check.notice ??
            'Your CMA doubt is posted! Sign in with Google anytime to sync doubts across all students.',
        });
        return { ok: true, postId: localPost.id, autoCleaned: check.autoCleaned };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to post doubt right now. Please try again.';
        setModerationBanner({ type: 'deleted', text: message });
        return { ok: false, reason: message };
      } finally {
        setSubmitting(false);
      }
    },
    [user, incrementBlocked],
  );

  const submitReply = useCallback(
    async (
      postId: string,
      input: { authorName: string; body: string },
    ): Promise<{ ok: true; autoCleaned: boolean } | { ok: false; reason: string }> => {
      const check = moderateReplySubmission(input);
      if (check.status === 'deleted') {
        incrementBlocked(Math.max(1, check.removedItems.length));
        setModerationBanner({ type: 'deleted', text: check.reason });
        return { ok: false, reason: check.reason };
      }

      if (check.autoCleaned) {
        incrementBlocked(check.removedCount);
      }

      const isCloudPost = cloudPosts.some((p) => p.id === postId);
      setSubmitting(true);
      try {
        if (user && isCloudPost) {
          await createFirestoreDoubtReply(user, {
            postId,
            authorName: check.data.authorName,
            body: check.data.body,
          });
          setModerationBanner({
            type: check.autoCleaned ? 'cleaned' : 'clean',
            text: check.notice ?? 'Your helpful explanation has been posted!',
          });
          return { ok: true, autoCleaned: check.autoCleaned };
        }

        const now = Date.now();
        const localReply: DoubtReplyRecord = {
          id: `local_dr_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
          postId,
          uid: user?.uid ?? 'local_guest',
          authorName: check.data.authorName,
          body: check.data.body,
          helpfulCount: 0,
          createdAtMs: now,
        };

        setLocalPosts((prev) => {
          const existingIdx = prev.findIndex((p) => p.id === postId);
          if (existingIdx >= 0) {
            const target = prev[existingIdx];
            const updated: DoubtPostRecord = {
              ...target,
              replies: [...target.replies, localReply],
              replyCount: target.replies.length + 1,
              updatedAtMs: now,
            };
            const next = [...prev];
            next[existingIdx] = updated;
            writeLocalDoubts(next);
            return next;
          }
          // If replying on a seed thread as guest, store a local clone override with same id
          const sourcePost = posts.find((p) => p.id === postId);
          if (!sourcePost) return prev;
          const cloned: DoubtPostRecord = {
            ...sourcePost,
            replies: [...sourcePost.replies, localReply],
            replyCount: sourcePost.replies.length + 1,
            updatedAtMs: now,
          };
          const next = [cloned, ...prev].slice(0, 60);
          writeLocalDoubts(next);
          return next;
        });

        setModerationBanner({
          type: check.autoCleaned ? 'cleaned' : 'clean',
          text: check.notice ?? 'Your reply is added to this doubt thread!',
        });
        return { ok: true, autoCleaned: check.autoCleaned };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to post reply. Please try again.';
        setModerationBanner({ type: 'deleted', text: message });
        return { ok: false, reason: message };
      } finally {
        setSubmitting(false);
      }
    },
    [user, cloudPosts, posts, incrementBlocked],
  );

  const toggleResolved = useCallback(
    async (post: DoubtPostRecord) => {
      const nextResolved = !post.resolved;
      const isCloudPost = cloudPosts.some((p) => p.id === post.id);
      if (user && isCloudPost && post.uid === user.uid) {
        await toggleFirestoreDoubtResolved(post.id, nextResolved);
        return;
      }
      setLocalPosts((prev) => {
        const next = prev.map((item) =>
          item.id === post.id ? { ...item, resolved: nextResolved, updatedAtMs: Date.now() } : item,
        );
        writeLocalDoubts(next);
        return next;
      });
    },
    [user, cloudPosts],
  );

  const upvoteDoubt = useCallback(
    async (post: DoubtPostRecord) => {
      const isCloudPost = cloudPosts.some((p) => p.id === post.id);
      if (user && isCloudPost) {
        await upvoteFirestoreDoubtPost(post.id);
        return;
      }
      setLocalPosts((prev) => {
        const exists = prev.some((p) => p.id === post.id);
        if (exists) {
          const next = prev.map((item) =>
            item.id === post.id ? { ...item, helpfulCount: item.helpfulCount + 1 } : item,
          );
          writeLocalDoubts(next);
          return next;
        }
        const next = [
          { ...post, helpfulCount: post.helpfulCount + 1 },
          ...prev,
        ].slice(0, 60);
        writeLocalDoubts(next);
        return next;
      });
    },
    [user, cloudPosts],
  );

  const deleteDoubt = useCallback(
    async (post: DoubtPostRecord) => {
      const isCloudPost = cloudPosts.some((p) => p.id === post.id);
      if (user && isCloudPost && post.uid === user.uid) {
        await deleteFirestoreDoubtPost(post.id);
      }
      setLocalPosts((prev) => {
        const next = prev.filter((item) => item.id !== post.id);
        writeLocalDoubts(next);
        return next;
      });
      setModerationBanner({
        type: 'clean',
        text: 'Doubt thread removed from Discussion.',
      });
    },
    [user, cloudPosts],
  );

  const deleteReply = useCallback(
    async (postId: string, reply: DoubtReplyRecord) => {
      const isCloudReply = cloudReplies.some((r) => r.id === reply.id);
      if (user && isCloudReply && reply.uid === user.uid) {
        await deleteFirestoreDoubtReply(reply.id);
      }
      setLocalPosts((prev) => {
        const next = prev.map((post) => {
          if (post.id !== postId) return post;
          const remaining = post.replies.filter((r) => r.id !== reply.id);
          return { ...post, replies: remaining, replyCount: remaining.length };
        });
        writeLocalDoubts(next);
        return next;
      });
    },
    [user, cloudReplies],
  );

  const runSpamSweep = useCallback(() => {
    const purgedLocal = purgePromotionalRecords(localPosts);
    if (purgedLocal.removedTotal > 0) {
      writeLocalDoubts(purgedLocal.cleanPosts);
      setLocalPosts(purgedLocal.cleanPosts);
      incrementBlocked(purgedLocal.removedTotal);
    }
    setModerationBanner({
      type: 'clean',
      text:
        purgedLocal.removedTotal > 0
          ? `Auto-deleted ${purgedLocal.removedTotal} promotional entry/link from Discussion.`
          : 'Auto-Guard scan complete: 0 promotional links or spam found in Discussion.',
    });
  }, [localPosts, incrementBlocked]);

  return {
    posts,
    loading,
    submitting,
    autoDeletedCount,
    moderationBanner,
    clearModerationBanner: () => setModerationBanner(null),
    submitDoubt,
    submitReply,
    toggleResolved,
    upvoteDoubt,
    deleteDoubt,
    deleteReply,
    runSpamSweep,
  };
}
