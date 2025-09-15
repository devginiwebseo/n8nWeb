import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { oauth2Client } from '@/lib/google';
import { google } from 'googleapis';
import { generateUniqueFirstName } from '@/lib/randomNames';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
// Sử dụng NEXTAUTH_URL động thay vì hardcode
const APP_URL = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function GET(request: Request) {
  try {
    // Get IP address from headers
    const forwardedFor = request.headers.get('x-forwarded-for');
    const realIp = request.headers.get('x-real-ip');
    
    let ip = '127.0.0.1';
    if (forwardedFor) {
      // Lấy IP đầu tiên trong chuỗi
      ip = forwardedFor.split(',')[0].trim();
    } else if (realIp) {
      ip = realIp;
    }
    console.log(`Google login - IP: ${ip}`);
    console.log(`Google callback - APP_URL: ${APP_URL}`);
    
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    // Xử lý các trường hợp lỗi
    if (error) {
      console.error('Google OAuth Error:', error);
      return NextResponse.redirect(`${APP_URL}/signin?error=${error}`);
    }

    if (!code) {
      return NextResponse.redirect(`${APP_URL}/signin?error=no_code`);
    }

    // Lấy tokens từ code
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Lấy thông tin user từ Google
    const oauth2 = google.oauth2('v2');
    const userInfo = await oauth2.userinfo.get({ auth: oauth2Client });
    const userData = userInfo.data;

    // Kiểm tra và đảm bảo email tồn tại
    if (!userData.email) {
      throw new Error('Google did not provide an email');
    }

    // Tìm hoặc tạo user trong database
    let user = await prisma.user.findFirst({
      where: { email: userData.email as string },
    });

    if (!user) {
      // Tạo first name ngẫu nhiên duy nhất cho user mới
      const uniqueFirstName = await generateUniqueFirstName(prisma);
      
      user = await prisma.user.create({
        data: {
          email: userData.email as string,
          username: userData.name || (userData.email as string).split('@')[0],
          password: '',
          firstName: uniqueFirstName,
          avatar: userData.picture,
          emailVerified: true,
          googleRefreshToken: tokens.refresh_token, // Lưu refresh token
          ip: ip.toString() // Save the IP address
        },
      });
    } else {
      // Cập nhật thông tin user
      await prisma.user.update({
        where: { id: user.id },
        data: { 
          avatar: userData.picture,
          emailVerified: true,
          googleRefreshToken: tokens.refresh_token || user.googleRefreshToken, // Cập nhật refresh token nếu có
          ip: ip.toString() // Update the IP address
        },
      });
    }

    // Tạo JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Redirect về trang chủ với token
    const response = NextResponse.redirect(`${APP_URL}`);
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (error) {
    console.error('Error in Google callback:', error);
    return NextResponse.redirect(`${APP_URL}/signin?error=google_auth_failed`);
  }
} 