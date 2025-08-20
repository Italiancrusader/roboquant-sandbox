import { FileChange } from "../types"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Checkbox } from "@/components/ui/checkbox"
import { useState } from "react"
import { FileIcon, Plus, Edit, Trash } from "lucide-react"

interface ApprovalPanelProps {
  changes: FileChange[]
  onApprove: (approvedPaths: string[]) => void
  onReject: () => void
}

export function ApprovalPanel({ changes, onApprove, onReject }: ApprovalPanelProps) {
  const [selected, setSelected] = useState<string[]>(
    changes.map(c => c.path)
  )

  const handleToggle = (path: string) => {
    setSelected(prev => 
      prev.includes(path) 
        ? prev.filter(p => p !== path)
        : [...prev, path]
    )
  }

  const handleApprove = () => {
    onApprove(selected)
  }

  const getIcon = (type: FileChange["type"]) => {
    switch (type) {
      case "create":
        return <Plus className="w-3 h-3 text-green-600" />
      case "modify":
        return <Edit className="w-3 h-3 text-blue-600" />
      case "delete":
        return <Trash className="w-3 h-3 text-red-600" />
    }
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b">
        <h3 className="text-sm font-medium">Pending Changes</h3>
        <p className="text-xs text-muted-foreground mt-1">
          Review and approve changes before they're applied
        </p>
      </div>

      <ScrollArea className="flex-1 p-3">
        <div className="space-y-2">
          {changes.map((change) => (
            <div
              key={change.path}
              className="flex items-start gap-2 p-2 rounded border hover:bg-muted/30"
            >
              <Checkbox
                checked={selected.includes(change.path)}
                onCheckedChange={() => handleToggle(change.path)}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  {getIcon(change.type)}
                  <FileIcon className="w-3 h-3" />
                  <span className="text-xs font-mono truncate">
                    {change.path}
                  </span>
                </div>
                {change.type === "modify" && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Modified content
                  </div>
                )}
                {change.type === "create" && (
                  <div className="text-xs text-muted-foreground mt-1">
                    New file will be created
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      <div className="p-3 border-t flex gap-2">
        <Button
          size="sm"
          variant="default"
          onClick={handleApprove}
          disabled={selected.length === 0}
          className="flex-1"
        >
          Approve ({selected.length})
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={onReject}
          className="flex-1"
        >
          Reject All
        </Button>
      </div>
    </div>
  )
}