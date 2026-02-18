/**
 * AI Request Type Detector
 * Analyzes title + description to detect request type and suggest priority.
 * Uses keyword matching — no external API needed.
 */

const LEAVE_KEYWORDS = [
    "leave", "vacation", "holiday", "pto", "time off", "time-off", "day off",
    "sick", "medical", "casual leave", "earned leave", "annual leave",
    "maternity", "paternity", "bereavement", "absence", "absent", "off day",
    "work from home", "wfh", "personal day", "comp off", "compensatory"
];

const SICK_KEYWORDS = [
    "sick", "medical", "hospital", "doctor", "illness", "unwell", "health",
    "fever", "surgery", "emergency medical"
];

const EXPENSE_KEYWORDS = [
    "expense", "reimbursement", "invoice", "payment", "purchase", "procurement",
    "vendor", "bill", "receipt", "cost", "budget", "refund"
];

const TRAVEL_KEYWORDS = [
    "travel", "trip", "flight", "hotel", "transport", "business trip",
    "conference", "onsite", "relocation", "cab", "accommodation"
];

const ACCESS_KEYWORDS = [
    "access", "permission", "credential", "login", "account", "password",
    "vpn", "software", "tool", "license", "admin access", "repository"
];

const URGENT_KEYWORDS = [
    "urgent", "emergency", "asap", "immediately", "critical", "important"
];

function detectRequestType(title, description) {
    const combined = `${title} ${description}`.toLowerCase();

    let requestType = "General";
    let priority = "Medium";
    let leaveType = "";
    let confidence = 0;

    // Check leave
    const leaveScore = LEAVE_KEYWORDS.filter(k => combined.includes(k)).length;
    const expenseScore = EXPENSE_KEYWORDS.filter(k => combined.includes(k)).length;
    const travelScore = TRAVEL_KEYWORDS.filter(k => combined.includes(k)).length;
    const accessScore = ACCESS_KEYWORDS.filter(k => combined.includes(k)).length;

    const scores = [
        { type: "Leave", score: leaveScore },
        { type: "Expense", score: expenseScore },
        { type: "Travel", score: travelScore },
        { type: "Access", score: accessScore }
    ].sort((a, b) => b.score - a.score);

    if (scores[0].score > 0) {
        requestType = scores[0].type;
        confidence = Math.min(scores[0].score / 3, 1);
    }

    // Detect leave type
    if (requestType === "Leave") {
        const isSick = SICK_KEYWORDS.some(k => combined.includes(k));
        if (isSick) {
            leaveType = "Sick";
            priority = "High";
        } else if (combined.includes("casual")) {
            leaveType = "Casual";
            priority = "Low";
        } else if (combined.includes("earned") || combined.includes("annual") || combined.includes("vacation")) {
            leaveType = "Earned";
            priority = "Medium";
        } else {
            leaveType = "Casual";
            priority = "Low";
        }
    }

    // Urgency override
    if (URGENT_KEYWORDS.some(k => combined.includes(k))) {
        if (priority !== "Critical") priority = "High";
    }

    // Emergency = Critical
    if (combined.includes("emergency") || combined.includes("critical")) {
        priority = "Critical";
    }

    return { requestType, priority, leaveType, confidence };
}

module.exports = { detectRequestType };
