
const express = require("express");
const db = require("../config/db");

const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();


// 1. USER - SUBMIT SERVICE REQUEST

router.post("/", verifyToken, async (req, res) => {
    const {
        product_id,
        issue_title,
        issue_description
    } = req.body;

    if (
        !product_id ||
        !issue_title ||
        typeof issue_title !== "string" ||
        !issue_title.trim() ||
        !issue_description ||
        typeof issue_description !== "string" ||
        !issue_description.trim()
    ) {
        return res.status(400).json({
            success: false,
            message: "Product ID, issue title and description are required"
        });
    }

    try {
        const [products] = await db.query(
            `SELECT product_id, product_name
             FROM products
             WHERE product_id = ? AND user_id = ?`,
            [product_id, req.user.user_id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found in your account"
            });
        }

        const [result] = await db.query(
            `INSERT INTO service_requests
            (product_id, user_id, issue_title, issue_description)
            VALUES (?, ?, ?, ?)`,
            [
                product_id,
                req.user.user_id,
                issue_title.trim(),
                issue_description.trim()
            ]
        );

        // Notification is optional; don't fail the request if notification
        // insertion fails.
        try {
            await db.query(
                `INSERT INTO notifications
                (user_id, product_id, notification_type, message)
                VALUES (?, ?, 'SERVICE_UPDATE', ?)`,
                [
                    req.user.user_id,
                    product_id,
                    `Your service request for ${products[0].product_name} has been submitted.`
                ]
            );
        } catch (notificationError) {
            console.error("Service notification error:", notificationError);
        }

        return res.status(201).json({
            success: true,
            message: "Service request submitted successfully",
            request_id: result.insertId,
            request_status: "SUBMITTED"
        });

    } catch (error) {
        console.error("Service request error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit service request"
        });
    }
});


// 2. USER - VIEW OWN SERVICE REQUESTS

router.get("/", verifyToken, async (req, res) => {
    try {
        const [requests] = await db.query(
            `SELECT
                s.request_id,
                s.product_id,
                p.product_name,
                p.brand,
                s.issue_title,
                s.issue_description,
                s.request_status,
                s.requested_at,
                s.resolved_at
             FROM service_requests s
             JOIN products p ON s.product_id = p.product_id
             WHERE s.user_id = ?
             ORDER BY s.requested_at DESC`,
            [req.user.user_id]
        );

        return res.json({
            success: true,
            count: requests.length,
            requests
        });

    } catch (error) {
        console.error("Fetch service requests error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch service requests"
        });
    }
});

module.exports = router;
