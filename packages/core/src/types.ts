export type SyncMode = 'config-only' | 'config-and-plugins' | 'full-migration'

export type RootId = string
export type GroupId = string

export interface RootMapping {
  readonly id: RootId
  /** Absolute local path. An empty path represents an explicit unmapped root. */
  readonly path: string
  readonly confirmed: boolean
}

export interface WorkspaceRecord {
  readonly id: string
  readonly title: string
  readonly rootId: RootId
  readonly relativePath?: string
  readonly unresolvedPath?: string
  readonly sessionIds: readonly string[]
  readonly syncRegistry: boolean
  readonly syncFiles: boolean
  readonly syncSessions: boolean
}

export interface FileEntry {
  /** Stable identity: `<group>|<rootId>|<relativePath>`. */
  readonly id: string
  readonly group: GroupId
  readonly rootId: RootId
  /** Canonical POSIX-style path relative to the mapped root. */
  readonly relativePath: string
  /** Lowercase hex SHA-256 of the file bytes. */
  readonly hash: string
  readonly size: number
}

export interface GroupManifest {
  readonly enabled: boolean
  readonly files: readonly FileEntry[]
}

export interface SyncManifest {
  readonly schemaVersion: 1
  readonly engineVersion: string
  readonly sourceMachineId: string
  readonly snapshotId: string
  readonly createdAt: string
  readonly mode: SyncMode
  readonly rootsUsed: readonly RootId[]
  readonly groups: Readonly<Record<GroupId, GroupManifest>>
  readonly workspaces?: readonly WorkspaceRecord[]
  readonly warnings?: readonly PlanIssue[]
}

export interface AppliedFileState {
  readonly group: GroupId
  readonly rootId: RootId
  readonly relativePath: string
  readonly hash: string
  readonly appliedAt: string
}

export interface LocalSyncState {
  readonly schemaVersion: 1
  readonly appliedSnapshotId: string | null
  /** Keyed by `rootId|relativePath`. */
  readonly files: Readonly<Record<string, AppliedFileState>>
}

export interface LocalFileProbeInput {
  readonly rootId: RootId
  readonly relativePath: string
  readonly absolutePath: string
}

export interface LocalFileProbe {
  /** Returns the SHA-256 of a regular file, or undefined when it does not exist. */
  hashOf(input: LocalFileProbeInput): Promise<string | undefined>
}

export interface BlobSource {
  read(hash: string): Promise<Uint8Array>
}

export type PlanAction = 'create' | 'update' | 'unchanged' | 'delete' | 'conflict' | 'blocked'

export interface PlanEntry {
  readonly id: string
  readonly group: GroupId
  readonly rootId: RootId
  readonly relativePath: string
  readonly targetPath?: string
  readonly action: PlanAction
  readonly localHash?: string
  readonly remoteHash?: string
  readonly size?: number
  readonly reason?: string
}

export interface PlanIssue {
  readonly code: string
  readonly target: string
  readonly message: string
}

export interface PlanSummary {
  readonly create: number
  readonly update: number
  readonly unchanged: number
  readonly delete: number
  readonly conflict: number
  readonly blocked: number
}

export interface SyncPlan {
  readonly schemaVersion: 1
  readonly planId: string
  readonly manifestSnapshotId: string
  readonly direction: 'apply'
  readonly createdAt: string
  readonly mode: SyncMode
  readonly entries: readonly PlanEntry[]
  readonly summary: PlanSummary
  readonly warnings: readonly PlanIssue[]
  readonly blockers: readonly PlanIssue[]
}
