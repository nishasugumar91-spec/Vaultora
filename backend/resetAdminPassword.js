require("dotenv").config();

const bcrypt = require("bcryptjs");
const db = require("./config/db");

async function resetAdminPassword() {
    try {
        const hashedPassword = await bcrypt.hash(
            "VaultoraAdmin@12345",
            10
        );

        const [result] = await db.query(
            "UPDATE users SET password = ? WHERE email = ? AND role = 'ADMIN'",
            [hashedPassword, "admin@vaultora.com"]
        );

        if (result.affectedRows === 0) {
            console.log("Admin account not found!");
        } else {
            console.log("Admin password reset successfully!");
        }

    } catch (error) {
        console.error(error);
    } finally {
        await db.end();
    }
}

resetAdminPassword();