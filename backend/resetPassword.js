
require("dotenv").config();

const bcrypt = require("bcryptjs");
const db = require("./config/db");

async function resetPassword() {
    try {
        const hashedPassword = await bcrypt.hash("Vaultora@12345", 10);

        const [result] = await db.query(
            "UPDATE users SET password = ? WHERE email = ?",
            [hashedPassword, "arun@example.com"]
        );

        if (result.affectedRows === 0) {
            console.log("User not found!");
        } else {
            console.log("Password reset successfully!");
            console.log("Email: arun@example.com");
            console.log("Password: Vaultora@12345");
        }
    } catch (error) {
        console.error(error);
    } finally {
        await db.end();
    }
}

resetPassword();
