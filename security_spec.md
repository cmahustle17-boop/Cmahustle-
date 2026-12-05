# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default-Deny Net**: Any path not explicitly matched under `/databases/{database}/documents` is denied for all reads and writes.
2. **Verified Google Auth Mandate**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Strict PII Isolation**: `email` exists ONLY inside `/users/{userId}` and is readable solely by the document owner (`request.auth.uid == userId`). Public collections (`leaderboard`, `quizAttempts`, `feedback`, `siteStats`) never store emails or private identifiers.
4. **Public Community Visibility Without Blanket Reads**: Non-PII collections (`leaderboard`, `quizAttempts`, `feedback`, `siteStats/overview`) enforce `resource.data.isPublic == true` on `get` and `list` queries so all students can view the shared leaderboard and recent quiz attempts without exposing private documents or allowing blanket collection scraping.
5. **Strict Key & Size Enforcement**: Every create enforces `keys().hasAll(...) && keys().hasOnly(...)`; every update enforces `isValidEntity(incoming())` plus `affectedKeys().hasOnly(...)` and immutable `uid`/`createdAt` plus `updatedAt == request.time`.
6. **Quiz Attempt & Leaderboard Integrity**: `/quizAttempts/{attemptId}` is append-only (`allow update: if false`), bounded (`correct + wrong + skipped == totalQuestions`, `0 <= percentage <= 100`, `totalQuestions >= 1`), and attributed strictly to `request.auth.uid`. `/leaderboard/{userId}` only increments `quizzesAttended` by `+1` per attempt and keeps `totalCorrect <= totalQuestions`.
7. **Monotonic Activity Counters**: `/siteStats/overview` allows verified users to increment `totalVisits` or `totalQuizAttends` strictly by `+1` per write (`incoming().totalVisits <= existing().totalVisits + 1` and `incoming().totalQuizAttends <= existing().totalQuizAttends + 1`) and forbids arbitrary count inflation.
8. **Doubt Discussion Anti-Promotion Mandate**: `/doubtPosts/{postId}` and `/doubtReplies/{replyId}` enforce server-side RE2 validation (`hasNoPromotion`) on `authorName`, `topic`, `title`, and `body` rejecting all URLs (`http://`, `https://`, `www.`, domains), Telegram/WhatsApp/Discord invites, phone numbers, and paid-batch/referral/coupon spam. Replies require an existing parent doubt (`exists(/databases/$(database)/documents/doubtPosts/$(incoming().postId))`), and content edits/deletes are strictly owner-only.

## 2. Adversarial "Dirty Dozen" Payloads
1. Unauthenticated write to `/feedback/fb1` -> `PERMISSION_DENIED`.
2. Unverified email token writing to `/leaderboard/{uid}` -> `PERMISSION_DENIED`.
3. Student A reading Student B's `/users/{uidB}` PII document -> `PERMISSION_DENIED`.
4. Any user listing `/users` collection -> `PERMISSION_DENIED`.
5. Querying `/leaderboard`, `/quizAttempts`, `/doubtPosts`, or `/doubtReplies` without `where('isPublic', '==', true)` (when signed out or requesting non-public docs of another user) -> `PERMISSION_DENIED`.
6. Shadow-field injection (`{ ...validFeedback, isAdmin: true }`) -> `PERMISSION_DENIED`.
7. Identity spoofing (`uid: "other_uid"` inside `/quizAttempts/a1` or `/doubtPosts/d1`) -> `PERMISSION_DENIED`.
8. Malformed document ID (`"../bad/id"` or >128 chars) -> `PERMISSION_DENIED`.
9. Oversized feedback/doubt string (`message.size() == 501` or `body.size() == 1201`) -> `PERMISSION_DENIED`.
10. Out-of-range rating (`rating: 6` or `rating: 0`) -> `PERMISSION_DENIED`.
11. Score tampering (`correct: 150, totalQuestions: 100` or `percentage: 140`) -> `PERMISSION_DENIED`.
12. Inflating `/siteStats/overview.totalVisits` or `totalQuizAttends` by `+500` in one write -> `PERMISSION_DENIED`.
13. Posting a URL (`https://t.me/...`, `bit.ly/...`, `mycoaching.in`), phone number (`+91 9876543210`), or promo phrase (`join telegram`, `buy course`, `coupon code`) into `/doubtPosts` or `/doubtReplies` -> `PERMISSION_DENIED`.
14. Creating an orphan `/doubtReplies/{replyId}` whose `postId` does not exist in `/doubtPosts/{postId}` -> `PERMISSION_DENIED`.

