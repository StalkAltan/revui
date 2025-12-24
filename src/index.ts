/**
 * Diff Viewer Example - Raw OpenTUI Core
 *
 * This example demonstrates using OpenTUI's core rendering primitives directly
 * without any framework bindings (no Solid, React, or Vue).
 */

import {
  createCliRenderer,
  NavigableDiffRenderable,
  NavigableDiffEvents,
  BoxRenderable,
  TextRenderable,
  SyntaxStyle,
  type CliRenderer,
  type KeyEvent,
  type NavigableLineInfo,
} from "../opentui/packages/core/src/index"
import { parseColor, type RGBA } from "../opentui/packages/core/src/lib/RGBA"

// Theme configuration
interface Theme {
  name: string
  backgroundColor: string
  borderColor: string
  addedBg: string
  removedBg: string
  contextBg: string
  addedSignColor: string
  removedSignColor: string
  lineNumberFg: string
  lineNumberBg: string
  addedLineNumberBg: string
  removedLineNumberBg: string
  selectionBg: string
  selectionFg: string
  syntaxStyle: Record<string, { fg: RGBA; bold?: boolean; italic?: boolean }>
}

const themes: Theme[] = [
  {
    name: "GitHub Dark",
    backgroundColor: "#0D1117",
    borderColor: "#4ECDC4",
    addedBg: "#1a4d1a",
    removedBg: "#4d1a1a",
    contextBg: "transparent",
    addedSignColor: "#22c55e",
    removedSignColor: "#ef4444",
    lineNumberFg: "#6b7280",
    lineNumberBg: "#161b22",
    addedLineNumberBg: "#0d3a0d",
    removedLineNumberBg: "#3a0d0d",
    selectionBg: "#264F78",
    selectionFg: "#FFFFFF",
    syntaxStyle: {
      keyword: { fg: parseColor("#FF7B72"), bold: true },
      "keyword.import": { fg: parseColor("#FF7B72"), bold: true },
      string: { fg: parseColor("#A5D6FF") },
      comment: { fg: parseColor("#8B949E"), italic: true },
      number: { fg: parseColor("#79C0FF") },
      boolean: { fg: parseColor("#79C0FF") },
      constant: { fg: parseColor("#79C0FF") },
      function: { fg: parseColor("#D2A8FF") },
      "function.call": { fg: parseColor("#D2A8FF") },
      constructor: { fg: parseColor("#FFA657") },
      type: { fg: parseColor("#FFA657") },
      operator: { fg: parseColor("#FF7B72") },
      variable: { fg: parseColor("#E6EDF3") },
      property: { fg: parseColor("#79C0FF") },
      bracket: { fg: parseColor("#F0F6FC") },
      punctuation: { fg: parseColor("#F0F6FC") },
      default: { fg: parseColor("#E6EDF3") },
    },
  },
  {
    name: "Dracula",
    backgroundColor: "#282A36",
    borderColor: "#BD93F9",
    addedBg: "#2d4737",
    removedBg: "#4d2d37",
    contextBg: "transparent",
    addedSignColor: "#50FA7B",
    removedSignColor: "#FF5555",
    lineNumberFg: "#6272A4",
    lineNumberBg: "#21222C",
    addedLineNumberBg: "#1f3626",
    removedLineNumberBg: "#3a2328",
    selectionBg: "#44475A",
    selectionFg: "#F8F8F2",
    syntaxStyle: {
      keyword: { fg: parseColor("#FF79C6"), bold: true },
      "keyword.import": { fg: parseColor("#FF79C6"), bold: true },
      string: { fg: parseColor("#F1FA8C") },
      comment: { fg: parseColor("#6272A4"), italic: true },
      number: { fg: parseColor("#BD93F9") },
      boolean: { fg: parseColor("#BD93F9") },
      constant: { fg: parseColor("#BD93F9") },
      function: { fg: parseColor("#50FA7B") },
      "function.call": { fg: parseColor("#50FA7B") },
      constructor: { fg: parseColor("#FFB86C") },
      type: { fg: parseColor("#8BE9FD") },
      operator: { fg: parseColor("#FF79C6") },
      variable: { fg: parseColor("#F8F8F2") },
      property: { fg: parseColor("#8BE9FD") },
      bracket: { fg: parseColor("#F8F8F2") },
      punctuation: { fg: parseColor("#F8F8F2") },
      default: { fg: parseColor("#F8F8F2") },
    },
  },
  {
    name: "One Dark",
    backgroundColor: "#282c34",
    borderColor: "#61afef",
    addedBg: "#2d4a2d",
    removedBg: "#4d2d2d",
    contextBg: "transparent",
    addedSignColor: "#98c379",
    removedSignColor: "#e06c75",
    lineNumberFg: "#636d83",
    lineNumberBg: "#21252b",
    addedLineNumberBg: "#1e3a1e",
    removedLineNumberBg: "#3a1e1e",
    selectionBg: "#3E4451",
    selectionFg: "#abb2bf",
    syntaxStyle: {
      keyword: { fg: parseColor("#c678dd"), bold: true },
      "keyword.import": { fg: parseColor("#c678dd"), bold: true },
      string: { fg: parseColor("#98c379") },
      comment: { fg: parseColor("#5c6370"), italic: true },
      number: { fg: parseColor("#d19a66") },
      boolean: { fg: parseColor("#d19a66") },
      constant: { fg: parseColor("#d19a66") },
      function: { fg: parseColor("#61afef") },
      "function.call": { fg: parseColor("#61afef") },
      constructor: { fg: parseColor("#e5c07b") },
      type: { fg: parseColor("#e5c07b") },
      operator: { fg: parseColor("#56b6c2") },
      variable: { fg: parseColor("#abb2bf") },
      property: { fg: parseColor("#e06c75") },
      bracket: { fg: parseColor("#abb2bf") },
      punctuation: { fg: parseColor("#abb2bf") },
      default: { fg: parseColor("#abb2bf") },
    },
  },
]

// Example diffs
const exampleDiffs = [
  {
    name: "TypeScript Calculator",
    filetype: "typescript",
    diff: `--- a/calculator.ts
+++ b/calculator.ts
@@ -1,13 +1,20 @@
 class Calculator {
   add(a: number, b: number): number {
     return a + b;
   }
 
-  subtract(a: number, b: number): number {
-    return a - b;
+  subtract(a: number, b: number, c: number = 0): number {
+    return a - b - c;
   }
 
   multiply(a: number, b: number): number {
     return a * b;
   }
+
+  divide(a: number, b: number): number {
+    if (b === 0) {
+      throw new Error("Division by zero");
+    }
+    return a / b;
+  }
 }`,
  },
  {
    name: "JSON Config",
    filetype: "json",
    diff: `--- a/config.json
+++ b/config.json
@@ -1,9 +1,15 @@
 {
-  "name": "my-app",
-  "version": "1.0.0",
+  "name": "my-awesome-app",
+  "version": "2.0.0",
   "config": {
-    "port": 3000,
-    "host": "localhost"
+    "port": 8080,
+    "host": "0.0.0.0",
+    "ssl": true,
+    "timeout": 30000
   },
-  "debug": false
+  "debug": true,
+  "features": {
+    "analytics": true,
+    "logging": "verbose"
+  }
 }`,
  },
  {
    name: "Markdown README",
    filetype: "markdown",
    diff: `--- a/README.md
+++ b/README.md
@@ -1,12 +1,21 @@
 # Project Name
 
-A simple project description.
+A comprehensive project description with detailed features.
 
 ## Features
 
-- Feature 1
-- Feature 2
+- **Feature 1**: Enhanced with new capabilities
+- **Feature 2**: Now supports multiple formats
+- **Feature 3**: Added real-time synchronization
 
 ## Installation
 
-\`npm install\`
+\`\`\`bash
+npm install
+# or
+yarn install
+\`\`\`
+
+## Usage
+
+See the [documentation](./docs) for detailed usage instructions.`,
  },
]

// App state
let currentView: "unified" | "split" = "unified"
let showLineNumbers = true
let currentWrapMode: "none" | "word" = "none"
let currentThemeIndex = 0
let currentDiffIndex = 0
let showHelp = false
let concealEnabled = true

// UI components
let renderer: CliRenderer
let container: BoxRenderable
let titleBox: BoxRenderable
let diffRenderable: NavigableDiffRenderable
let statusBar: TextRenderable
let helpModal: BoxRenderable
let syntaxStyle: SyntaxStyle

function updateStatusBar() {
  if (!statusBar || !diffRenderable) return

  const lineInfo = diffRenderable.currentLine
  const lineIndex = diffRenderable.currentLineIndex
  const totalLines = diffRenderable.lineCount

  if (!lineInfo) {
    statusBar.content = "No diff loaded"
    return
  }

  const lineType = lineInfo.type === "add" ? "+" : lineInfo.type === "remove" ? "-" : " "
  const lineNum = lineInfo.rightLineNum ?? lineInfo.leftLineNum ?? "?"

  statusBar.content = `Line ${lineIndex + 1}/${totalLines} [${lineType}] L${lineNum} | j/k or arrows to navigate | ? for help`
}

function applyTheme(themeIndex: number) {
  const theme = themes[themeIndex]

  renderer.setBackgroundColor(theme.backgroundColor)
  titleBox.borderColor = theme.borderColor
  titleBox.backgroundColor = theme.backgroundColor
  helpModal.borderColor = theme.borderColor
  helpModal.backgroundColor = theme.backgroundColor

  // Update title
  const diffName = exampleDiffs[currentDiffIndex].name
  titleBox.title = `Diff Viewer - ${theme.name} - ${diffName}`

  // Recreate syntax style
  if (syntaxStyle) {
    syntaxStyle.destroy()
  }
  syntaxStyle = SyntaxStyle.fromStyles(theme.syntaxStyle)

  // Update diff renderable
  diffRenderable.syntaxStyle = syntaxStyle
  diffRenderable.addedBg = theme.addedBg
  diffRenderable.removedBg = theme.removedBg
  diffRenderable.contextBg = theme.contextBg
  diffRenderable.addedSignColor = theme.addedSignColor
  diffRenderable.removedSignColor = theme.removedSignColor
  diffRenderable.lineNumberFg = theme.lineNumberFg
  diffRenderable.lineNumberBg = theme.lineNumberBg
  diffRenderable.addedLineNumberBg = theme.addedLineNumberBg
  diffRenderable.removedLineNumberBg = theme.removedLineNumberBg
  diffRenderable.selectionBg = theme.selectionBg
  diffRenderable.selectionFg = theme.selectionFg
}

function handleKeypress(key: KeyEvent) {
  // Toggle help
  if (key.raw === "?") {
    showHelp = !showHelp
    helpModal.visible = showHelp
    return
  }

  // Don't process other keys when help is showing
  if (showHelp) {
    if (key.name === "escape") {
      showHelp = false
      helpModal.visible = false
    }
    return
  }

  // Let the navigable diff handle navigation keys
  if (diffRenderable.handleKeyPress(key)) {
    return
  }

  switch (key.name) {
    case "v":
      if (!key.ctrl && !key.meta) {
        currentView = currentView === "unified" ? "split" : "unified"
        diffRenderable.view = currentView
      }
      break

    case "l":
      if (!key.ctrl && !key.meta) {
        showLineNumbers = !showLineNumbers
        diffRenderable.showLineNumbers = showLineNumbers
      }
      break

    case "w":
      if (!key.ctrl && !key.meta) {
        currentWrapMode = currentWrapMode === "none" ? "word" : "none"
        diffRenderable.wrapMode = currentWrapMode
      }
      break

    case "t":
      if (!key.ctrl && !key.meta) {
        currentThemeIndex = (currentThemeIndex + 1) % themes.length
        applyTheme(currentThemeIndex)
      }
      break

    case "d":
      if (!key.ctrl && !key.meta) {
        currentDiffIndex = (currentDiffIndex + 1) % exampleDiffs.length
        const diff = exampleDiffs[currentDiffIndex]
        diffRenderable.diff = diff.diff
        diffRenderable.filetype = diff.filetype
        applyTheme(currentThemeIndex) // Update title
        updateStatusBar() // Update status bar with new diff info
      }
      break

    case "o":
      if (!key.ctrl && !key.meta) {
        concealEnabled = !concealEnabled
        diffRenderable.conceal = concealEnabled
      }
      break
  }
}

async function main() {
  const theme = themes[currentThemeIndex]
  const diff = exampleDiffs[currentDiffIndex]

  // Create renderer
  renderer = await createCliRenderer({
    exitOnCtrlC: true,
    targetFps: 60,
  })

  renderer.setBackgroundColor(theme.backgroundColor)
  renderer.start()

  // Create main container
  container = new BoxRenderable(renderer, {
    id: "container",
    padding: 1,
    flexDirection: "column",
  })
  renderer.root.add(container)

  // Create title bar
  titleBox = new BoxRenderable(renderer, {
    id: "title-box",
    height: 3,
    border: true,
    borderStyle: "double",
    borderColor: theme.borderColor,
    backgroundColor: theme.backgroundColor,
    title: `Diff Viewer - ${theme.name} - ${diff.name}`,
    titleAlignment: "center",
  })
  container.add(titleBox)

  // Instructions
  const instructions = new TextRenderable(renderer, {
    id: "instructions",
    content: "Press ? for keybindings",
    fg: "#888888",
  })
  titleBox.add(instructions)

  // Create syntax style
  syntaxStyle = SyntaxStyle.fromStyles(theme.syntaxStyle)

  // Create navigable diff renderable
  diffRenderable = new NavigableDiffRenderable(renderer, {
    id: "diff-display",
    diff: diff.diff,
    view: currentView,
    filetype: diff.filetype,
    syntaxStyle,
    showLineNumbers,
    wrapMode: currentWrapMode,
    conceal: concealEnabled,
    addedBg: theme.addedBg,
    removedBg: theme.removedBg,
    contextBg: theme.contextBg,
    addedSignColor: theme.addedSignColor,
    removedSignColor: theme.removedSignColor,
    lineNumberFg: theme.lineNumberFg,
    lineNumberBg: theme.lineNumberBg,
    addedLineNumberBg: theme.addedLineNumberBg,
    removedLineNumberBg: theme.removedLineNumberBg,
    selectionBg: theme.selectionBg,
    selectionFg: theme.selectionFg,
    flexGrow: 1,
    flexShrink: 1,
    // Cursor styling
    cursorMarker: "▶",
    cursorMarkerColor: "#00FFFF",
    cursorLineBg: "rgba(255,255,255,0.1)",
    cursorLineGutterBg: "rgba(255,255,255,0.15)",
  })
  container.add(diffRenderable)

  // Listen for line changes to update status bar
  diffRenderable.on(NavigableDiffEvents.LINE_CHANGED, (_index: number, _lineInfo: NavigableLineInfo | null) => {
    updateStatusBar()
  })

  // Create status bar
  statusBar = new TextRenderable(renderer, {
    id: "status-bar",
    content: "",
    fg: "#888888",
    height: 1,
    flexShrink: 0,
  })
  container.add(statusBar)

  // Initial status bar update (after a microtask to ensure navigation data is built)
  queueMicrotask(() => updateStatusBar())

  // Create help modal (hidden by default)
  helpModal = new BoxRenderable(renderer, {
    id: "help-modal",
    position: "absolute",
    left: "50%",
    top: "50%",
    width: 55,
    height: 18,
    marginLeft: -27,
    marginTop: -9,
    border: true,
    borderStyle: "double",
    borderColor: theme.borderColor,
    backgroundColor: theme.backgroundColor,
    title: "Keybindings",
    titleAlignment: "center",
    padding: 2,
    zIndex: 100,
    visible: false,
  })

  const helpContent = new TextRenderable(renderer, {
    id: "help-content",
    content: `Navigation:
  j / Down : Move cursor down
  k / Up   : Move cursor up

View Controls:
  V : Toggle view mode (Unified/Split)
  L : Toggle line numbers
  W : Toggle wrap mode (None/Word)
  O : Toggle conceal (hide/show markup)

Theme & Content:
  T : Cycle through themes
  D : Cycle through diff examples

Other:
  ? : Toggle this help screen
  Ctrl+C : Exit`,
    fg: "#E6EDF3",
  })
  helpModal.add(helpContent)
  renderer.root.add(helpModal)

  // Setup keyboard handler
  renderer.keyInput.on("keypress", handleKeypress)
}

// Run the app
main().catch(console.error)
