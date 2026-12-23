
const cron = require("node-cron");
const db = require("../config/db");
const { sendWarrantyEmail } = require("./emailService");

let schedulerStarted = false;

async function processWarrantyReminder(product, stage) {
    const {
        product_id,
        user_id,
        product_name,
        expiry_date,
        email,
        days_remaining
    } = product;

    try {
        // Check whether this reminder was already sent
        const [existing] = await db.query(
            `SELECT reminder_id
             FROM warranty_email_reminders
             WHERE product_id = ?
               AND expiry_date = ?
               AND reminder_stage = ?
             LIMIT 1`,
            [product_id, expiry_date, stage]
        );

        if (existing.length > 0) {
            return;
        }

        // Send email first
        await sendWarrantyEmail({
            email,
            productName: product_name,
            expiryDate: expiry_date,
            daysRemaining: days_remaining,
            stage
        });

        // Record successful delivery
        await db.query(
            `INSERT IGNORE INTO warranty_email_reminders
             (product_id, user_id, expiry_date, reminder_stage)
             VALUES (?, ?, ?, ?)`,
            [product_id, user_id, expiry_date, stage]
        );

        console.log(
            `Email sent successfully: ${product_name} - ${stage} - ${email}`
        );

    } catch (error) {
        console.error(
            `Email reminder failed for ${product_name}:`,
            error.message
        );
    }
}

async function checkWarrantyEmails() {
    console.log("\nChecking warranty expiry reminders...");

    try {
        const [products] = await db.query(`
            SELECT
                p.product_id,
                p.user_id,
                p.product_name,
                DATE_FORMAT(p.warranty_end_date, '%Y-%m-%d') AS expiry_date,
                u.email,
                DATEDIFF(p.warranty_end_date, CURDATE()) AS days_remaining
            FROM products p
            INNER JOIN users u
                ON p.user_id = u.user_id
            WHERE p.warranty_end_date IS NOT NULL
              AND u.account_status = 'ACTIVE'
        `);

        for (const product of products) {
            const days = Number(product.days_remaining);

            let stage = null;

            // Catch up on a missed 30-day reminder.
            if (days >= 8 && days <= 30) {
                stage = "30_DAY";
            }

            // Send the 7-day reminder if it has not already been sent.
            else if (days >= 0 && days <= 7) {
                stage = "7_DAY";
            }

            // Send one expired notification.
            else if (days < 0) {
                stage = "EXPIRED";
            }

            if (stage) {
                await processWarrantyReminder(product, stage);
            }
        }

        console.log("Warranty reminder check completed.");

    } catch (error) {
        console.error("Warranty scheduler error:", error.message);
    }
}

function startWarrantyEmailScheduler() {
    if (schedulerStarted) {
        console.log("Warranty email scheduler is already running.");
        return;
    }

    schedulerStarted = true;

    // Run every day at 9:00 AM Indian Standard Time.
    cron.schedule(
        "0 9 * * *",
        checkWarrantyEmails,
        {
            timezone: "Asia/Kolkata"
        }
    );

    console.log("Vaultora warranty email scheduler started.");
    console.log("Daily reminder time: 9:00 AM IST.");

    // Run once immediately when the backend starts.
    checkWarrantyEmails();
}

module.exports = {
    startWarrantyEmailScheduler,
    checkWarrantyEmails
};
