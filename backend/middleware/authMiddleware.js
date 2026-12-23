
const jwt = require("jsonwebtoken");

// ==========================================
// VERIFY LOGIN TOKEN
// ==========================================
const verifyToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        // Check whether the token was provided
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Access denied. Please log in."
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is missing."
            });
        }

        // Verify token using the secret from .env
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Attach logged-in user's details to the request
        req.user = {
            user_id: decoded.user_id,
            role: decoded.role
        };

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token. Please log in again."
        });
    }
};


// ==========================================
// VERIFY ADMIN ROLE
// ==========================================
const verifyAdmin = (req, res, next) => {

    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required."
        });
    }

    if (req.user.role !== "ADMIN") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Admin permission required."
        });
    }

    next();
};


module.exports = {
    verifyToken,
    verifyAdmin
};
