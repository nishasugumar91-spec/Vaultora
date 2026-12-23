
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: Number(process.env.EMAIL_PORT) === 465,
    family: 4,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

async function sendWarrantyEmail({
    email,
    productName,
    expiryDate,
    daysRemaining,
    stage
}) {
    const safeName = escapeHtml(productName);
    const safeDate = escapeHtml(expiryDate);

    let subject;
    let heading;
    let message;

    if (stage === "30_DAY") {
        subject = `Warranty reminder: ${productName}`;
        heading = "Your warranty is expiring soon!";
        message = `Your ${safeName} warranty expires in 30 days.`;
    } else if (stage === "7_DAY") {
        subject = `Urgent warranty reminder: ${productName}`;
        heading = "Only 7 days remaining!";
        message = `Your ${safeName} warranty expires in 7 days. Please take action if needed.`;
    } else if (stage === "EXPIRED") {
        subject = `Warranty expired: ${productName}`;
        heading = "Your warranty has expired";
        message = `The warranty for ${safeName} expired on ${safeDate}.`;
    } else {
        throw new Error("Invalid warranty email stage.");
    }

    return transporter.sendMail({
        from: `"Vaultora" <${process.env.EMAIL_FROM}>`,
        to: email,
        subject,
        html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;border:1px solid #eee;border-radius:12px;">
                <h2 style="color:#9560c8;">VAULTORA</h2>
                <h2>${heading}</h2>
                <p>${message}</p>
                <p><strong>Product:</strong> ${safeName}</p>
                <p><strong>Warranty expiry:</strong> ${safeDate}</p>
                <p>Keep track of your products and warranties with Vaultora.</p>
                <hr>
                <p style="font-size:12px;color:#999;">
                    Automated warranty reminder from Vaultora.
                </p>
            </div>
        `
    });
}

module.exports = { sendWarrantyEmail };
