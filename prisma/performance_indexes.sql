-- KnowledgeStream AI — Non-Blocking Production PostgreSQL Performance Indexes
-- Apply manually during a maintenance window or via controlled migration against Neon/PostgreSQL.
-- Uses CONCURRENTLY IF NOT EXISTS to avoid write locks on active tables.

CREATE INDEX CONCURRENTLY IF NOT EXISTS "User_role_idx" ON "User"("role");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "User_collegeId_idx" ON "User"("collegeId");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "User_createdAt_idx" ON "User"("createdAt");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "User_lastActiveDate_idx" ON "User"("lastActiveDate");

CREATE INDEX CONCURRENTLY IF NOT EXISTS "ChapterProgress_userId_isCompleted_idx" ON "ChapterProgress"("userId", "isCompleted");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "ChapterProgress_isCompleted_updatedAt_idx" ON "ChapterProgress"("isCompleted", "updatedAt");

CREATE INDEX CONCURRENTLY IF NOT EXISTS "Enrollment_userId_createdAt_idx" ON "Enrollment"("userId", "createdAt");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Enrollment_courseId_idx" ON "Enrollment"("courseId");

CREATE INDEX CONCURRENTLY IF NOT EXISTS "ActivityLog_userId_createdAt_idx" ON "ActivityLog"("userId", "createdAt");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "ActivityLog_actionType_createdAt_idx" ON "ActivityLog"("actionType", "createdAt");

CREATE INDEX CONCURRENTLY IF NOT EXISTS "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
