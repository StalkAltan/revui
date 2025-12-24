# NavigableDiffRenderable Implementation Plan

## Overview

Create a new focusable `NavigableDiffRenderable` class that extends `DiffRenderable`, adding keyboard navigation through all diff lines with a cursor marker (`▶`) and line highlighting.

## Requirements

1. **All lines navigable** - context, add, and remove lines
2. **Two visual styles** (cursor now, selection later):
   - Cursor marker (`▶`) in gutter showing current position
   - Line background highlight for cursor line
   - (Future) Box/border for explicitly selected lines
3. **New class** extending `DiffRenderable`
4. **Keybindings**: `move-up` and `move-down` initially, extensible for more motions
5. **Split view coordination**: Navigation follows the "result" (right) side; left marker stays on last real line of a block when right side has more lines

## Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `opentui/packages/core/src/renderables/NavigableDiff.ts` | **Create** | New navigable diff class |
| `opentui/packages/core/src/renderables/Diff.ts` | **Modify** | Change some `private` to `protected` |
| `opentui/packages/core/src/renderables/index.ts` | **Modify** | Export the new class |

---

## Types

```typescript
export type DiffNavigationAction = "move-up" | "move-down"

export type DiffNavigationKeyBinding = KeyBinding<DiffNavigationAction>

export interface NavigableLineInfo {
  type: "context" | "add" | "remove"
  leftLineNum?: number
  rightLineNum?: number
  content: string
}

export interface NavigableDiffRenderableOptions extends DiffRenderableOptions {
  // Cursor styling
  cursorMarker?: string              // Default: "▶"
  cursorMarkerColor?: string | RGBA  // Default: cyan (#00FFFF)
  cursorLineBg?: string | RGBA       // Default: rgba(255,255,255,0.1)
  cursorLineGutterBg?: string | RGBA // Default: rgba(255,255,255,0.15)
  
  // Navigation
  initialLine?: number               // Default: 0
  keyBindings?: DiffNavigationKeyBinding[]
  keyAliasMap?: KeyAliasMap
}

export enum NavigableDiffEvents {
  LINE_CHANGED = "line-change",
}
```

### Internal Types

```typescript
interface NavigableLine {
  logicalIndex: number           // Index in the logical lines array
  type: "context" | "add" | "remove"
  leftLineNum?: number
  rightLineNum?: number
  content: string
  // For split view: tracks the corresponding index on each side
  leftLogicalIndex: number
  rightLogicalIndex: number
  // Track if this line is "empty" on either side (padding for alignment)
  leftIsEmpty: boolean
  rightIsEmpty: boolean
}
```

---

## Default Keybindings

```typescript
const defaultDiffNavigationKeybindings: DiffNavigationKeyBinding[] = [
  { name: "up", action: "move-up" },
  { name: "k", action: "move-up" },
  { name: "down", action: "move-down" },
  { name: "j", action: "move-down" },
]
```

---

## Class Structure

```typescript
export class NavigableDiffRenderable extends DiffRenderable {
  protected _focusable: boolean = true

  // Cursor styling
  private _cursorMarker: string
  private _cursorMarkerColor: RGBA
  private _cursorLineBg: RGBA
  private _cursorLineGutterBg: RGBA

  // Navigation state
  private _navigableLines: NavigableLine[] = []
  private _currentLineIndex: number = 0

  // Keybindings
  private _navKeyBindingsMap: Map<string, DiffNavigationAction>
  private _navKeyAliasMap: KeyAliasMap
  private _navKeyBindings: DiffNavigationKeyBinding[]

  // ... implementation
}
```

---

## Key Implementation Details

### 1. Building Navigation Data

Override the build methods to construct the `_navigableLines` array after the parent builds the view:

```typescript
protected buildUnifiedView(): void {
  super.buildUnifiedView()
  this.buildNavigationDataUnified()
  this.applyCursorStyling()
}

protected buildSplitView(): void {
  super.buildSplitView()
  this.buildNavigationDataSplit()
  this.applyCursorStyling()
}
```

#### Unified View Navigation Data

Parse the diff hunks to build `NavigableLine[]`:
- Each `+`, `-`, or ` ` line becomes a navigable line
- Track line numbers from both old and new sides
- For unified view, `leftLogicalIndex === rightLogicalIndex === logicalIndex`

#### Split View Navigation Data

More complex due to block alignment:
- Context lines: straightforward 1:1 mapping
- Change blocks (removes + adds): align and pair them
- Track `lastRealLeftIndex` to handle case (c) where left has fewer lines
- Navigation follows the RIGHT side (result)

Example:
```
Left (old)          Right (new)
▶ 8  removed        ▶  8  added      <- cursor here
     [empty]           9  added      <- left marker stays at 8
     [empty]          10  added      <- left marker stays at 8
```

### 2. Applying Cursor Styling

Use the `LineNumberRenderable` APIs to add cursor marker and background:

```typescript
private applyCursorStyling(): void {
  const currentLine = this._navigableLines[this._currentLineIndex]
  
  // Add cursor marker via lineSigns (before position)
  // Add cursor line background via lineColors
  
  if (this.view === "unified") {
    // Update leftSide only
  } else {
    // Update both leftSide and rightSide
    // Left uses leftLogicalIndex (stays on last real line)
    // Right uses rightLogicalIndex
  }
}
```

### 3. Keyboard Handling

```typescript
public handleKeyPress(key: KeyEvent): boolean {
  const bindingKey = getKeyBindingKey({
    name: key.name,
    ctrl: key.ctrl,
    shift: key.shift,
    meta: key.meta,
    super: key.super,
    action: "move-up" as DiffNavigationAction,
  })

  const action = this._navKeyBindingsMap.get(bindingKey)

  switch (action) {
    case "move-up":
      this.moveCursor(-1)
      return true
    case "move-down":
      this.moveCursor(1)
      return true
  }

  return false
}
```

### 4. Cursor Movement

```typescript
public moveCursor(delta: number): void {
  const newIndex = Math.max(0, Math.min(this._navigableLines.length - 1, this._currentLineIndex + delta))
  
  if (newIndex !== this._currentLineIndex) {
    const oldIndex = this._currentLineIndex
    this._currentLineIndex = newIndex
    
    // Clear old cursor styling
    this.clearCursorStyling(oldIndex)
    
    // Apply new cursor styling  
    this.applyCursorStyling()
    
    // Scroll to keep cursor visible
    this.scrollToCursor()
    
    // Emit event
    this.emit(NavigableDiffEvents.LINE_CHANGED, newIndex, this.getCurrentLineInfo())
    
    this.requestRender()
  }
}
```

### 5. Scroll Behavior

When cursor moves off-screen, automatically scroll to keep it visible.

---

## Public API

```typescript
// Getters
get currentLineIndex(): number
get currentLine(): NavigableLineInfo | null
get lineCount(): number

// Programmatic navigation
moveCursor(delta: number): void
goToLine(index: number): void

// Styling
get/set cursorMarker: string
get/set cursorMarkerColor: RGBA
get/set cursorLineBg: RGBA
get/set cursorLineGutterBg: RGBA
```

---

## Required Changes to DiffRenderable

Change from `private` to `protected`:

```typescript
protected leftSide: LineNumberRenderable | null = null
protected rightSide: LineNumberRenderable | null = null
protected leftCodeRenderable: CodeRenderable | null = null
protected rightCodeRenderable: CodeRenderable | null = null
protected _parsedDiff: StructuredPatch | null = null
```

---

## Implementation Tasks

| # | Task | Complexity |
|---|------|------------|
| 1 | Modify `Diff.ts`: Change `private` to `protected` for `leftSide`, `rightSide`, `_parsedDiff` | Low |
| 2 | Create `NavigableDiff.ts` with types and class skeleton | Low |
| 3 | Implement `buildNavigationDataUnified()` | Medium |
| 4 | Implement `buildNavigationDataSplit()` with block alignment tracking | Medium |
| 5 | Implement `applyCursorStyling()` for both views | Medium |
| 6 | Implement `handleKeyPress()` and `moveCursor()` | Low |
| 7 | Implement cursor clearing and re-styling on navigation | Medium |
| 8 | Add public API (getters, `goToLine()`) | Low |
| 9 | Update `index.ts` exports | Low |
| 10 | Test with sample diffs in both views | Medium |

---

## Future Considerations

1. **Selection (deferred)**: Box/border selection style for "actually selected lines" - the current plan implements only the cursor marker.

2. **More navigation actions**: `move-up-fast`, `move-down-fast`, `next-hunk`, `prev-hunk`, `next-change`, `prev-change`, etc.

3. **RGBA blending**: For cursor line background, ideally blend with existing diff line color rather than override.

4. **Scroll integration**: May need integration with `ScrollBox` parent or internal scroll tracking if diff exceeds viewport.
