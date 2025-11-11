const { PrismaClient } = require('../../src/generated/prisma');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { authenticator } = require('otplib');
const sendEmailOTP = require('../utils/sendEmail');
const prisma = new PrismaClient();

// TEST EMAIL - DELETE AFTER SUCCESS
exports.testEmail = async (req, res) => {
  const success = await sendEmailOTP('muskanvijay942@gmail.com', '123456');
  res.json({ success });
};
exports.getAllUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true
      }
    });
    res.json(users);
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.signup = async (req, res) => {
  const { email, password, role } = req.body;

  // Strong Password: 8+ chars, A-Z, 0-9, !@#$%^&*
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])/;
  if (!password || password.length < 8 || !passwordRegex.test(password)) {
    return res.status(400).json({ 
      error: 'Password must be 8+ chars with uppercase, number, and special char (!@#$%^&*)' 
    });
  }

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ error: 'Email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, role: role || 'USER' }
    });

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min

    await prisma.otp.create({
      data: { userId: user.id, otp, expiresAt }
    });

    // Send via Email
    await sendEmailOTP(email, otp);
    console.log(`SIGNUP OTP → ${email}: ${otp}`);

    res.json({ message: 'Check your email for OTP', userId: user.id });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// LOGIN WITH EMAIL OTP
exports.login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.otp.create({
      data: { userId: user.id, otp, expiresAt }
    });

    await sendEmailOTP(email, otp);
    console.log(`LOGIN OTP → ${email}: ${otp}`);

    res.json({ message: 'Check your email for OTP', userId: user.id });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.verifyOtp = async (req, res) => {
  const { userId, otp } = req.body;
  try {
    const record = await prisma.otp.findFirst({
      where: { userId: parseInt(userId), otp, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' }
    });

    if (!record) return res.status(400).json({ error: 'Invalid or expired OTP' });

    await prisma.otp.deleteMany({ where: { userId: parseInt(userId) } });

    const user = await prisma.user.findUnique({ where: { id: parseInt(userId) } });
    const token = jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

    res.json({ token, userId: user.id, role: user.role });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getAllUsers = async (req, res) => {
  const users = await prisma.user.findMany({ select: { id: true, email: true, role: true } });
  res.json(users);
};
exports.getUserProfile = async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: parseInt(req.params.id) },
    select: { id: true, email: true, name: true, role: true }
  });
  res.json(user);
};

exports.updateProfile = async (req, res) => {
  const { name, email, password } = req.body;
  const data = { name, email };
  if (password) data.password = await bcrypt.hash(password, 10);

  const user = await prisma.user.update({
    where: { id: parseInt(req.params.id) },
    data
  });
  res.json({ message: 'Profile updated' });
};