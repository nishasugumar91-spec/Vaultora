
const express = require("express");
const db = require("../config/db");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();


// ==========================================
// GENERATE / UPDATE WARRANTY NOTIFICATIONS
// ==========================================

async function syncNotifications(userId) {

    const [products] = await db.query(
        `SELECT
            product_id,
            product_name,
            warranty_end_date,
            DATEDIFF(warranty_end_date, CURDATE()) AS days_remaining
         FROM products
         WHERE user_id = ?
         AND warranty_end_date IS NOT NULL`,
        [userId]
    );

    for (const product of products) {

        const days = Number(product.days_remaining);

        let level = null;
        let type = null;
        let message = null;

        // Already expired
        if (days < 0) {

            level = "EXPIRED";
            type = "WARRANTY_EXPIRED";

            message =
                `Warranty expired for ${product.product_name}.`;

        }

        // Expires within 7 days (including today)
        else if (days <= 7) {

            level = "URGENT";
            type = "WARRANTY_EXPIRING";

            message =
                `Warranty expiring urgently for ${product.product_name}.`;

        }

        // Expires within 30 days
        else if (days <= 30) {

            level = "SOON";
            type = "WARRANTY_EXPIRING";

            message =
                `Warranty expiring soon for ${product.product_name}.`;

        }

        // More than 30 days remaining
        else {

            // Remove an outdated expiry alert
            await db.query(
                `DELETE FROM notifications
                 WHERE notification_key = ?
                 AND user_id = ?`,
                [
                    `WARRANTY_EXPIRY_${product.product_id}`,
                    userId
                ]
            );

            continue;
        }


        const notificationKey =
            `WARRANTY_EXPIRY_${product.product_id}`;


        // Insert new notification or update existing notification
        await db.query(
            `INSERT INTO notifications
            (
                user_id,
                product_id,
                notification_type,
                message,
                notification_key,
                notification_level,
                expiry_date,
                is_read
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 0)

            ON DUPLICATE KEY UPDATE

                is_read = IF(
                    notification_level <> VALUES(notification_level)
                    OR expiry_date <> VALUES(expiry_date),
                    0,
                    is_read
                ),

                notification_type = VALUES(notification_type),
                message = VALUES(message),
                notification_level = VALUES(notification_level),
                expiry_date = VALUES(expiry_date)`,

            [
                userId,
                product.product_id,
                type,
                message,
                notificationKey,
                level,
                product.warranty_end_date
            ]
        );

    }
}


// ==========================================
// GET ALL NOTIFICATIONS
// ==========================================

router.get("/", verifyToken, async (req, res) => {

    try {

        const userId = req.user.user_id;

        // Automatically refresh notification status
        await syncNotifications(userId);

        const [notifications] = await db.query(
            `SELECT
                n.notification_id,
                n.product_id,
                p.product_name,
                n.notification_type,
                n.notification_level,
                n.message,
                n.expiry_date,
                DATEDIFF(n.expiry_date, CURDATE()) AS days_remaining,
                n.is_read,
                n.created_at

             FROM notifications n

             INNER JOIN products p
                ON n.product_id = p.product_id

             WHERE n.user_id = ?
             AND n.notification_key IS NOT NULL

             ORDER BY
                n.is_read ASC,

                CASE n.notification_level
                    WHEN 'EXPIRED' THEN 1
                    WHEN 'URGENT' THEN 2
                    WHEN 'SOON' THEN 3
                    ELSE 4
                END,

                n.expiry_date ASC`,

            [userId]
        );

        res.status(200).json({

            success: true,

            count: notifications.length,

            unread_count: notifications.filter(
                item => !item.is_read
            ).length,

            notifications

        });

    } catch (error) {

        console.error("Notification fetch error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch notifications."
        });

    }

});


// ==========================================
// MARK NOTIFICATION AS READ
// ==========================================

router.put("/:notificationId/read", verifyToken, async (req, res) => {

    try {

        const notificationId = Number(req.params.notificationId);

        if (!Number.isInteger(notificationId) || notificationId <= 0) {

            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });

        }

        const [result] = await db.query(
            `UPDATE notifications
             SET is_read = 1
             WHERE notification_id = ?
             AND user_id = ?
             AND notification_key IS NOT NULL`,
            [
                notificationId,
                req.user.user_id
            ]
        );

        if (result.affectedRows === 0) {

            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });

        }

        res.json({
            success: true,
            message: "Notification marked as read."
        });

    } catch (error) {

        console.error("Mark notification error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update notification."
        });

    }

});


module.exports = router;
