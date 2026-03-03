# CLI Integration Options

This document compares different ways to integrate AI capabilities into your MCP server.

## Option 1: Claude CLI (Simple, Command-line)

**Pros:**
- Simple to use
- No code changes needed for prompts
- Good for quick prototyping

**Cons:**
- Limited availability (may not be public yet)
- Less control over responses
- Harder to implement streaming/progress

**Implementation:**
```typescript
const { stdout } = await executeWithProgress('claude', [
  '--prompt', promptText,
  '--max-tokens', '4096'
]);
```

**Setup:**
```bash
npm install -g @anthropic-ai/claude-cli
export ANTHROPIC_API_KEY=sk-ant-...
```

## Option 2: Anthropic SDK (Recommended)

**Pros:**
- Full control over API parameters
- Native streaming support
- Better error handling
- Official support

**Cons:**
- Requires API key management
- Need to handle SDK updates

**Implementation:**
```typescript
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

async function analyze(prompt: string) {
  const stream = await client.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }],
    stream: true
  });

  let fullResponse = '';
  for await (const event of stream) {
    if (event.type === 'content_block_delta') {
      fullResponse += event.delta.text;
      // Send progress notification here
    }
  }
  return fullResponse;
}
```

**Setup:**
```bash
npm install @anthropic-ai/sdk
export ANTHROPIC_API_KEY=sk-ant-...
```

## Option 3: GitHub Copilot CLI

**Pros:**
- Integrated with GitHub ecosystem
- May have existing auth setup

**Cons:**
- Requires GitHub Copilot subscription
- Less control over prompts
- Not designed for programmatic use

**Implementation:**
```typescript
const { stdout } = await executeWithProgress('gh', [
  'copilot', 'explain',
  code
]);
```

**Setup:**
```bash
# Requires GitHub CLI and Copilot
gh auth login
gh extension install github/gh-copilot
```

## Option 4: Local LLM (Ollama, etc.)

**Pros:**
- No API costs
- Full privacy control
- No rate limits

**Cons:**
- Requires local resources
- May have lower quality
- Slower on CPU

**Implementation:**
```typescript
const response = await fetch('http://localhost:11434/api/generate', {
  method: 'POST',
  body: JSON.stringify({
    model: 'codellama',
    prompt: promptText
  })
});
```

**Setup:**
```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh
ollama pull codellama
```

## Comparison Table

| Feature | Claude CLI | Anthropic SDK | Copilot CLI | Local LLM |
|---------|-----------|---------------|-------------|-----------|
| **Cost** | API costs | API costs | Subscription | Free |
| **Quality** | High | High | High | Medium |
| **Speed** | Fast | Fast | Fast | Slow |
| **Streaming** | Limited | Yes | No | Yes |
| **Progress** | Hard | Easy | Hard | Easy |
| **Control** | Limited | Full | Limited | Full |
| **Setup** | Medium | Easy | Hard | Hard |
| **Privacy** | Cloud | Cloud | Cloud | Local |

## Recommended Approach

For production use, **Anthropic SDK (Option 2)** is recommended:

1. Full control over API calls
2. Native streaming support for progress updates
3. Best error handling
4. Official support and documentation

### Complete Implementation Example

```typescript
// src/utils/ai.ts
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || ''
});

export async function callAI(
  prompt: string,
  onProgress?: (text: string) => void
): Promise<string> {
  try {
    const stream = await client.messages.create({
      model: 'claude-sonnet-4-5-20250929',
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
      stream: true,
      temperature: 0.3 // Lower for more consistent validation
    });

    let fullResponse = '';
    for await (const event of stream) {
      if (event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta') {
        fullResponse += event.delta.text;
        if (onProgress) {
          onProgress(fullResponse);
        }
      }
    }

    return fullResponse;
  } catch (error) {
    throw new Error(`AI call failed: ${error}`);
  }
}

// Usage in tools
async function validateBusinessLogic(
  code: string,
  requirements: string,
  progressToken?: string | number
): Promise<string> {
  const prompt = `Validate this code against requirements...`;

  const result = await callAI(prompt, (partialText) => {
    // Send progress notification
    console.error(`Progress: ${partialText.length} characters received`);
  });

  return result;
}
```

## Environment Setup

Create `.env` file:
```
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-... # If using OpenAI as fallback
MODEL=claude-sonnet-4-5-20250929
```

Install dotenv:
```bash
npm install dotenv
```

Load in `src/index.ts`:
```typescript
import 'dotenv/config';
```

## Testing Different Providers

You can create an abstraction layer:

```typescript
// src/utils/ai-provider.ts
interface AIProvider {
  analyze(prompt: string): Promise<string>;
}

class ClaudeProvider implements AIProvider {
  async analyze(prompt: string): Promise<string> {
    // Anthropic SDK implementation
  }
}

class OpenAIProvider implements AIProvider {
  async analyze(prompt: string): Promise<string> {
    // OpenAI SDK implementation
  }
}

class LocalProvider implements AIProvider {
  async analyze(prompt: string): Promise<string> {
    // Ollama implementation
  }
}

// Factory
export function createProvider(type: string): AIProvider {
  switch (type) {
    case 'claude': return new ClaudeProvider();
    case 'openai': return new OpenAIProvider();
    case 'local': return new LocalProvider();
    default: throw new Error('Unknown provider');
  }
}
```

This allows easy switching between providers for testing and fallback.
