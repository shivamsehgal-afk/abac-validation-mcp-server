# Usage Examples

## Example 1: Validate Business Logic

When using with Copilot or Claude in VS Code, you can invoke the tool like this:

**User prompt:**
```
Use the validation MCP server to check if this payment processing code meets our requirements:

Code:
function processPayment(amount, userType) {
  if (userType === 'premium') {
    return amount * 0.95; // 5% discount
  }
  return amount;
}

Requirements:
- Premium users get 10% discount
- Regular users get 5% discount
- VIP users get 15% discount
```

**The AI will call:**
```json
{
  "tool": "validate_business_logic",
  "arguments": {
    "code": "function processPayment(amount, userType) { ... }",
    "requirements": "Premium users get 10% discount..."
  }
}
```

## Example 2: Security-Focused Code Review

**User prompt:**
```
Review this authentication function for security issues:

async function login(username, password) {
  const query = `SELECT * FROM users WHERE username='${username}' AND password='${password}'`;
  const user = await db.execute(query);
  return user;
}
```

**The AI will call:**
```json
{
  "tool": "ai_code_review",
  "arguments": {
    "code": "async function login(username, password) { ... }",
    "context": "This is our main authentication function",
    "review_type": "security"
  }
}
```

## Example 3: Batch Validation

**User prompt:**
```
Validate all our payment-related files to ensure they follow PCI DSS requirements
```

**The AI will call:**
```json
{
  "tool": "batch_validate",
  "arguments": {
    "files": [
      {
        "path": "src/payment/processor.ts",
        "requirements": "Must be PCI DSS compliant, no card data storage"
      },
      {
        "path": "src/payment/gateway.ts",
        "requirements": "Must use tokenization, encrypted transmission"
      },
      {
        "path": "src/payment/webhook.ts",
        "requirements": "Must validate webhook signatures"
      }
    ]
  }
}
```

## Example 4: Natural Language Workflow

**Conversation flow:**

User: "I'm adding a new feature for user registration. Can you validate it against our security requirements?"

AI: *Reads the registration code*

AI: *Calls `ai_code_review` with review_type="security"*

MCP Server: *Calls Claude CLI to analyze the code*
- Progress: "Analyzing authentication flow..."
- Progress: "Checking password hashing..."
- Progress: "Validating input sanitization..."

AI: *Receives validation report and presents to user*

User: "Fix the issues you found"

AI: *Makes code changes*

AI: *Calls `validate_business_logic` to verify fixes*

MCP Server: *Validates against requirements*

AI: *Confirms fixes are correct*

## Integration Flow

```
┌─────────────────┐
│   User (NL)     │
│  "Validate my   │
│  payment code"  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Copilot/Claude │
│   Understands   │
│   & calls MCP   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Validation MCP │
│     Server      │
│  (This project) │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Claude CLI /   │
│  Copilot CLI /  │
│  Direct API     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   AI Analysis   │
│   & Response    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Validation     │
│  Report to User │
└─────────────────┘
```

## Tips for Effective Use

1. **Be Specific**: Provide clear requirements when validating business logic
2. **Add Context**: Include relevant context about the codebase for better reviews
3. **Choose Review Type**: Use specific review types (security, performance) for focused analysis
4. **Batch Related Files**: Group related files for batch validation to get holistic insights
5. **Iterative Refinement**: Use the validation feedback to fix issues, then re-validate
