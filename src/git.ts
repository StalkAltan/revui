/**
 * Git operations module for loading uncommitted changes
 */

import { $ } from "bun"

// Raw Git Output Structure
export interface UncommittedChanges {
  files: FileChange[]
}

export interface FileChange {
  path: string
  status: "added" | "modified" | "deleted" | "renamed" | "copied" | "untracked"
  staged: boolean
  diff: string // Raw unified diff from git (or synthetic for untracked)
}

// Mapped Format for Diff Viewer
export interface DiffEntry {
  name: string // Display name (e.g., "src/index.ts")
  filetype: string // For syntax highlighting
  diff: string // Unified diff string
}

// Internal types
interface FileStatus {
  path: string
  origPath?: string // For renames
  stagedStatus: string
  unstagedStatus: string
}

/**
 * Execute git command and return stdout
 */
async function execGit(args: string[]): Promise<string> {
  const result = await $`git ${args}`.quiet().nothrow()
  if (result.exitCode !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr.toString()}`)
  }
  return result.stdout.toString()
}

/**
 * Parse git status --porcelain output
 */
function parseGitStatus(output: string): FileStatus[] {
  const files: FileStatus[] = []
  const lines = output.split("\n").filter((line) => line.length > 0)

  for (const line of lines) {
    // Format: XY PATH or XY ORIG_PATH -> PATH (for renames)
    const stagedStatus = line[0]
    const unstagedStatus = line[1]
    const pathPart = line.slice(3)

    // Handle renames: "R  old.ts -> new.ts"
    const renameMatch = pathPart.match(/^(.+) -> (.+)$/)
    if (renameMatch) {
      files.push({
        path: renameMatch[2],
        origPath: renameMatch[1],
        stagedStatus,
        unstagedStatus,
      })
    } else {
      files.push({
        path: pathPart,
        stagedStatus,
        unstagedStatus,
      })
    }
  }

  return files
}

/**
 * Convert git status code to our status type
 */
function statusCodeToType(
  code: string
): "added" | "modified" | "deleted" | "renamed" | "copied" | "untracked" {
  switch (code) {
    case "A":
      return "added"
    case "M":
      return "modified"
    case "D":
      return "deleted"
    case "R":
      return "renamed"
    case "C":
      return "copied"
    case "?":
      return "untracked"
    default:
      return "modified"
  }
}

/**
 * Split combined diff into per-file diffs
 */
function splitDiffByFile(combinedDiff: string): Map<string, string> {
  const diffs = new Map<string, string>()

  // Split by "diff --git" headers
  const parts = combinedDiff.split(/(?=^diff --git )/m)

  for (const part of parts) {
    if (!part.trim()) continue

    // Extract filename from "diff --git a/path b/path" or "+++ b/path"
    const gitMatch = part.match(/^diff --git a\/(.+?) b\/(.+)$/m)
    const plusMatch = part.match(/^\+\+\+ (?:b\/)?(.+)$/m)

    const path = plusMatch?.[1] || gitMatch?.[2]
    if (path) {
      diffs.set(path, part)
    }
  }

  return diffs
}

/**
 * Infer filetype from filename extension
 */
function inferFiletype(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() || ""

  const extMap: Record<string, string> = {
    ts: "typescript",
    tsx: "typescript",
    js: "javascript",
    jsx: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    json: "json",
    md: "markdown",
    py: "python",
    go: "go",
    rs: "rust",
    rb: "ruby",
    java: "java",
    kt: "kotlin",
    swift: "swift",
    c: "c",
    cpp: "cpp",
    h: "c",
    hpp: "cpp",
    cs: "csharp",
    php: "php",
    html: "html",
    css: "css",
    scss: "scss",
    less: "less",
    yaml: "yaml",
    yml: "yaml",
    toml: "toml",
    xml: "xml",
    sh: "bash",
    bash: "bash",
    zsh: "bash",
    fish: "fish",
    sql: "sql",
    graphql: "graphql",
    gql: "graphql",
    vue: "vue",
    svelte: "svelte",
    astro: "astro",
  }

  return extMap[ext] || "text"
}

/**
 * Generate synthetic diff for untracked file (all lines as additions)
 */
async function generateUntrackedDiff(path: string): Promise<string> {
  try {
    const content = await Bun.file(path).text()
    const lines = content.split("\n")

    // Remove trailing empty line if file ends with newline
    if (lines.length > 0 && lines[lines.length - 1] === "") {
      lines.pop()
    }

    const lineCount = lines.length
    const addedLines = lines.map((line) => `+${line}`).join("\n")

    return `--- /dev/null
+++ b/${path}
@@ -0,0 +1,${lineCount} @@
${addedLines}`
  } catch (error) {
    // If we can't read the file, return a minimal diff
    return `--- /dev/null
+++ b/${path}
@@ -0,0 +1,1 @@
+(unable to read file)`
  }
}

/**
 * Get all uncommitted changes (raw git data)
 */
export async function getUncommittedChanges(): Promise<UncommittedChanges> {
  // Get list of changed files with status codes
  let statusOutput: string
  try {
    statusOutput = await execGit(["status", "--porcelain"])
  } catch {
    // Not a git repository or other error
    return { files: [] }
  }

  if (!statusOutput.trim()) {
    return { files: [] }
  }

  const fileStatuses = parseGitStatus(statusOutput)

  // Get combined diff of all uncommitted changes (staged + unstaged)
  let combinedDiff = ""
  try {
    combinedDiff = await execGit(["diff", "HEAD"])
  } catch {
    // Empty repository (no HEAD), try just `git diff`
    try {
      combinedDiff = await execGit(["diff"])
    } catch {
      // No diff available
    }
  }

  // Also get staged-only diff for files that are only staged
  let stagedDiff = ""
  try {
    stagedDiff = await execGit(["diff", "--cached"])
  } catch {
    // Ignore errors
  }

  // Split diffs by file
  const diffsByFile = splitDiffByFile(combinedDiff)
  const stagedDiffsByFile = splitDiffByFile(stagedDiff)

  // Build file changes
  const files: FileChange[] = []

  for (const status of fileStatuses) {
    const isUntracked = status.stagedStatus === "?" && status.unstagedStatus === "?"
    const isStaged = status.stagedStatus !== " " && status.stagedStatus !== "?"
    const statusCode = isStaged ? status.stagedStatus : status.unstagedStatus

    let diff: string

    if (isUntracked) {
      // Generate synthetic diff for untracked files
      diff = await generateUntrackedDiff(status.path)
    } else {
      // Get diff from combined diff or staged diff
      diff = diffsByFile.get(status.path) || stagedDiffsByFile.get(status.path) || ""
    }

    files.push({
      path: status.path,
      status: statusCodeToType(statusCode),
      staged: isStaged,
      diff,
    })
  }

  return { files }
}

/**
 * Map to diff viewer format
 */
export function mapToDiffEntries(changes: UncommittedChanges): DiffEntry[] {
  return changes.files
    .filter((file) => file.diff) // Only include files with diffs
    .map((file) => ({
      name: file.path,
      filetype: inferFiletype(file.path),
      diff: file.diff,
    }))
}
