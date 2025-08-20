import { ScrollArea } from "@/components/ui/scroll-area"
import { ChevronDown, ChevronRight, Brain } from "lucide-react"
import { useState } from "react"

interface ThinkingDisplayProps {
  thoughts: string[]
}

export function ThinkingDisplay({ thoughts }: ThinkingDisplayProps) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div className="h-full flex flex-col">
      <div 
        className="flex items-center gap-2 p-3 border-b cursor-pointer hover:bg-muted/50"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? (
          <ChevronDown className="w-4 h-4" />
        ) : (
          <ChevronRight className="w-4 h-4" />
        )}
        <Brain className="w-4 h-4" />
        <span className="text-sm font-medium">Agent Thinking</span>
        <span className="text-xs text-muted-foreground ml-auto">
          {thoughts.length} thoughts
        </span>
      </div>

      {expanded && (
        <ScrollArea className="flex-1 p-3">
          <div className="space-y-2">
            {thoughts.map((thought, index) => (
              <div
                key={index}
                className="text-xs p-2 bg-muted/30 rounded animate-in fade-in slide-in-from-top-1"
              >
                <span className="text-muted-foreground mr-2">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {thought}
              </div>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}