# Quick Start Guide

## 1. Install Dependencies

```bash
cd abac-validation-mcp-server
npm install
```

## 2. Build the Project

```bash
npm run build
```

## 3. Test the Server

Test with MCP Inspector to verify it works:

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

This opens a web interface where you can test the tools interactively.

## 4. Configure VS Code

### Option A: Workspace Settings (Recommended)

Create `.vscode/settings.json` in your project:

```json
{
  "mcp.servers": {
    "abac-validation": {
      "type": "stdio",
      "command": "node",
      "args": [
        "/absolute/path/to/abac-validation-mcp-server/dist/index.js"
      ]
    }
  }
}
```

### Option B: User Settings

Open VS Code Settings (Ctrl+,), search for "MCP", and add the server configuration.

## 5. Test with Copilot/Claude

Reload VS Code and ask Copilot or Claude:

```
Use the validation server to review this code for security issues:

function authenticate(user, pass) {
  return db.query("SELECT * FROM users WHERE name='" + user + "'");
}
```

## 6. Integrate with CLI (Next Step)

Choose your integration method:

### Method 1: Claude CLI (Recommended)

```bash
# Install Claude CLI (if available)
npm install -g @anthropic-ai/claude-cli

# Set API key
export ANTHROPIC_API_KEY=your_key_here
```

Then update `src/index.ts` in the `validateBusinessLogic` function:

```typescript
const result = await executeWithProgress('claude', [
  'analyze',
  '--prompt', prompt
]);
```

### Method 2: Direct API Integration

```bash
npm install @anthropic-ai/sdk
```

Create `src/utils/claude.ts`:

```typescript
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

export async function analyzeCode(prompt: string): Promise<string> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }]
  });

  return message.content[0].text;
}
```

### Method 3: GitHub Copilot CLI

```bash
# Requires GitHub Copilot subscription
gh copilot explain "code here"
```

## 7. Enable Progress Notifications (Advanced)

To send real-time progress to the client, use MCP progress notifications:

```typescript
// In src/index.ts, add progress notification support
server.notification({
  method: 'notifications/progress',
  params: {
    progressToken: request.params._meta?.progressToken,
    progress: 50,
    total: 100
  }
});
```

## Troubleshooting

### Server not appearing in VS Code

1. Check the path in settings.json is correct
2. Ensure the project is built (`npm run build`)
3. Reload VS Code window
4. Check VS Code Output panel for MCP logs

### Tools not being called

1. Test with MCP Inspector first
2. Verify the server is running (check stderr output)
3. Ensure VS Code MCP extension is enabled

### Long-running operations timing out

- MCP uses stdio, so no HTTP timeout issues
- Operations can run as long as needed
- Progress notifications keep the client informed

## Next Steps

1. Implement actual CLI integration in `src/index.ts`
2. Add file system access for batch validation
3. Customize validation logic for your needs
4. Add domain-specific validation rules
5. Configure API keys in environment variables
6. Add logging and monitoring

## Example Development Workflow

```bash
# Terminal 1: Watch mode (auto-rebuild on changes)
npm run watch

# Terminal 2: Test with inspector
npx @modelcontextprotocol/inspector node dist/index.js

# Make changes to src/index.ts
# Inspector automatically reloads
# Test your changes

# When ready, use in VS Code
```
