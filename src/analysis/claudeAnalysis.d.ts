export interface AnalysisResult {
    overallScore: number;
    titleQuality: number;
    violations: Violation[];
    titleSuggestions: string[];
    isDuplicate: boolean;
    duplicateLink?: string;
    spamDetected: boolean;
}
export interface Violation {
    ruleName: string;
    confidence: number;
    explanation: string;
    suggestion: string;
}
export declare function analyzeWithClaude(title: string, body: string, rules: string, customContext?: string): Promise<AnalysisResult>;
