
require("dotenv").config();
console.log("Email username loaded:", !!process.env.EMAIL_USER);
console.log("Email password loaded:", !!process.env.EMAIL_PASSWORD);
console.log("Email sender loaded:", !!process.env.EMAIL_FROM);
const nodemailer = require("nodemailer");

async function testEmail() {
    try {
        console.log("Starting Vaultora email test...");

        const transporter = nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 587,
            secure: false,
            family: 4,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            },
            connectionTimeout: 15000,
            greetingTimeout: 15000,
            socketTimeout: 20000
        });

        console.log("Checking SMTP connection using IPv4...");

        await transporter.verify();

        console.log("Gmail SMTP connection successful!");

        const info = await transporter.sendMail({
            from: `"Vaultora" <${process.env.EMAIL_FROM}>`,
            to: process.env.EMAIL_USER,
            subject: "Vaultora Email Test",
            text: "Congratulations! Vaultora can successfully send emails."
        });

        console.log("Test email sent successfully!");
        console.log("Message ID:", info.messageId);

    } catch (error) {
        console.log("\n========== EMAIL ERROR ==========");
        console.log("Name:", error?.name);
        console.log("Message:", error?.message);
        console.log("Code:", error?.code);

        if (error?.errors) {
            console.log("\nIndividual connection errors:");

            for (const item of error.errors) {
                console.log({
                    code: item.code,
                    message: item.message,
                    address: item.address,
                    port: item.port
                });
            }
        }

        console.log("=================================");
    }
}

testEmail();
