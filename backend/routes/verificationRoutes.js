
const express = require("express");
const db = require("../config/db");
const {
    verifyToken,
    verifyAdmin
} = require("../middleware/authMiddleware");

const router = express.Router();

// Get all pending warranty documents
router.get(
    "/pending",
    verifyToken,
    verifyAdmin,
    async (req, res) => {
        try {
            const [documents] = await db.query(`
                SELECT
                    w.document_id,
                    w.product_id,
                    w.file_name,
                    w.extracted_text,
                    w.extracted_serial_number,
                    w.extracted_purchase_date,
                    w.extracted_warranty_end_date,
                    w.uploaded_at,
                    u.full_name AS uploaded_by,
                    p.product_name,
                    p.brand,
                    p.model_number
                FROM warranty_documents w
                JOIN products p ON w.product_id = p.product_id
                JOIN users u ON w.uploaded_by = u.user_id
                WHERE w.ocr_status = 'COMPLETED'
                AND NOT EXISTS (
                    SELECT 1
                    FROM warranty_verifications v
                    WHERE v.document_id = w.document_id
                    AND v.verification_status IN ('APPROVED', 'REJECTED')
                )
                ORDER BY w.uploaded_at DESC
            `);

            res.json({
                success: true,
                documents
            });

        } catch (error) {
            console.error(error);
            res.status(500).json({
                success: false,
                message: "Unable to fetch pending documents"
            });
        }
    }
);

// Approve or reject a warranty document
router.put(
    "/:documentId",
    verifyToken,
    verifyAdmin,
    async (req, res) => {
        const { status, remarks } = req.body;
        const documentId = req.params.documentId;

        if (!["APPROVED", "REJECTED"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be APPROVED or REJECTED"
            });
        }

        try {
            const [documents] = await db.query(
                "SELECT document_id, product_id FROM warranty_documents WHERE document_id = ?",
                [documentId]
            );

            if (documents.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Document not found"
                });
            }

            const [existing] = await db.query(
                `SELECT verification_id
                 FROM warranty_verifications
                 WHERE document_id = ?
                 AND verification_status IN ('APPROVED', 'REJECTED')`,
                [documentId]
            );

            if (existing.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "Document has already been reviewed"
                });
            }

            await db.query(
                `INSERT INTO warranty_verifications
                (document_id, admin_id, verification_status, remarks, verified_at)
                VALUES (?, ?, ?, ?, NOW())`,
                [
                    documentId,
                    req.user.user_id,
                    status,
                    remarks || null
                ]
            );

            const message = status === "APPROVED"
                ? "Your warranty document has been approved."
                : "Your warranty document has been rejected.";

            await db.query(
                `INSERT INTO notifications
                (user_id, product_id, notification_type, message)
                VALUES (?, ?, 'VERIFICATION_UPDATE', ?)`,
                [
                    documents[0].product_id
                        ? (await db.query(
                            "SELECT user_id FROM products WHERE product_id = ?",
                            [documents[0].product_id]
                        ))[0][0].user_id
                        : null,
                    documents[0].product_id,
                    message
                ]
            );

            res.json({
                success: true,
                message: `Document ${status.toLowerCase()} successfully`
            });

        } catch (error) {
            console.error(error);
            res.status(500).json({
                success: false,
                message: "Verification failed"
            });
        }
    }
);

module.exports = router;
