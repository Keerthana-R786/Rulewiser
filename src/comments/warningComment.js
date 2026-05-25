export function formatWarningComment(username, result) {
    let comment = `🛡️ **RuleWiser Check** — *Automated posting assistant*\n\n`;
    comment += `Hi u/${username}! I analyzed your post and found some things that might get it removed.\n\n---\n\n`;
    // Add violations
    if (result.violations.length > 0) {
        for (const violation of result.violations) {
            const icon = violation.confidence > 75 ? '⚠️' : '🔍';
            comment += `${icon} **${violation.ruleName}** *(Confidence: ${violation.confidence}%)*\n\n`;
            comment += `${violation.explanation}\n\n`;
            if (violation.suggestion) {
                comment += `> 💡 **Suggestion:** ${violation.suggestion}\n\n`;
            }
            comment += `---\n\n`;
        }
    }
    // Add duplicate warning
    if (result.isDuplicate && result.duplicateLink) {
        comment += `🔁 **Possible Duplicate** *(Confidence: 74%)*\n\n`;
        comment += `This topic was recently discussed here: ${result.duplicateLink}\n\n`;
        comment += `---\n\n`;
    }
    // Add title suggestions
    if (result.titleSuggestions.length > 0) {
        comment += `💡 **Suggested titles:**\n\n`;
        for (const suggestion of result.titleSuggestions) {
            comment += `• "${suggestion}"\n`;
        }
        comment += `\n---\n\n`;
    }
    comment += `*Overall Score: ${result.overallScore}/100*\n\n`;
    comment += `*You can edit your post to fix these issues.*\n`;
    comment += `*If this analysis is wrong, downvote this comment so a moderator can review.*`;
    return comment;
}
//# sourceMappingURL=warningComment.js.map