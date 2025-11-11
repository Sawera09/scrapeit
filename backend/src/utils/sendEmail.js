const nodemailer = require('nodemailer');

const sendEmailOTP = async (toEmail, otp) => {
  try {
    console.log('Sending email to:', toEmail);
    console.log('Using EMAIL_USER:', process.env.EMAIL_USER);

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      },
      tls: { rejectUnauthorized: false }
    });

    const mailOptions = {
      from: `"sCrapeIt FYP" <${process.env.EMAIL_USER}>`,
      to: toEmail,
      subject: 'Your sCrapeIt OTP Code',
      html: `
        <div style="font-family: Arial; padding: 20px; background: #f4f4f4; border-radius: 10px;">
          <h2 style="color: #1a73e8;">sCrapeIt - Your OTP</h2>
          <p>Hello,</p>
          <p>Your verification code is:</p>
          <h1 style="background: #1a73e8; color: white; padding: 15px; border-radius: 8px; text-align: center; letter-spacing: 5px; font-size: 28px;">
            ${otp}
          </h1>
          <p>This code expires in <strong>5 minutes</strong>.</p>
          <p>If you didn't request this, ignore this email.</p>
          <hr>
          <small>sCrapeIt FYP © 2025</small>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('EMAIL SENT:', info.messageId);
    return true;
  } catch (error) {
    console.error('EMAIL ERROR:', error.message);
    return false;
  }
};

module.exports = sendEmailOTP;