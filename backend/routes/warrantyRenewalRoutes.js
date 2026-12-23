
const express = require("express");
const db = require("../config/db");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================================
// VALIDATE YYYY-MM-DD CALENDAR DATE
// ==========================================
function isValidDate(value) {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const [year, month, day] = value.split("-").map(Number);

    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}


// ==========================================
// MANUAL WARRANTY RENEWAL
// ==========================================
router.post("/:productId", verifyToken, async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const productId = Number(req.params.productId);
        const { new_expiry_date, renewal_notes } = req.body || {};

        // Validate product ID
        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        // Validate new expiry date
        if (!isValidDate(new_expiry_date)) {
            return res.status(400).json({
                success: false,
                message: "Invalid calendar date. Please select a valid date."
            });
        }

        // Validate notes
        if (
            renewal_notes !== undefined &&
            renewal_notes !== null &&
            typeof renewal_notes !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Renewal notes must be text."
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // Check product ownership and lock the row
        const [products] = await connection.query(
            `SELECT
                product_id,
                product_name,
                warranty_end_date,
                DATE_FORMAT(warranty_end_date, '%Y-%m-%d')
                    AS old_expiry_date
             FROM products
             WHERE product_id = ?
               AND user_id = ?
             FOR UPDATE`,
            [productId, req.user.user_id]
        );

        if (products.length === 0) {
            throw Object.assign(
                new Error("Product not found."),
                { statusCode: 404 }
            );
        }

        const product = products[0];

        if (!product.old_expiry_date) {
            throw Object.assign(
                new Error("This product has no existing warranty expiry date."),
                { statusCode: 400 }
            );
        }

        // New expiry must be later than current expiry
        if (new_expiry_date <= product.old_expiry_date) {
            throw Object.assign(
                new Error(
                    "New expiry date must be later than the current expiry date."
                ),
                { statusCode: 400 }
            );
        }

        // Save the old and new dates as a separate history record
        const [renewalResult] = await connection.query(
            `INSERT INTO warranty_renewals (
                product_id,
                old_expiry_date,
                new_expiry_date,
                renewal_date,
                renewal_notes,
                document_id
            )
            VALUES (?, ?, ?, CURDATE(), ?, NULL)`,
            [
                productId,
                product.old_expiry_date,
                new_expiry_date,
                renewal_notes?.trim() || null
            ]
        );

        // Update current product warranty
        const [updateResult] = await connection.query(
            `UPDATE products
             SET warranty_end_date = ?,
                 product_status = 'ACTIVE'
             WHERE product_id = ?
               AND user_id = ?`,
            [
                new_expiry_date,
                productId,
                req.user.user_id
            ]
        );

        if (updateResult.affectedRows !== 1) {
            throw new Error("Unable to update product warranty.");
        }

        // Create renewal notification
        await connection.query(
            `INSERT INTO notifications (
                user_id,
                product_id,
                notification_type,
                message
            )
            VALUES (?, ?, 'WARRANTY_RENEWED', ?)`,
            [
                req.user.user_id,
                productId,
                `Your ${product.product_name} warranty has been renewed until ${new_expiry_date}.`
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            success: true,
            message: "Warranty renewed successfully!",
            renewal: {
                renewal_id: renewalResult.insertId,
                product_id: productId,
                old_expiry_date: product.old_expiry_date,
                new_expiry_date,
                renewal_date: new Date().toISOString().slice(0, 10)
            }
        });

    } catch (error) {
        if (connection && transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error("Renewal rollback error:", rollbackError);
            }
        }

        console.error("Warranty renewal error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Warranty renewal failed. Please check the backend terminal."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// ==========================================
// GET RENEWAL HISTORY
// ==========================================
router.get("/:productId/history", verifyToken, async (req, res) => {
    try {
        const productId = Number(req.params.productId);

        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        // Verify product belongs to logged-in user
        const [products] = await db.query(
            `SELECT product_id, product_name
             FROM products
             WHERE product_id = ?
               AND user_id = ?`,
            [productId, req.user.user_id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        // Fetch renewal history
        const [history] = await db.query(
            `SELECT
                renewal_id,
                DATE_FORMAT(old_expiry_date, '%Y-%m-%d')
                    AS old_expiry_date,
                DATE_FORMAT(new_expiry_date, '%Y-%m-%d')
                    AS new_expiry_date,
                DATE_FORMAT(renewal_date, '%Y-%m-%d')
                    AS renewal_date,
                renewal_notes
             FROM warranty_renewals
             WHERE product_id = ?
             ORDER BY renewal_date DESC, renewal_id DESC`,
            [productId]
        );

        return res.status(200).json({
            success: true,
            product_name: products[0].product_name,
            total_renewals: history.length,
            history
        });

    } catch (error) {
        console.error("Renewal history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve warranty renewal history."
        });
    }
});

module.exports = router;
