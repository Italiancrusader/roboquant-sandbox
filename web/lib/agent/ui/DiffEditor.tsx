import { DiffEditor as MonacoDiffEditor } from "@monaco-editor/react"
import { FileChange } from "../types"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useTheme } from "next-themes"

interface DiffEditorProps {
  change: FileChange
  open: boolean
  onClose: () => void
  onApprove: () => void
  onReject: () => void
}

export function DiffEditor({ 
  change, 
  open, 
  onClose, 
  onApprove, 
  onReject 
}: DiffEditorProps) {
  const { resolvedTheme } = useTheme()
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl h-[80vh]">
        <DialogHeader>
          <DialogTitle>
            Review Changes: {change.path}
          </DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 h-full">
          <MonacoDiffEditor
            original={change.oldContent || ""}
            modified={change.newContent || ""}
            language={getLanguageFromPath(change.path)}
            theme={resolvedTheme === "dark" ? "vs-dark" : "vs"}
            options={{
              readOnly: false,
              renderSideBySide: true,
              minimap: { enabled: false }
            }}
          />
        </div>
        
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={onReject}>
            Reject
          </Button>
          <Button onClick={onApprove}>
            Approve Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function getLanguageFromPath(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase()
  
  const languageMap: Record<string, string> = {
    ts: "typescript",
    tsx: "typescript",
    js: "javascript",
    jsx: "javascript",
    json: "json",
    md: "markdown",
    py: "python",
    rs: "rust",
    go: "go",
    java: "java",
    cpp: "cpp",
    c: "c",
    cs: "csharp",
    php: "php",
    rb: "ruby",
    swift: "swift",
    kt: "kotlin",
    scala: "scala",
    sh: "shell",
    yaml: "yaml",
    yml: "yaml",
    toml: "toml",
    sql: "sql",
    graphql: "graphql",
    html: "html",
    css: "css",
    scss: "scss",
    less: "less",
    xml: "xml"
  }
  
  return languageMap[ext || ""] || "plaintext"
}