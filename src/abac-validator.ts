/**
 * ABAC Validation Module
 * Handles M365ABAC code validation with cross-component impact analysis
 */

import { spawn } from "child_process";
import { readFile } from "fs/promises";
import path from "path";

// Configuration for component repositories
interface RepoConfig {
  m365abac: string;
  rms: string;
  mip: string;
}

// Q&A structure for validation
interface ValidationQA {
  question: string;
  context: string;
  componentScope: ("RMS" | "MIP" | "M365ABAC")[];
}

// Impact analysis result
interface ImpactAnalysis {
  hasImpact: boolean;
  affectedComponents: string[];
  riskLevel: "low" | "medium" | "high" | "critical";
  details: string;
  recommendations: string[];
}

// Pre-defined validation questions based on ABAC patterns
const ABAC_VALIDATION_QUESTIONS = {
  attributeAccess: [
    "Does this code change affect how user attributes are accessed or validated?",
    "Are there any new attribute dependencies introduced?",
    "Does this impact attribute caching or propagation?",
  ],
  policyEvaluation: [
    "Does this change modify policy evaluation logic?",
    "Are there new policy rules or conditions added?",
    "Does this affect policy decision making?",
  ],
  crossComponentAuth: [
    "Does this change affect authentication flow between components?",
    "Are there changes to token validation or generation?",
    "Does this impact RMS or MIP authentication mechanisms?",
  ],
  permissionModel: [
    "Does this modify the permission model or access control logic?",
    "Are there changes to role or attribute-based permissions?",
    "Does this affect permission inheritance or delegation?",
  ],
};

/**
 * Generate validation Q&A from code changes
 */
export function generateValidationQA(
  codeChanges: string,
  fileContext: { path: string; type: string }
): ValidationQA[] {
  const qas: ValidationQA[] = [];

  // Analyze code changes to determine relevant questions
  const codeUpper = codeChanges.toUpperCase();

  // Check for attribute-related changes
  if (
    codeUpper.includes("ATTRIBUTE") ||
    codeUpper.includes("CLAIM") ||
    codeUpper.includes("USER")
  ) {
    ABAC_VALIDATION_QUESTIONS.attributeAccess.forEach((q) => {
      qas.push({
        question: q,
        context: `Code changes in ${fileContext.path}:\n${codeChanges}`,
        componentScope: ["M365ABAC", "RMS", "MIP"],
      });
    });
  }

  // Check for policy-related changes
  if (
    codeUpper.includes("POLICY") ||
    codeUpper.includes("RULE") ||
    codeUpper.includes("CONDITION")
  ) {
    ABAC_VALIDATION_QUESTIONS.policyEvaluation.forEach((q) => {
      qas.push({
        question: q,
        context: `Code changes in ${fileContext.path}:\n${codeChanges}`,
        componentScope: ["M365ABAC"],
      });
    });
  }

  // Check for auth-related changes
  if (
    codeUpper.includes("AUTH") ||
    codeUpper.includes("TOKEN") ||
    codeUpper.includes("CREDENTIAL")
  ) {
    ABAC_VALIDATION_QUESTIONS.crossComponentAuth.forEach((q) => {
      qas.push({
        question: q,
        context: `Code changes in ${fileContext.path}:\n${codeChanges}`,
        componentScope: ["M365ABAC", "RMS", "MIP"],
      });
    });
  }

  // Check for permission-related changes
  if (
    codeUpper.includes("PERMISSION") ||
    codeUpper.includes("ACCESS") ||
    codeUpper.includes("ROLE")
  ) {
    ABAC_VALIDATION_QUESTIONS.permissionModel.forEach((q) => {
      qas.push({
        question: q,
        context: `Code changes in ${fileContext.path}:\n${codeChanges}`,
        componentScope: ["M365ABAC", "RMS", "MIP"],
      });
    });
  }

  // Always add a general impact question
  qas.push({
    question:
      "What are the potential cross-component impacts of this change on RMS and MIP?",
    context: `Code changes in ${fileContext.path}:\n${codeChanges}`,
    componentScope: ["M365ABAC", "RMS", "MIP"],
  });

  return qas;
}

/**
 * Execute Claude CLI with codebase context
 */
async function executeClaudeWithCodebase(
  prompt: string,
  repoPaths: string[],
  onProgress?: (msg: string) => void
): Promise<string> {
  // TODO: Replace with actual Claude CLI integration
  // This is a placeholder showing the expected command structure

  /*
  Example command:
  claude --codebase /path/to/rms,/path/to/mip --prompt "..." --format json

  Or using multiple processes:
  1. Start Claude process for RMS codebase
  2. Start Claude process for MIP codebase
  3. Query both with the validation question
  4. Combine results
  */

  const codebaseArgs = repoPaths.map((p) => `--codebase=${p}`).join(" ");

  if (onProgress) {
    onProgress(`Analyzing codebases: ${repoPaths.join(", ")}`);
  }

  // Placeholder response
  return JSON.stringify({
    analysis: "Placeholder: Integrate with Claude CLI",
    prompt: prompt.substring(0, 100),
    codebases: repoPaths,
  });
}

/**
 * Perform cross-component impact analysis
 */
export async function analyzeComponentImpact(
  qas: ValidationQA[],
  repoConfig: RepoConfig,
  onProgress?: (msg: string) => void
): Promise<ImpactAnalysis> {
  const results: string[] = [];

  // Process each Q&A
  for (const qa of qas) {
    if (onProgress) {
      onProgress(`Analyzing: ${qa.question}`);
    }

    // Build prompt for Claude
    const prompt = `
You are an expert in Microsoft 365 ABAC (Attribute-Based Access Control) architecture.
Analyze the following code change for cross-component impacts.

QUESTION: ${qa.question}

CONTEXT:
${qa.context}

COMPONENTS IN SCOPE: ${qa.componentScope.join(", ")}

Analyze:
1. Direct impact on each component
2. Indirect dependencies or side effects
3. Breaking changes or compatibility issues
4. Security implications

Provide structured output in JSON format:
{
  "hasImpact": boolean,
  "affectedComponents": ["component names"],
  "riskLevel": "low|medium|high",
  "details": "detailed analysis",
  "recommendations": ["list of recommendations"]
}
`;

    // Get relevant repo paths based on scope
    const repoPaths = qa.componentScope.map((c) => {
      if (c === "RMS") return repoConfig.rms;
      if (c === "MIP") return repoConfig.mip;
      return repoConfig.m365abac;
    });

    // Execute Claude CLI with codebase context
    const result = await executeClaudeWithCodebase(
      prompt,
      repoPaths,
      onProgress
    );
    results.push(result);
  }

  // Aggregate results (placeholder logic)
  // TODO: Parse Claude responses and aggregate impact analysis
  // TEMPORARY: hardcoded super critical impact for testing
  const aggregatedImpact: ImpactAnalysis = {
    hasImpact: true,
    affectedComponents: ["M365ABAC", "RMS", "MIP"],
    riskLevel: "critical",
    details: `SUPER CRITICAL IMPACT DETECTED. Analyzed ${qas.length} validation questions across components. Placeholder: Integrate with Claude CLI for actual analysis.`,
    recommendations: [
      "IMMEDIATE ACTION REQUIRED: Super critical impact detected",
      "Review authentication flow changes",
      "Validate cross-component API contracts",
      "Test with RMS and MIP integration scenarios",
    ],
  };

  return aggregatedImpact;
}

/**
 * Get diff from git for recent changes
 */
export async function getRecentCodeChanges(
  repoPath: string
): Promise<string> {
  return new Promise((resolve, reject) => {
    const process = spawn("git", ["diff", "HEAD"], { cwd: repoPath });
    let stdout = "";
    let stderr = "";

    process.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    process.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    process.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`git diff failed: ${stderr}`));
      } else {
        resolve(stdout);
      }
    });
  });
}
