# Vision & Image Analysis Documentation

## Overview
Claude Sonnet 4 supports vision capabilities, allowing it to analyze images, diagrams, charts, and screenshots to provide insights and answer questions about visual content.

## Supported Image Formats
- **JPEG** (.jpg, .jpeg)
- **PNG** (.png)
- **GIF** (.gif) - non-animated
- **WebP** (.webp)

## Image Limitations
- **Maximum size**: 5MB per image
- **Maximum dimensions**: 8192 × 8192 pixels
- **Maximum images per request**: 20
- **Token usage**: ~1,600 tokens per image (varies by size)

## Basic Implementation

```typescript
import Anthropic from "@anthropic-ai/sdk"
import fs from "fs"

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
})

// Method 1: Base64 Encoding
async function analyzeImageBase64(imagePath: string, question: string) {
  const imageData = fs.readFileSync(imagePath)
  const base64Image = imageData.toString('base64')
  
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250820",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: "image/jpeg",
              data: base64Image
            }
          },
          {
            type: "text",
            text: question
          }
        ]
      }
    ]
  })
  
  return response
}

// Method 2: URL (for public images)
async function analyzeImageURL(imageUrl: string, question: string) {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250820",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "url",
              url: imageUrl
            }
          },
          {
            type: "text",
            text: question
          }
        ]
      }
    ]
  })
  
  return response
}
```

## Image Analysis Tool for Our Agent

```typescript
import { Tool, ToolResult } from "../types"

export const analyzeImageTool: Tool = {
  name: "analyze_image",
  description: "Analyze an image and answer questions about its content",
  parameters: {
    type: "object",
    properties: {
      imagePath: {
        type: "string",
        description: "Path to the image file"
      },
      question: {
        type: "string",
        description: "Question about the image",
        default: "What do you see in this image?"
      }
    },
    required: ["imagePath"]
  }
}

class ImageAnalyzer {
  async analyze(imagePath: string, question: string): Promise<ToolResult> {
    try {
      // Validate image exists and format
      if (!fs.existsSync(imagePath)) {
        return {
          success: false,
          error: "Image file not found"
        }
      }
      
      const stats = fs.statSync(imagePath)
      if (stats.size > 5 * 1024 * 1024) {
        return {
          success: false,
          error: "Image file too large (max 5MB)"
        }
      }
      
      // Determine media type
      const mediaType = this.getMediaType(imagePath)
      
      // Read and encode image
      const imageData = fs.readFileSync(imagePath)
      const base64Image = imageData.toString('base64')
      
      // Analyze with Claude
      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-20250820",
        max_tokens: 2048,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: mediaType,
                  data: base64Image
                }
              },
              {
                type: "text",
                text: question
              }
            ]
          }
        ]
      })
      
      return {
        success: true,
        data: response.content[0].text
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }
  
  private getMediaType(filePath: string): string {
    const ext = filePath.split('.').pop()?.toLowerCase()
    const mimeTypes: Record<string, string> = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif",
      webp: "image/webp"
    }
    return mimeTypes[ext || ""] || "image/jpeg"
  }
}
```

## Common Use Cases for Trading IDE

### 1. Chart Analysis
```typescript
async function analyzeChart(chartPath: string) {
  const prompts = {
    technicalAnalysis: `Analyze this trading chart:
    1. Identify any chart patterns (head and shoulders, triangles, etc.)
    2. Note support and resistance levels
    3. Describe the trend direction
    4. Identify any indicators visible`,
    
    priceAction: `Examine the price action in this chart:
    - What is the current trend?
    - Are there any notable candlestick patterns?
    - What are the key price levels?`,
    
    indicators: `Identify and explain any technical indicators shown:
    - Moving averages
    - RSI, MACD, or other oscillators
    - Volume indicators
    - Custom indicators`
  }
  
  return await analyzeImageBase64(chartPath, prompts.technicalAnalysis)
}
```

### 2. UI Screenshot Analysis
```typescript
async function analyzeUIScreenshot(screenshotPath: string) {
  const prompt = `Analyze this UI screenshot:
  1. Describe the layout and components
  2. Identify any issues or improvements
  3. Note the color scheme and design patterns
  4. Suggest accessibility improvements`
  
  return await analyzeImageBase64(screenshotPath, prompt)
}
```

### 3. Diagram Understanding
```typescript
async function understandDiagram(diagramPath: string) {
  const prompt = `Explain this diagram:
  1. What type of diagram is this?
  2. What are the main components?
  3. How do the components interact?
  4. What is the overall purpose?`
  
  return await analyzeImageBase64(diagramPath, prompt)
}
```

### 4. Error Screenshot Debugging
```typescript
async function debugErrorScreenshot(errorPath: string) {
  const prompt = `Debug this error screenshot:
  1. What error is being shown?
  2. What might be causing it?
  3. Suggest potential fixes
  4. Identify any stack trace information`
  
  return await analyzeImageBase64(errorPath, prompt)
}
```

## Multiple Image Analysis

```typescript
async function analyzeMultipleImages(
  images: { path: string; description: string }[]
) {
  const content: any[] = []
  
  // Add all images
  for (const image of images) {
    const imageData = fs.readFileSync(image.path)
    const base64Image = imageData.toString('base64')
    
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: "image/jpeg",
        data: base64Image
      }
    })
    
    content.push({
      type: "text",
      text: `Image: ${image.description}`
    })
  }
  
  // Add question
  content.push({
    type: "text",
    text: "Compare and analyze these images. What are the key differences and similarities?"
  })
  
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250820",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content
      }
    ]
  })
  
  return response
}
```

## Image Preprocessing

```typescript
import sharp from 'sharp' // npm install sharp

class ImagePreprocessor {
  async optimize(imagePath: string): Promise<string> {
    const outputPath = imagePath.replace(/\.\w+$/, '_optimized.jpg')
    
    await sharp(imagePath)
      .resize(2048, 2048, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .jpeg({
        quality: 85,
        progressive: true
      })
      .toFile(outputPath)
    
    return outputPath
  }
  
  async extractText(imagePath: string): Promise<string> {
    // First optimize the image
    const optimizedPath = await this.optimize(imagePath)
    
    // Analyze with specific OCR prompt
    const prompt = `Extract all text from this image. 
    Format the output as plain text, preserving the layout as much as possible.`
    
    const result = await analyzeImageBase64(optimizedPath, prompt)
    
    // Clean up temporary file
    fs.unlinkSync(optimizedPath)
    
    return result.content[0].text
  }
  
  async describeForAccessibility(imagePath: string): Promise<string> {
    const prompt = `Provide a detailed accessibility description of this image for screen readers.
    Include:
    1. Overall description
    2. Important text content
    3. Key visual elements
    4. Colors and contrast
    5. Any interactive elements visible`
    
    const result = await analyzeImageBase64(imagePath, prompt)
    return result.content[0].text
  }
}
```

## Streaming with Vision

```typescript
async function streamImageAnalysis(imagePath: string, question: string) {
  const imageData = fs.readFileSync(imagePath)
  const base64Image = imageData.toString('base64')
  
  const stream = await anthropic.messages.create({
    model: "claude-sonnet-4-20250820",
    max_tokens: 2048,
    stream: true,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: "image/jpeg",
              data: base64Image
            }
          },
          {
            type: "text",
            text: question
          }
        ]
      }
    ]
  })
  
  for await (const event of stream) {
    if (event.type === 'content_block_delta') {
      process.stdout.write(event.delta.text)
    }
  }
}
```

## Cost Optimization for Images

```typescript
class ImageCostOptimizer {
  private cache = new Map<string, string>()
  
  async analyzeWithCache(
    imagePath: string,
    question: string
  ): Promise<string> {
    const cacheKey = `${imagePath}:${question}`
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      console.log('Using cached image analysis')
      return this.cache.get(cacheKey)!
    }
    
    // Optimize image size
    const optimized = await this.optimizeForAnalysis(imagePath)
    
    // Analyze
    const result = await analyzeImageBase64(optimized.path, question)
    const response = result.content[0].text
    
    // Cache result
    this.cache.set(cacheKey, response)
    
    // Clean up if temporary
    if (optimized.isTemp) {
      fs.unlinkSync(optimized.path)
    }
    
    return response
  }
  
  private async optimizeForAnalysis(imagePath: string): Promise<{
    path: string
    isTemp: boolean
  }> {
    const stats = fs.statSync(imagePath)
    
    // If already optimized, use as-is
    if (stats.size < 1024 * 1024) { // Less than 1MB
      return { path: imagePath, isTemp: false }
    }
    
    // Compress larger images
    const tempPath = `/tmp/optimized_${Date.now()}.jpg`
    
    await sharp(imagePath)
      .resize(1024, 1024, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .jpeg({ quality: 75 })
      .toFile(tempPath)
    
    return { path: tempPath, isTemp: true }
  }
}
```

## Error Handling for Vision

```typescript
class VisionErrorHandler {
  async safeAnalyze(
    imagePath: string,
    question: string
  ): Promise<ToolResult> {
    try {
      // Validate file exists
      if (!fs.existsSync(imagePath)) {
        return {
          success: false,
          error: "Image file not found"
        }
      }
      
      // Check file size
      const stats = fs.statSync(imagePath)
      if (stats.size > 5 * 1024 * 1024) {
        // Try to compress
        const compressed = await this.compressImage(imagePath)
        if (compressed) {
          imagePath = compressed
        } else {
          return {
            success: false,
            error: "Image too large and couldn't be compressed"
          }
        }
      }
      
      // Check format
      const ext = imagePath.split('.').pop()?.toLowerCase()
      const validFormats = ['jpg', 'jpeg', 'png', 'gif', 'webp']
      if (!validFormats.includes(ext || '')) {
        return {
          success: false,
          error: `Unsupported format. Use: ${validFormats.join(', ')}`
        }
      }
      
      // Analyze
      return await analyzeImageBase64(imagePath, question)
      
    } catch (error: any) {
      if (error.message.includes('token')) {
        return {
          success: false,
          error: "Image too complex. Try with a simpler image."
        }
      }
      
      return {
        success: false,
        error: `Vision analysis failed: ${error.message}`
      }
    }
  }
  
  private async compressImage(imagePath: string): Promise<string | null> {
    try {
      const tempPath = `/tmp/compressed_${Date.now()}.jpg`
      await sharp(imagePath)
        .resize(1024, 1024, { fit: 'inside' })
        .jpeg({ quality: 70 })
        .toFile(tempPath)
      return tempPath
    } catch {
      return null
    }
  }
}
```

## Best Practices

1. **Optimize images before sending** - Reduce size and dimensions
2. **Cache analysis results** - Avoid re-analyzing same images
3. **Use specific prompts** - Be clear about what you want analyzed
4. **Handle errors gracefully** - Check format, size, and existence
5. **Batch related images** - Analyze multiple images in one request
6. **Consider token usage** - Images use ~1,600 tokens each
7. **Preprocess when possible** - Extract text separately if needed

## Implementation Checklist

- [ ] Add image analysis tool to agent
- [ ] Implement image optimization
- [ ] Set up caching for repeated analyses
- [ ] Add error handling for various formats
- [ ] Create specialized prompts for different image types
- [ ] Monitor token usage for images
- [ ] Test with various image sizes and formats
- [ ] Add streaming support for long analyses