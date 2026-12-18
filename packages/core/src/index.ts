export { ENGINE_VERSION } from './version.ts'

export type {
  AppliedFileState,
  BlobSource,
  FileEntry,
  GroupId,
  GroupManifest,
  LocalFileProbe,
  LocalFileProbeInput,
  LocalSyncState,
  PlanAction,
  PlanEntry,
  PlanIssue,
  PlanSummary,
  RootId,
  RootMapping,
  SyncManifest,
  SyncMode,
  SyncPlan,
  WorkspaceRecord,
} from './types.ts'

export { DEFAULT_PLUGIN_DATA_SKIP_SEGMENTS, DEFAULT_SYNC_POLICY, isPluginDataConfigFile } from './policy.ts'
export { createFsProbe, isErrno, pathExists } from './hash.ts'
export { scanConfig, type ScanOptions, type ScanResult } from './scan.ts'
export { planApply, selectPlan, type PlanApplyOptions, type PlanSelection } from './planner.ts'
export {
  applyPlan,
  type ApplyJournal,
  type ApplyOptions,
  type ApplyResult,
  type JournalRecord,
  type JournalState,
} from './apply.ts'
export {
  readRepoManifest,
  readSnapshot,
  writeSnapshot,
  type SnapshotRead,
} from './repo.ts'
export {
  listJournalSummaries,
  pruneHistory,
  readLocalState,
  readStoredPlan,
  writeStoredPlan,
  type JournalSummary,
} from './state.ts'
export { LockError, acquireLock, lockDirPath, type LockHandle, type LockOptions, type LockOwner } from './lock.ts'
export {
  getGitSyncStatus,
  GitConflictError,
  GitPullBlockedError,
  forcePushSnapshot,
  normalizeGitRemoteUrl,
  pullSnapshotFromGit,
  preparePullThenPushSnapshot,
  pullThenPushSnapshot,
  pushSnapshotToGit,
  replaceLocalSnapshotFromGit,
  sanitizeSshKeyPath,
  validateGitBranch,
  type GitSyncConfig,
  type GitHistoryRelation,
  type GitSyncResult,
  type GitSyncStatus,
} from './git-sync.ts'
export {
  installProfileDependencies,
  resolvePnpmRunner,
  type InstallOptions,
  type InstallResult,
} from './install.ts'
export {
  preflightPlan,
  verifyJournalFiles,
  type PreflightResult,
  type VerifyCheck,
  type VerifyReport,
} from './verify.ts'
export {
  rollbackJournal,
  type RollbackOptions,
  type RollbackResult,
} from './rollback.ts'
