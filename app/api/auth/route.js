import { NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';
import bcrypt from 'bcryptjs';

export async function POST(request) {
    try {
        const { username, password, action } = await request.json();

        if (action === 'login') {
            // Login logic
            const result = await sql`
        SELECT * FROM users WHERE username = ${username}
      `;

            if (result.rows.length === 0) {
                return NextResponse.json(
                    { error: 'Invalid credentials' },
                    { status: 401 }
                );
            }

            const user = result.rows[0];
            const isValidPassword = await bcrypt.compare(password, user.password);

            if (!isValidPassword) {
                return NextResponse.json(
                    { error: 'Invalid credentials' },
                    { status: 401 }
                );
            }

            const response = NextResponse.json({
                success: true,
                user: {
                    id: user.id,
                    username: user.username,
                    isAdmin: user.is_admin,
                },
            });

            // Set cookie
            response.cookies.set('auth-token', JSON.stringify({
                userId: user.id,
                username: user.username,
                isAdmin: user.is_admin,
            }), {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 60 * 60 * 24 * 7, // 7 days
            });

            return response;
        }

        if (action === 'logout') {
            const response = NextResponse.json({ success: true });
            response.cookies.delete('auth-token');
            return response;
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    } catch (error) {
        console.error('Auth error:', error);
        return NextResponse.json(
            { error: 'Authentication failed' },
            { status: 500 }
        );
    }
}

export async function GET(request) {
    try {
        const token = request.cookies.get('auth-token');

        if (!token) {
            return NextResponse.json({ authenticated: false }, { status: 401 });
        }

        const userData = JSON.parse(token.value);
        return NextResponse.json({ authenticated: true, user: userData });
    } catch (error) {
        return NextResponse.json({ authenticated: false }, { status: 401 });
    }
}