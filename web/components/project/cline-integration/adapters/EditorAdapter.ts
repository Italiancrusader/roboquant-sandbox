/**
 * EditorAdapter - Adapts editor operations for Cline
 */

import * as monaco from "monaco-editor"

export class EditorAdapter {
  private editor: monaco.editor.IStandaloneCodeEditor | undefined

  constructor(editor: monaco.editor.IStandaloneCodeEditor | undefined) {
    this.editor = editor
  }

  setEditor(editor: monaco.editor.IStandaloneCodeEditor | undefined) {
    this.editor = editor
  }

  async openFile(path: string): Promise<void> {
    // This would typically trigger opening a file in the editor
    // You'll need to implement this based on your app's file opening logic
    console.log("Opening file:", path)
    
    // Emit an event or call a callback to open the file in the main editor
    window.dispatchEvent(new CustomEvent("cline:openFile", { detail: { path } }))
  }

  async getSelection(): Promise<string> {
    if (!this.editor) {
      return ""
    }

    const editor = this.editor

    const selection = editor.getSelection()
    if (!selection) {
      return ""
    }

    const model = editor.getModel()
    if (!model) {
      return ""
    }

    return model.getValueInRange(selection)
  }

  async replaceSelection(text: string): Promise<void> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    const selection = editor.getSelection()
    if (!selection) {
      throw new Error("No selection to replace")
    }

    // Replace the selected text
    editor.executeEdits("cline", [
      {
        range: selection,
        text: text,
        forceMoveMarkers: true,
      },
    ])

    // Focus the editor
    editor.focus()
  }

  async insertText(text: string, line?: number, column?: number): Promise<void> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    const position = line && column
      ? new monaco.Position(line, column)
      : editor.getPosition() || new monaco.Position(1, 1)

    editor.executeEdits("cline", [
      {
        range: new monaco.Range(
          position.lineNumber,
          position.column,
          position.lineNumber,
          position.column
        ),
        text: text,
        forceMoveMarkers: true,
      },
    ])

    // Focus the editor
    editor.focus()
  }

  async getContent(): Promise<string> {
    const editor = this.editor
    if (!editor) {
      return ""
    }

    const model = editor.getModel()
    if (!model) {
      return ""
    }

    return model.getValue()
  }

  async setContent(content: string): Promise<void> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    const model = editor.getModel()
    if (!model) {
      throw new Error("Editor model not available")
    }

    model.setValue(content)
  }

  async getCursorPosition(): Promise<{ line: number; column: number }> {
    const editor = this.editor
    if (!editor) {
      return { line: 1, column: 1 }
    }

    const position = editor.getPosition()
    if (!position) {
      return { line: 1, column: 1 }
    }

    return {
      line: position.lineNumber,
      column: position.column,
    }
  }

  async setCursorPosition(line: number, column: number): Promise<void> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    const position = new monaco.Position(line, column)
    editor.setPosition(position)
    editor.revealPositionInCenter(position)
    editor.focus()
  }

  async showDiff(original: string, modified: string): Promise<void> {
    // Create a diff editor or show diff in a modal
    // This is a simplified version - you might want to use Monaco's diff editor
    window.dispatchEvent(
      new CustomEvent("cline:showDiff", {
        detail: { original, modified },
      })
    )
  }

  async highlightLines(startLine: number, endLine: number): Promise<void> {
    const editor = this.editor
    if (!editor) {
      return
    }

    // Create decorations for highlighting
    const decorations = editor.createDecorationsCollection([
      {
        range: new monaco.Range(startLine, 1, endLine, 1),
        options: {
          isWholeLine: true,
          className: "cline-highlight-line",
          glyphMarginClassName: "cline-highlight-glyph",
        },
      },
    ])

    // Remove decorations after 3 seconds
    setTimeout(() => {
      decorations.clear()
    }, 3000)
  }

  async addInlineDecoration(
    line: number,
    column: number,
    text: string,
    className?: string
  ): Promise<string> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    const decorationId = `cline-decoration-${Date.now()}`
    
    const decorations: monaco.editor.IEditorDecorationsCollection = editor.createDecorationsCollection([
      {
        range: new monaco.Range(line, column, line, column),
        options: {
          after: {
            content: text,
            inlineClassName: className || "cline-inline-decoration",
          },
        },
      },
    ])

    // Store decoration for later removal
    (window as any)[decorationId] = decorations

    return decorationId
  }

  async removeDecoration(decorationId: string): Promise<void> {
    const decorations = (window as any)[decorationId]
    if (decorations) {
      decorations.clear()
      delete (window as any)[decorationId]
    }
  }

  async getLanguage(): Promise<string> {
    const editor = this.editor
    if (!editor) {
      return "plaintext"
    }

    const model = editor.getModel()
    if (!model) {
      return "plaintext"
    }

    return model.getLanguageId()
  }

  async setLanguage(languageId: string): Promise<void> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    const model = editor.getModel()
    if (!model) {
      throw new Error("Editor model not available")
    }

    monaco.editor.setModelLanguage(model, languageId)
  }

  async format(): Promise<void> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    await editor.getAction("editor.action.formatDocument")?.run()
  }

  async undo(): Promise<void> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    editor.trigger("cline", "undo", null)
  }

  async redo(): Promise<void> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    editor.trigger("cline", "redo", null)
  }

  async find(searchString: string): Promise<void> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    const model = editor.getModel()
    if (!model) {
      throw new Error("Editor model not available")
    }

    const matches = model.findMatches(
      searchString,
      true,
      false,
      false,
      null,
      true
    )

    if (matches.length > 0) {
      editor.setSelection(matches[0].range)
      editor.revealRangeInCenter(matches[0].range)
    }
  }

  async replace(searchString: string, replaceString: string, all: boolean = false): Promise<void> {
    const editor = this.editor
    if (!editor) {
      throw new Error("Editor not available")
    }

    const model = editor.getModel()
    if (!model) {
      throw new Error("Editor model not available")
    }

    if (all) {
      const matches = model.findMatches(
        searchString,
        true,
        false,
        false,
        null,
        true
      )

      const edits = matches.map((match) => ({
        range: match.range,
        text: replaceString,
      }))

      editor.executeEdits("cline", edits)
    } else {
      const selection = editor.getSelection()
      if (selection) {
        const text = model.getValueInRange(selection)
        if (text === searchString) {
          editor.executeEdits("cline", [
            {
              range: selection,
              text: replaceString,
              forceMoveMarkers: true,
            },
          ])
        }
      }
    }
  }
}