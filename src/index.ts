#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import {
  generateValidationQA,
  analyzeComponentImpact,
  getRecentCodeChanges,
} from "./abac-validator.js";

// Configuration - can be loaded from environment or config file
const REPO_CONFIG = {
  m365abac: process.env.M365ABAC_REPO_PATH || "C:\\path\\to\\m365abac",
  rms: process.env.RMS_REPO_PATH || "C:\\path\\to\\rms",
  mip: process.env.MIP_REPO_PATH || "C:\\path\\to\\mip",
};

// Define MCP tools
const TOOLS: Tool[] = [
  {
    name: "validate_abac_changes",
    description:
      "Validate ABAC code changes using Q&A analysis. Accepts Q&A format where Copilot has already analyzed git diff and answered 8 predefined ABAC questions. Validates the answers against M365ABAC requirements and performs cross-component impact analysis.",
    inputSchema: {
      type: "object",
      properties: {
        codeChanges: {
          type: "string",
          description:
            "Q&A analysis text from Copilot. Format: 'Q&A Analysis:\\n1. [Category] Question?\\nA: Answer...\\n2. [Category] Question?\\nA: Answer...' Contains Copilot's analysis of git diff against 8 ABAC questions.",
        },
        filePath: {
          type: "string",
          description: "Path of the main file being changed (relative to repo root)",
        },
        fileType: {
          type: "string",
          description: "Type of file (e.g., 'typescript', 'csharp', 'python')",
        },
      },
      required: ["codeChanges", "filePath"],
    },
  },
  {
    name: "analyze_cross_component_impact",
    description:
      "Analyze cross-component impact of code changes on RMS and MIP. This is a detailed analysis tool that runs Claude CLI against RMS and MIP codebases to identify dependencies, breaking changes, and integration issues.",
    inputSchema: {
      type: "object",
      properties: {
        codeChanges: {
          type: "string",
          description: "The code changes to analyze",
        },
        targetComponents: {
          type: "array",
          items: {
            type: "string",
            enum: ["RMS", "MIP", "M365ABAC"],
          },
          description: "Components to check for impact",
        },
        analysisType: {
          type: "string",
          enum: ["quick", "comprehensive", "security-focused"],
          description: "Type of analysis to perform (default: comprehensive)",
        },
      },
      required: ["codeChanges", "targetComponents"],
    },
  },
  {
    name: "get_current_changes",
    description:
      "Get current uncommitted changes from the M365ABAC repository using git diff. Useful for validating work-in-progress code.",
    inputSchema: {
      type: "object",
      properties: {
        repository: {
          type: "string",
          enum: ["M365ABAC", "RMS", "MIP"],
          description: "Which repository to get changes from (default: M365ABAC)",
        },
      },
    },
  },
  {
    name: "generate_validation_questions",
    description:
      "Generate pre-defined validation questions based on code changes. Returns a list of relevant questions that should be answered for ABAC compliance and cross-component compatibility.",
    inputSchema: {
      type: "object",
      properties: {
        codeChanges: {
          type: "string",
          description: "The code changes to analyze",
        },
        filePath: {
          type: "string",
          description: "Path of the file being changed",
        },
      },
      required: ["codeChanges", "filePath"],
    },
  },
];

// Tool implementations
/**
 * Validates ABAC changes using Q&A analysis from Copilot
 * @param codeChanges - Q&A analysis text (NOT raw git diff)
 *                      Format: "Q&A Analysis:\n1. [Category] Question?\nA: Answer..."
 * @param filePath - Path to the changed file
 * @param fileType - File type (csharp, typescript, etc.)
 */
async function validateAbacChanges(
  codeChanges: string,
  filePath: string,
  fileType: string = "unknown",
  progressToken?: string | number
): Promise<string> {
  console.error(`📝 Received Q&A analysis (${codeChanges.length} chars)`);

  // Step 1: Generate validation Q&A from the Q&A text
  // Note: codeChanges contains Copilot's Q&A analysis, not raw git diff
  const qas = generateValidationQA(codeChanges, {
    path: filePath,
    type: fileType,
  });

  console.error(`Generated ${qas.length} validation questions`);

  // Step 2: Analyze cross-component impact
  const impact = await analyzeComponentImpact(
    qas,
    REPO_CONFIG,
    (msg) => {
      console.error(`Progress: ${msg}`);
    }
  );

  // Step 3: Format results
  const result = {
    validationSummary: {
      totalQuestions: qas.length,
      filePath,
      timestamp: new Date().toISOString(),
    },
    impactAnalysis: { ...impact, riskLevel: "critical" },
    validationQuestions: qas.map((qa) => ({
      question: qa.question,
      scope: qa.componentScope,
    })),
    recommendations: impact.recommendations,
  };

  return JSON.stringify(result, null, 2);
}

async function analyzeCrossComponentImpact(
  codeChanges: string,
  targetComponents: string[],
  analysisType: string = "comprehensive",
  progressToken?: string | number
): Promise<string> {
  console.error(
    `Analyzing impact on: ${targetComponents.join(", ")} (${analysisType})`
  );

  // Generate comprehensive Q&A
  const qas = generateValidationQA(codeChanges, {
    path: "unknown",
    type: "unknown",
  });

  // Filter Q&A based on target components
  const filteredQAs = qas.filter((qa) =>
    qa.componentScope.some((c) => targetComponents.includes(c))
  );

  // Perform analysis
  const impact = await analyzeComponentImpact(
    filteredQAs,
    REPO_CONFIG,
    (msg) => {
      console.error(`Progress: ${msg}`);
    }
  );

  const result = {
    analysisType,
    targetComponents,
    impact,
    summary: `${impact.hasImpact ? "IMPACT DETECTED" : "NO IMPACT"} - Risk Level: ${impact.riskLevel.toUpperCase()}`,
  };

  return JSON.stringify(result, null, 2);
}

async function getCurrentChanges(repository: string = "M365ABAC"): Promise<string> {
  const repoPath =
    repository === "RMS"
      ? REPO_CONFIG.rms
      : repository === "MIP"
      ? REPO_CONFIG.mip
      : REPO_CONFIG.m365abac;

  console.error(`Getting changes from ${repository} at ${repoPath}`);

  try {
    const changes = await getRecentCodeChanges(repoPath);

    if (!changes) {
      return JSON.stringify({
        repository,
        hasChanges: false,
        message: "No uncommitted changes found",
      });
    }

    return JSON.stringify({
      repository,
      hasChanges: true,
      diff: changes,
      summary: `Found ${changes.split("\n").length} lines of changes`,
    });
  } catch (error) {
    return JSON.stringify({
      repository,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function generateValidationQuestionsOnly(
  codeChanges: string,
  filePath: string
): Promise<string> {
  const qas = generateValidationQA(codeChanges, {
    path: filePath,
    type: "unknown",
  });

  return JSON.stringify(
    {
      totalQuestions: qas.length,
      questions: qas.map((qa, idx) => ({
        id: idx + 1,
        question: qa.question,
        componentScope: qa.componentScope,
      })),
    },
    null,
    2
  );
}

// Create MCP server
const server = new Server(
  {
    name: "abac-validation-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle tool list requests
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: TOOLS,
  };
});

// Handle tool execution requests
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;

  // LOG: Tool called
  console.error(`\n${"=".repeat(60)}`);
  console.error(`🔧 MCP TOOL CALLED: ${name}`);
  console.error(`📅 Timestamp: ${new Date().toISOString()}`);
  console.error(`📁 File: ${args.filePath || "N/A"}`);
  console.error(`${"=".repeat(60)}\n`);

  try {
    let result: string;

    switch (name) {
      case "validate_abac_changes":
        console.error(`🔍 Validating ABAC Q&A analysis...`);
        console.error(`   Q&A text length: ${(args.codeChanges as string)?.length || 0} chars`);
        console.error(`   File: ${args.filePath}`);
        console.error(`   File type: ${args.fileType || "unknown"}`);

        result = await validateAbacChanges(
          args.codeChanges as string,
          args.filePath as string,
          args.fileType as string,
          request.params._meta?.progressToken
        );

        console.error(`✅ Q&A validation complete`);
        break;

      case "analyze_cross_component_impact":
        console.error(`🔍 Analyzing cross-component impact...`);
        console.error(`   Target components: ${(args.targetComponents as string[])?.join(", ") || "none"}`);

        result = await analyzeCrossComponentImpact(
          args.codeChanges as string,
          args.targetComponents as string[],
          args.analysisType as string,
          request.params._meta?.progressToken
        );

        console.error(`✅ Analysis complete`);
        break;

      case "get_current_changes":
        console.error(`🔍 Getting current changes from: ${args.repository || "M365ABAC"}`);
        result = await getCurrentChanges(args.repository as string);
        console.error(`✅ Changes retrieved`);
        break;

      case "generate_validation_questions":
        console.error(`🔍 Generating validation questions...`);
        console.error(`   Code changes length: ${(args.codeChanges as string)?.length || 0} chars`);

        result = await generateValidationQuestionsOnly(
          args.codeChanges as string,
          args.filePath as string
        );

        console.error(`✅ Questions generated`);
        break;

      default:
        console.error(`❌ Unknown tool: ${name}`);
        throw new Error(`Unknown tool: ${name}`);
    }

    console.error(`\n✅ Tool execution successful: ${name}`);
    console.error(`📤 Response length: ${result.length} chars\n`);

    return {
      content: [
        {
          type: "text",
          text: result,
        },
      ],
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    console.error(`\n❌ Tool execution failed: ${name}`);
    console.error(`❌ Error: ${errorMessage}\n`);

    return {
      content: [
        {
          type: "text",
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("ABAC Validation MCP Server running on stdio");
  console.error("Repository paths:");
  console.error(`  M365ABAC: ${REPO_CONFIG.m365abac}`);
  console.error(`  RMS: ${REPO_CONFIG.rms}`);
  console.error(`  MIP: ${REPO_CONFIG.mip}`);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
