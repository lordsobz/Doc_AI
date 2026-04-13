export type ComplianceIssue = {
  rule: string;
  severity: "low" | "medium" | "high";
  message: string;
};

export type FormatCheck = {
  name: string;
  status: "pass" | "fail" | "warning";
  details: string;
};

export type AnalysisResult = {
  documentType: string;
  complianceStatus: "PASS" | "NEEDS_REVIEW" | "FAIL";
  score: number;
  issues: ComplianceIssue[];
  formatChecks: FormatCheck[];
  suggestedFixes: string[];
  summary: string;
};
