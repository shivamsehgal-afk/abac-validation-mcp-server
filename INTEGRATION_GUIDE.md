# M365ABAC Integration Guide

## How to Call This MCP Server After Copilot Changes Code

### The Simple Answer

**You don't manually call it** - Copilot/Claude automatically calls the MCP tools when you use natural language prompts like:

```
"Validate my changes for ABAC compliance"
"Check if this impacts RMS or MIP"
"Analyze cross-component effects"
```

### Complete Integration Workflow

```
Developer → Copilot changes code → Developer asks for validation →
Copilot automatically calls MCP tools → MCP analyzes → Results shown in chat
```

---

## Setup (Do This Once)

### 1. Configure Repository Paths

```bash
cd abac-validation-mcp-server
cp .env.example .env
```

Edit `.env`:
```env
M365ABAC_REPO_PATH=C:\repos\m365abac
RMS_REPO_PATH=C:\repos\rms
MIP_REPO_PATH=C:\repos\mip
ANTHROPIC_API_KEY=sk-ant-...
```

### 2. Build the Server

```bash
npm install
npm run build
```

### 3. Add to VS Code Settings

In `.vscode/settings.json` in your M365ABAC repo:

```json
{
  "mcp.servers": {
    "abac-validation": {
      "type": "stdio",
      "command": "node",
      "args": [
        "/absolute/path/to/abac-validation-mcp-server/dist/index.js"
      ],
      "env": {
        "M365ABAC_REPO_PATH": "C:\\repos\\m365abac",
        "RMS_REPO_PATH": "C:\\repos\\rms",
        "MIP_REPO_PATH": "C:\\repos\\mip"
      }
    }
  }
}
```

### 4. Reload VS Code

`Ctrl+Shift+P` → "Developer: Reload Window"

---

## Usage After Copilot Makes Changes

### Scenario 1: Auto-Validation After Copilot Suggestion

1. **Copilot suggests code** for authentication
2. **You accept the suggestion**
3. **You ask**: "Validate this change for ABAC impact"
4. **Copilot automatically**:
   - Calls `validate_abac_changes` with your code
   - Gets validation Q&A generated
   - Runs Claude CLI on RMS/MIP repos
   - Shows you the impact analysis

### Scenario 2: Check Current Uncommitted Changes

**You say**: "Check my current changes for cross-component impact"

**Copilot automatically**:
- Calls `get_current_changes` to get git diff
- Calls `validate_abac_changes` with the diff
- Returns impact analysis

**You see**:
```json
{
  "impactAnalysis": {
    "hasImpact": true,
    "affectedComponents": ["RMS", "MIP"],
    "riskLevel": "medium",
    "recommendations": [...]
  }
}
```

### Scenario 3: Specific Component Analysis

**You say**: "Will my token changes break RMS?"

**Copilot automatically**:
- Calls `analyze_cross_component_impact` with targetComponents: ["RMS"]
- Analyzes your code against RMS codebase
- Returns impact report

---

## Available MCP Tools (Auto-Called by Copilot)

### 1. `validate_abac_changes`
**What it does**: Complete validation with Q&A generation and impact analysis

**When Copilot calls it**:
- "validate my changes"
- "check ABAC compliance"
- "analyze this code"

**Returns**: Full validation report with impact, risk level, recommendations

### 2. `analyze_cross_component_impact`
**What it does**: Focused analysis on specific components (RMS/MIP)

**When Copilot calls it**:
- "check impact on RMS"
- "does this break MIP?"
- "cross-component analysis"

**Returns**: Component-specific impact analysis

### 3. `get_current_changes`
**What it does**: Gets your git diff

**When Copilot calls it**:
- "check my current changes"
- "validate my work"
- "what did I change?"

**Returns**: Git diff of uncommitted changes

### 4. `generate_validation_questions`
**What it does**: Returns list of questions to answer

**When Copilot calls it**:
- "what should I validate?"
- "validation checklist"
- "what questions to answer?"

**Returns**: List of ABAC validation questions

---

## Real Usage Examples

### Example 1: After Copilot Adds Authentication Code

```
You: Copilot, add JWT token validation to the auth middleware

Copilot: [writes code]

You: Validate this for ABAC compliance and RMS impact

Copilot: [automatically calls validate_abac_changes]
[MCP generates Q&A: "Does this affect token validation?", etc.]
[MCP runs Claude CLI on RMS codebase]

Copilot: Analysis complete. Your changes have MEDIUM risk impact on RMS.
The token validation logic change affects RMS authentication flow.

Recommendations:
- Update RMS integration tests
- Verify token format compatibility
- Check MIP token validation

Would you like me to make these adjustments?
```

### Example 2: Before Committing

```
You: Check my uncommitted changes before I commit

Copilot: [calls get_current_changes]
[calls validate_abac_changes with the diff]

Copilot: Found 3 changed files. Running validation...

Impact Analysis:
✓ NO IMPACT on RMS
⚠ MEDIUM IMPACT on MIP
  - Changes to permission model affect MIP policy evaluation

Validation Questions:
1. Does this modify permission inheritance? YES
2. Impact on cross-component auth? NO
3. Breaking changes in MIP? POTENTIAL

Recommendations:
- Review MIP permission policy tests
- Check backward compatibility
```

---

## Natural Language Prompts That Trigger MCP

### Trigger Words for Auto-Validation

**Validation-related**:
- "validate", "check", "verify", "analyze", "review"

**Component-related**:
- "RMS", "MIP", "M365ABAC", "cross-component"

**Impact-related**:
- "impact", "affect", "break", "change"

**ABAC-specific**:
- "ABAC", "permission", "policy", "attribute", "authorization"

### Example Prompts

"Validate my auth changes" → Calls `validate_abac_changes`

"Check RMS impact" → Calls `analyze_cross_component_impact` with RMS

"What did I change?" → Calls `get_current_changes`

"Validation checklist" → Calls `generate_validation_questions`

---

## Advanced: Integrate with Your Workflow

### Option 1: VS Code Task

`.vscode/tasks.json`:
```json
{
  "label": "Validate ABAC Changes",
  "type": "shell",
  "command": "echo 'Ask Copilot: Validate my changes for ABAC compliance'"
}
```

Run with `Ctrl+Shift+B`

### Option 2: Git Pre-Commit Hook

`.git/hooks/pre-commit`:
```bash
#!/bin/bash
echo "Ask Copilot to validate your changes before committing"
# Or integrate with MCP Inspector CLI
```

---

## Troubleshooting

### MCP Server Not Found

1. Check `.vscode/settings.json` has correct path
2. Run `npm run build` in MCP server directory
3. Reload VS Code window
4. Check "Output" → "MCP Servers" panel

### No Validation Results

1. Verify repo paths in `.env` are correct
2. Check you have git changes to validate
3. Ensure Claude API key is set
4. Look at stderr output for errors

### Copilot Not Calling MCP Tools

1. Make sure VS Code MCP extension is enabled
2. Use trigger words: "validate", "check", "analyze"
3. Be specific: "validate MY changes" vs just "validate"

---

## Next Steps

1. **Test the integration**: Ask Copilot to validate some code
2. **Customize validation questions**: Edit `src/abac-validator.ts`
3. **Integrate Claude CLI**: Replace placeholders with actual CLI calls
4. **Add more components**: Extend beyond RMS/MIP if needed
5. **CI/CD integration**: Use in PR validation pipeline

## Summary

**You don't manually invoke MCP tools. Just talk to Copilot naturally**:

- "Validate my changes" ✅
- "Check ABAC compliance" ✅
- "Will this break RMS?" ✅
- "Cross-component impact?" ✅

Copilot automatically calls the right MCP tools and shows you the results.
