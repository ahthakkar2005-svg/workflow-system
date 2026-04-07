// backend/utils/webhook.js

async function sendWebhookNotification(requestData) {
    const webhookUrl = process.env.APP_WEBHOOK_URL;
    if (!webhookUrl || webhookUrl.trim() === "") {
        console.log("ℹ️ APP_WEBHOOK_URL not set. Skipping webhook notification.");
        return;
    }

    try {
        // Determine payload format based on URL (Discord vs Slack)
        let payload = {};

        if (webhookUrl.includes("discord.com")) {
            payload = {
                content: `🔔 **New Request Awaiting Approval**`,
                embeds: [{
                    title: `Ticket: ${requestData.ticketNumber} — ${requestData.title}`,
                    color: 3447003, // bright blue
                    fields: [
                        { name: "Type", value: requestData.requestType, inline: true },
                        { name: "Priority", value: requestData.priority || "Normal", inline: true },
                        { name: "Status", value: requestData.status, inline: true },
                        { name: "Levels", value: `${requestData.currentLevel}/${requestData.totalLevels}`, inline: true }
                    ],
                    footer: { text: "WorkflowPro Automation System" },
                    timestamp: new Date().toISOString()
                }]
            };
        } else {
            // Default to generic Slack-style blocks if not Discord
            payload = {
                text: `🔔 *New Request Awaiting Approval*\n*Ticket:* \`${requestData.ticketNumber}\`\n*Title:* ${requestData.title}\n*Type:* ${requestData.requestType}\n*Status:* ${requestData.status}\n*Priority:* ${requestData.priority || "Normal"}`
            };
        }

        // Using native fetch (Node 18+)
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (response.ok) {
            console.log(`✅ Webhook notification successfully sent for ticket ${requestData.ticketNumber}`);
        } else {
            console.error(`❌ Webhook error for ${requestData.ticketNumber}: ${response.status} ${response.statusText}`);
        }
    } catch (err) {
        console.error("❌ Failed to send webhook:", err.message);
    }
}

module.exports = { sendWebhookNotification };
