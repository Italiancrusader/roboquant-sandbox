import { Tool } from "../types"

export const fetchWebContentTool: Tool = {
  name: "fetch_web_content",
  description: "Fetch and convert web content to markdown",
  parameters: {
    type: "object",
    properties: {
      url: {
        type: "string",
        description: "The URL to fetch content from"
      },
      selector: {
        type: "string",
        description: "Optional CSS selector to extract specific content"
      }
    },
    required: ["url"]
  }
}

export const analyzeImageTool: Tool = {
  name: "analyze_image",
  description: "Analyze an image and describe its contents",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Path to the image file"
      },
      question: {
        type: "string",
        description: "Optional specific question about the image"
      }
    },
    required: ["path"]
  }
}