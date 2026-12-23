
const express = require("express");
const crypto = require("crypto");
const QRCode = require("qrcode");

const db = require("../config/db");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();


// ==========================================
// HELPER: DETERMINE WARRANTY STATUS
// ==========================================
function getWarrantyStatus(expiryDate) {
    if (!expiryDate) return "NOT_SPECIFIED";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(expiryDate);
    expiry.setHours(0, 0, 0, 0);

    const difference = Math.ceil(
        (expiry - today) / (1000 * 60 * 60 * 24)
    );

    if (difference < 0) return "EXPIRED";
    if (difference <= 30) return "EXPIRING_SOON";

    return "ACTIVE";
}


// ==========================================
// HELPER: VALIDATE YYYY-MM-DD DATE
// ==========================================
function isValidDate(value) {
    if (!value) return true;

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
// GET ALL CATEGORIES FROM DATABASE
// ==========================================
router.get("/categories", verifyToken, async (req, res) => {
    try {
        const [categories] = await db.query(
            `SELECT category_id, category_name
             FROM categories
             ORDER BY category_name ASC`
        );

        return res.status(200).json({
            success: true,
            categories
        });

    } catch (error) {
        console.error("Fetch categories error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch categories."
        });
    }
});


// ==========================================
// ADD PRODUCT - MANUAL ENTRY
// ==========================================
router.post("/", verifyToken, async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const {
            product_name,
            brand,
            model_number,
            serial_number,
            category_name,
            purchase_date,
            purchase_price,
            warranty_start_date,
            warranty_end_date,
            retailer_name
        } = req.body || {};

        // Required field validation
        if (
            typeof product_name !== "string" ||
            !product_name.trim() ||
            typeof category_name !== "string" ||
            !category_name.trim() ||
            !purchase_date
        ) {
            return res.status(400).json({
                success: false,
                message: "Product name, category and purchase date are required."
            });
        }

        // Validate dates
        if (
            !isValidDate(purchase_date) ||
            !isValidDate(warranty_start_date) ||
            !isValidDate(warranty_end_date)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter valid calendar dates."
            });
        }

        // Validate warranty dates
        if (
            warranty_start_date &&
            warranty_end_date &&
            warranty_end_date < warranty_start_date
        ) {
            return res.status(400).json({
                success: false,
                message: "Warranty expiry cannot be before its start date."
            });
        }

        // Validate purchase price
        if (
            purchase_price !== undefined &&
            purchase_price !== null &&
            purchase_price !== "" &&
            (
                !Number.isFinite(Number(purchase_price)) ||
                Number(purchase_price) < 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid purchase price."
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // Find existing category only
        const [existingCategories] = await connection.query(
            `SELECT category_id
             FROM categories
             WHERE LOWER(TRIM(category_name)) = LOWER(TRIM(?))
             LIMIT 1`,
            [category_name.trim()]
        );

        if (existingCategories.length === 0) {
            throw Object.assign(
                new Error("Please select a valid product category."),
                { statusCode: 400 }
            );
        }

        const categoryId = existingCategories[0].category_id;

        // Find or create retailer when supplied
        let retailerId = null;

        if (
            typeof retailer_name === "string" &&
            retailer_name.trim()
        ) {
            const [retailers] = await connection.query(
                `SELECT retailer_id
                 FROM retailers
                 WHERE retailer_name = ?
                 LIMIT 1`,
                [retailer_name.trim()]
            );

            if (retailers.length > 0) {
                retailerId = retailers[0].retailer_id;
            } else {
                const [retailerResult] = await connection.query(
                    `INSERT INTO retailers (retailer_name)
                     VALUES (?)`,
                    [retailer_name.trim()]
                );

                retailerId = retailerResult.insertId;
            }
        }

        // Generate unique QR token
        const qrToken = crypto.randomUUID();

        // Generate QR code
        const qrCode = await QRCode.toDataURL(
            `VAULTORA-PRODUCT:${qrToken}`,
            {
                errorCorrectionLevel: "H",
                width: 300,
                margin: 2
            }
        );

        // Insert product
        const [productResult] = await connection.query(
            `INSERT INTO products (
                user_id,
                category_id,
                retailer_id,
                product_name,
                brand,
                model_number,
                serial_number,
                purchase_date,
                purchase_price,
                warranty_start_date,
                warranty_end_date,
                qr_token,
                product_status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.user.user_id,
                categoryId,
                retailerId,
                product_name.trim(),
                brand?.trim() || null,
                model_number?.trim() || null,
                serial_number?.trim() || null,
                purchase_date,
                purchase_price === "" ||
                purchase_price === undefined ||
                purchase_price === null
                    ? null
                    : Number(purchase_price),
                warranty_start_date || null,
                warranty_end_date || null,
                qrToken,
                getWarrantyStatus(warranty_end_date) === "EXPIRED"
                    ? "EXPIRED"
                    : "ACTIVE"
            ]
        );

        const productId = productResult.insertId;

        // Product-added notification
        await connection.query(
            `INSERT INTO notifications (
                user_id,
                product_id,
                notification_type,
                message
            )
            VALUES (?, ?, 'PRODUCT_ADDED', ?)`,
            [
                req.user.user_id,
                productId,
                `${product_name.trim()} has been successfully added to your Vaultora account.`
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            success: true,
            message: "Product added successfully!",
            product: {
                product_id: productId,
                product_name: product_name.trim(),
                category_name: category_name.trim(),
                qr_token: qrToken,
                qr_code: qrCode,
                warranty_status: getWarrantyStatus(warranty_end_date)
            }
        });

    } catch (error) {
        if (connection && transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error("Product rollback error:", rollbackError);
            }
        }

        console.error("Add product error:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "This serial number is already registered."
            });
        }

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to add product. Please try again."
        });

    } finally {
        if (connection) connection.release();
    }
});


// ==========================================
// GET ALL PRODUCTS FOR LOGGED-IN USER
// ==========================================
router.get("/", verifyToken, async (req, res) => {
    try {
        const [products] = await db.query(
            `SELECT
                p.product_id,
                p.product_name,
                p.brand,
                p.model_number,
                p.serial_number,
                p.purchase_date,
                p.purchase_price,
                p.warranty_start_date,
                p.warranty_end_date,
                p.qr_token,
                p.product_status,
                c.category_name,
                r.retailer_name
            FROM products p
            LEFT JOIN categories c
                ON p.category_id = c.category_id
            LEFT JOIN retailers r
                ON p.retailer_id = r.retailer_id
            WHERE p.user_id = ?
            ORDER BY p.created_at DESC`,
            [req.user.user_id]
        );

        const formattedProducts = products.map(product => ({
            ...product,
            warranty_status: getWarrantyStatus(product.warranty_end_date)
        }));

        return res.status(200).json({
            success: true,
            count: formattedProducts.length,
            products: formattedProducts
        });

    } catch (error) {
        console.error("Fetch products error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch products."
        });
    }
});


// ==========================================
// DASHBOARD SUMMARY
// ==========================================
router.get("/dashboard", verifyToken, async (req, res) => {
    try {
        const [products] = await db.query(
            `SELECT
                product_id,
                product_name,
                brand,
                model_number,
                warranty_end_date,
                created_at
            FROM products
            WHERE user_id = ?
            ORDER BY created_at DESC`,
            [req.user.user_id]
        );

        const formattedProducts = products.map(product => ({
            ...product,
            warranty_status: getWarrantyStatus(product.warranty_end_date)
        }));

        const totalProducts = products.length;

        const activeWarranties = formattedProducts.filter(
            product => product.warranty_status === "ACTIVE"
        ).length;

        const expiringSoon = formattedProducts.filter(
            product => product.warranty_status === "EXPIRING_SOON"
        ).length;

        return res.status(200).json({
            success: true,
            dashboard: {
                total_products: totalProducts,
                active_warranties: activeWarranties,
                expiring_soon: expiringSoon,
                pending_requests: 0,
                recent_products: formattedProducts.slice(0, 5)
            }
        });

    } catch (error) {
        console.error("Dashboard error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load dashboard data."
        });
    }
});

module.exports = router;
