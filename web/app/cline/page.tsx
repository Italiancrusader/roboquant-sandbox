/**
 * Cline Standalone Page
 * This page hosts the Cline AI assistant in an iframe-friendly environment
 */

"use client"

import ClineChat from "@/components/cline-ui/ClineChat"

export default function ClinePage() {
  return (
    <div className="w-full h-screen bg-background">
      <ClineChat />
    </div>
  )
}